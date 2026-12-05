from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tenant_profile import TenantProfile
from app.models.user import User, UserRole
from app.schemas.tenant_profile import (
    TenantProfileCreate,
    TenantProfileUpdate,
)


async def get_tenant_profile(
    db: AsyncSession,
    user_id: UUID,
) -> TenantProfile | None:
    result = await db.execute(
        select(TenantProfile).where(
            TenantProfile.user_id == user_id
        )
    )

    return result.scalar_one_or_none()


async def create_tenant_profile(
    db: AsyncSession,
    current_user: User,
    data: TenantProfileCreate,
) -> TenantProfile:
    if current_user.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can create a tenant profile.",
        )

    existing = await get_tenant_profile(
        db,
        current_user.id,
    )

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Tenant profile already exists.",
        )

    profile = TenantProfile(
        user_id=current_user.id,
        date_of_birth=data.date_of_birth,
        aadhaar_number=data.aadhaar_number,
        pan_number=data.pan_number,
        permanent_address=data.permanent_address,
        emergency_contact_name=data.emergency_contact_name,
        emergency_contact_phone=data.emergency_contact_phone,
        kyc_status="PENDING",
    )

    db.add(profile)
    await db.commit()
    await db.refresh(profile)

    return profile


async def update_tenant_profile(
    db: AsyncSession,
    current_user: User,
    data: TenantProfileUpdate,
) -> TenantProfile:
    if current_user.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can update a tenant profile.",
        )

    profile = await get_tenant_profile(
        db,
        current_user.id,
    )

    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenant profile not found.",
        )

    update_data = data.model_dump(
        exclude_unset=True,
    )

    for field, value in update_data.items():
        setattr(profile, field, value)

    await db.commit()
    await db.refresh(profile)

    return profile