from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from jose import JWTError

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.security import (
    create_access_token,
    decode_refresh_token,
)
from app.models.user import User
from app.schemas.auth import (
    ChangePasswordRequest,
    ChangePasswordResponse,
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    RegisterResponse,
    UserResponse,
)
from app.services.auth_service import (
    change_password,
    login_user,
    register_user,
)


from app.schemas.auth import VerifyEmailRequest, ResendOtpRequest
from app.services.otp_service import (
    send_verification_otp,
    verify_email_otp,
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


# ============================================================
# REFRESH TOKEN SCHEMAS
# ============================================================


class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(
        min_length=1,
    )


class RefreshTokenResponse(BaseModel):
    success: bool
    message: str
    access_token: str


# ============================================================
# REGISTER
# ============================================================


@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register(
    data: RegisterRequest,
    db: AsyncSession = Depends(get_db),
):
    try:
        user = await register_user(
            db,
            data,
        )

        return RegisterResponse(
            success=True,
            message="User registered successfully.",
            user=user,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc


# ============================================================
# LOGIN
# ============================================================


@router.post(
    "/login",
    response_model=LoginResponse,
)
async def login(
    data: LoginRequest,
    db: AsyncSession = Depends(get_db),
):
    user, access_token, refresh_token = (
        await login_user(
            db,
            data,
        )
    )

    return LoginResponse(
        success=True,
        message="Login successful.",
        access_token=access_token,
        refresh_token=refresh_token,
        user=user,
    )


# ============================================================
# EMAIL VERIFICATION
# ============================================================

@router.post("/verify-email")
async def verify_email(
    data: VerifyEmailRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.email == data.email)
    )
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="Account not found.",
        )

    if user.is_verified:
        return {"success": True, "message": "Email already verified."}

    valid = await verify_email_otp(data.email, data.otp)

    if not valid:
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired verification code.",
        )

    user.is_verified = True
    await db.commit()

    return {
        "success": True,
        "message": "Email verified successfully.",
    }


@router.post("/resend-verification")
async def resend_verification(
    data: ResendOtpRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.email == data.email)
    )
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="Account not found.",
        )

    if user.is_verified:
        return {"success": True, "message": "Email already verified."}

    try:
        await send_verification_otp(data.email)
    except ValueError as exc:
        raise HTTPException(
            status_code=429,
            detail=str(exc),
        ) from exc

    return {
        "success": True,
        "message": "Verification code sent.",
    }

# ============================================================
# REFRESH ACCESS TOKEN
# ============================================================


@router.post(
    "/refresh",
    response_model=RefreshTokenResponse,
)
async def refresh_access_token(
    data: RefreshTokenRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Create a new access token from a valid refresh token.

    The refresh token is intentionally not protected by
    get_current_user because the access token may already
    be expired when this endpoint is called.
    """

    try:
        payload = decode_refresh_token(
            data.refresh_token,
        )

    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        ) from exc

    # Make sure this is actually a refresh token.
    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token.",
        )

    user_id = payload.get("sub")

    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token.",
        )

    try:
        parsed_user_id = UUID(str(user_id))
    except (ValueError, TypeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token.",
        ) from exc

    result = await db.execute(
        select(User).where(
            User.id == parsed_user_id,
        )
    )

    user = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User associated with refresh token was not found.",
        )

    # Create a fresh short-lived access token.
    access_token = create_access_token(
        user_id=str(user.id),
        role=user.role.value,
    )

    return RefreshTokenResponse(
        success=True,
        message="Access token refreshed successfully.",
        access_token=access_token,
    )


# ============================================================
# CURRENT USER
# ============================================================


@router.get(
    "/me",
    response_model=UserResponse,
)
async def get_me(
    current_user: User = Depends(
        get_current_user
    ),
):
    return current_user


# ============================================================
# CHANGE PASSWORD
# ============================================================


@router.post(
    "/change-password",
    response_model=ChangePasswordResponse,
)
async def change_user_password(
    data: ChangePasswordRequest,
    current_user: User = Depends(
        get_current_user
    ),
    db: AsyncSession = Depends(get_db),
):
    await change_password(
        db=db,
        user=current_user,
        data=data,
    )

    return ChangePasswordResponse(
        success=True,
        message="Password changed successfully.",
    )