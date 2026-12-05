from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.maintenance import (
    MaintenanceRequest,
    MaintenanceStatus,
)
from app.models.notification import NotificationType
from app.models.property import Property
from app.models.rental_agreement import (
    AgreementStatus,
    RentalAgreement,
)
from app.models.unit import Unit
from app.models.user import User, UserRole
from app.schemas.maintenance import MaintenanceRequestCreate
from app.services.notification_service import create_notification


async def create_maintenance_request(
    db: AsyncSession,
    tenant: User,
    data: MaintenanceRequestCreate,
):
    if tenant.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can create maintenance requests.",
        )

    # Verify that the tenant actually rents this unit.
    agreement_result = await db.execute(
        select(RentalAgreement)
        .where(
            RentalAgreement.unit_id == data.unit_id,
            RentalAgreement.tenant_id == tenant.id,
            RentalAgreement.status == AgreementStatus.ACTIVE,
        )
    )

    agreement = agreement_result.scalar_one_or_none()

    if not agreement:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have an active rental agreement for this unit.",
        )

    # Create maintenance request.
    request = MaintenanceRequest(
        unit_id=data.unit_id,
        tenant_id=tenant.id,
        title=data.title,
        description=data.description,
        priority=data.priority,
        status=MaintenanceStatus.OPEN,
    )

    db.add(request)

    await db.commit()
    await db.refresh(request)

    # Find the owner of the property.
    owner_result = await db.execute(
        select(User)
        .join(Property, User.id == Property.owner_id)
        .join(Unit, Property.id == Unit.property_id)
        .where(
            Unit.id == data.unit_id,
            User.role == UserRole.OWNER,
        )
    )

    owner = owner_result.scalar_one_or_none()

    # Notify owner about the new maintenance request.
    if owner:
        await create_notification(
            db=db,
            user_id=owner.id,
            notification_type=NotificationType.MAINTENANCE,
            title="New Maintenance Request",
            message=(
                f"New maintenance request: {request.title}. "
                f"Priority: {request.priority.value}."
            ),
        )

    return request


async def get_tenant_maintenance_requests(
    db: AsyncSession,
    tenant: User,
):
    if tenant.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can view tenant maintenance requests.",
        )

    result = await db.execute(
        select(MaintenanceRequest)
        .where(
            MaintenanceRequest.tenant_id == tenant.id
        )
        .order_by(
            MaintenanceRequest.created_at.desc()
        )
    )

    return list(result.scalars().all())


async def get_owner_maintenance_requests(
    db: AsyncSession,
    owner: User,
):
    if owner.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can view maintenance requests.",
        )

    result = await db.execute(
        select(MaintenanceRequest)
        .join(
            Unit,
            MaintenanceRequest.unit_id == Unit.id,
        )
        .join(
            Property,
            Unit.property_id == Property.id,
        )
        .where(
            Property.owner_id == owner.id
        )
        .order_by(
            MaintenanceRequest.created_at.desc()
        )
    )

    return list(result.scalars().all())


async def update_maintenance_status(
    db: AsyncSession,
    owner: User,
    request_id: UUID,
    new_status: MaintenanceStatus,
    resolution_note: str | None,
):
    if owner.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can update maintenance requests.",
        )

    result = await db.execute(
        select(MaintenanceRequest)
        .join(
            Unit,
            MaintenanceRequest.unit_id == Unit.id,
        )
        .join(
            Property,
            Unit.property_id == Property.id,
        )
        .where(
            MaintenanceRequest.id == request_id,
            Property.owner_id == owner.id,
        )
    )

    request = result.scalar_one_or_none()

    if not request:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Maintenance request not found.",
        )

    if request.status == MaintenanceStatus.CANCELLED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cancelled requests cannot be updated.",
        )

    request.status = new_status

    if resolution_note is not None:
        request.resolution_note = resolution_note

    await db.commit()
    await db.refresh(request)

    # Notify tenant about the maintenance status change.
    status_messages = {
        MaintenanceStatus.OPEN: "Your maintenance request is now open.",
        MaintenanceStatus.IN_PROGRESS: "Your maintenance request is now in progress.",
        MaintenanceStatus.RESOLVED: "Your maintenance request has been resolved.",
        MaintenanceStatus.CANCELLED: "Your maintenance request has been cancelled.",
    }

    message = status_messages.get(
        new_status,
        f"Your maintenance request status is now {new_status.value}.",
    )

    if resolution_note:
        message += f" Resolution note: {resolution_note}"

    await create_notification(
        db=db,
        user_id=request.tenant_id,
        notification_type=NotificationType.MAINTENANCE,
        title="Maintenance Request Updated",
        message=message,
    )

    return request