from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.property import Property
from app.models.rental_agreement import AgreementStatus, RentalAgreement
from app.models.unit import Unit, UnitStatus
from app.models.user import User, UserRole
from app.models.notification import NotificationType
from app.schemas.rental_agreement import RentalAgreementCreate
from app.services.notification_service import create_notification


async def create_rental_agreement(
    db: AsyncSession,
    owner: User,
    data: RentalAgreementCreate,
):
    # Only owners can create rental agreements.
    if owner.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can create rental agreements.",
        )

    # Find the unit and verify that this owner owns its property.
    result = await db.execute(
        select(Unit)
        .join(Property, Unit.property_id == Property.id)
        .where(
            Unit.id == data.unit_id,
            Property.owner_id == owner.id,
        )
    )

    unit = result.scalar_one_or_none()

    if not unit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Unit not found or you do not own this unit.",
        )

    # Unit must currently be available.
    if unit.status != UnitStatus.AVAILABLE:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This unit is not available.",
        )

    # Verify tenant exists and is actually a TENANT.
    tenant_result = await db.execute(
        select(User).where(
            User.id == data.tenant_id,
            User.role == UserRole.TENANT,
            User.is_active.is_(True),
        )
    )

    tenant = tenant_result.scalar_one_or_none()

    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active tenant not found.",
        )

    # Prevent the tenant from having two active agreements.
    tenant_agreement_result = await db.execute(
        select(RentalAgreement).where(
            RentalAgreement.tenant_id == data.tenant_id,
            RentalAgreement.status == AgreementStatus.ACTIVE,
        )
    )

    if tenant_agreement_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This tenant already has an active rental agreement.",
        )

    # Prevent the unit from having two active agreements.
    unit_agreement_result = await db.execute(
        select(RentalAgreement).where(
            RentalAgreement.unit_id == data.unit_id,
            RentalAgreement.status == AgreementStatus.ACTIVE,
        )
    )

    if unit_agreement_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This unit already has an active rental agreement.",
        )

    # Create agreement.
    agreement = RentalAgreement(
        unit_id=data.unit_id,
        tenant_id=data.tenant_id,
        start_date=data.start_date,
        end_date=data.end_date,
        monthly_rent=data.monthly_rent,
        security_deposit=data.security_deposit,
        terms=data.terms,
        status=AgreementStatus.ACTIVE,
    )

    db.add(agreement)

    # Once an active agreement is created,
    # the unit becomes occupied.
    unit.status = UnitStatus.OCCUPIED

    await db.commit()
    await db.refresh(agreement)

    # Notify the tenant about the new rental agreement.
    await create_notification(
        db=db,
        user_id=agreement.tenant_id,
        notification_type=NotificationType.AGREEMENT,
        title="Rental Agreement Created",
        message=(
            f"Your rental agreement has been created. "
            f"Monthly rent: ₹{agreement.monthly_rent:.2f}. "
            f"Security deposit: ₹{agreement.security_deposit:.2f}. "
            f"Agreement period: "
            f"{agreement.start_date.strftime('%d %B %Y')} to "
            f"{agreement.end_date.strftime('%d %B %Y')}."
        ),
    )

    return agreement


async def get_owner_agreements(
    db: AsyncSession,
    owner: User,
):
    if owner.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can view owner agreements.",
        )

    result = await db.execute(
        select(RentalAgreement)
        .join(Unit, RentalAgreement.unit_id == Unit.id)
        .join(Property, Unit.property_id == Property.id)
        .where(Property.owner_id == owner.id)
        .order_by(RentalAgreement.created_at.desc())
    )

    return list(result.scalars().all())


async def get_tenant_agreements(
    db: AsyncSession,
    tenant: User,
):
    if tenant.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can view tenant agreements.",
        )

    result = await db.execute(
        select(RentalAgreement)
        .where(RentalAgreement.tenant_id == tenant.id)
        .order_by(RentalAgreement.created_at.desc())
    )

    return list(result.scalars().all())