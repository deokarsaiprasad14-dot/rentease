from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.tenant_profile import (
    TenantProfileCreate,
    TenantProfileResponse,
    TenantProfileUpdate,
)
from app.services.tenant_profile_service import (
    create_tenant_profile,
    get_tenant_profile,
    update_tenant_profile,
)

router = APIRouter(
    prefix="/tenant/profile",
    tags=["Tenant Profile"],
)


@router.post(
    "",
    response_model=TenantProfileResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_profile(
    data: TenantProfileCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await create_tenant_profile(
        db=db,
        current_user=current_user,
        data=data,
    )


@router.get(
    "",
    response_model=TenantProfileResponse,
)
async def read_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    profile = await get_tenant_profile(
        db=db,
        user_id=current_user.id,
    )

    if not profile:
        from fastapi import HTTPException

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenant profile not found.",
        )

    return profile


@router.put(
    "",
    response_model=TenantProfileResponse,
)
async def edit_profile(
    data: TenantProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await update_tenant_profile(
        db=db,
        current_user=current_user,
        data=data,
    )