from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    verify_password,
)
from app.models.user import User
from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    RegisterRequest,
)


async def register_user(
    db: AsyncSession,
    data: RegisterRequest,
) -> User:
    email_result = await db.execute(
        select(User).where(
            User.email == data.email
        )
    )

    if email_result.scalar_one_or_none():
        raise ValueError(
            "Email is already registered."
        )

    phone_result = await db.execute(
        select(User).where(
            User.phone == data.phone
        )
    )

    if phone_result.scalar_one_or_none():
        raise ValueError(
            "Phone number is already registered."
        )

    user = User(
        full_name=data.full_name,
        email=data.email,
        phone=data.phone,
        password_hash=hash_password(
            data.password
        ),
        role=data.role,
    )

    db.add(user)

    await db.commit()
    await db.refresh(user)

    return user


async def login_user(
    db: AsyncSession,
    data: LoginRequest,
):
    result = await db.execute(
        select(User).where(
            User.email == data.email
        )
    )

    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not verify_password(
        data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive.",
        )

    access_token = create_access_token(
        user_id=str(user.id),
        role=user.role.value,
    )

    refresh_token = create_refresh_token(
        user_id=str(user.id),
    )

    return (
        user,
        access_token,
        refresh_token,
    )


async def change_password(
    db: AsyncSession,
    user: User,
    data: ChangePasswordRequest,
) -> None:
    if not verify_password(
        data.current_password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    user.password_hash = hash_password(
        data.new_password
    )

    await db.commit()