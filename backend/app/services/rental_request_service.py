from datetime import date, timedelta
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.notification import NotificationType
from app.models.property import Property
from app.models.rental_agreement import AgreementStatus, RentalAgreement
from app.models.rental_request import RentalRequest, RentalRequestStatus
from app.models.unit import Unit, UnitStatus
from app.models.user import User, UserRole
from app.schemas.rental_agreement import RentalAgreementCreate
from app.schemas.rent_invoice import RentInvoiceCreate
from app.services.notification_service import create_notification
from app.services.rental_agreement_service import create_rental_agreement
from app.services.rent_invoice_service import create_rent_invoice


async def create_rental_request(
    db: AsyncSession,
    tenant: User,
    unit_id: UUID,
    message: str | None,
):
    # --------------------------------------------------------
    # Only tenants can create rental requests
    # --------------------------------------------------------

    if tenant.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can send rental requests.",
        )

    # --------------------------------------------------------
    # Find requested unit
    # --------------------------------------------------------

    result = await db.execute(
        select(Unit).where(
            Unit.id == unit_id
        )
    )

    unit = result.scalar_one_or_none()

    if not unit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Unit not found.",
        )

    # --------------------------------------------------------
    # Unit must be available
    # --------------------------------------------------------

    if unit.status != UnitStatus.AVAILABLE:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This unit is not available.",
        )

    # --------------------------------------------------------
    # Prevent duplicate pending request
    # --------------------------------------------------------

    existing_result = await db.execute(
        select(RentalRequest).where(
            RentalRequest.tenant_id == tenant.id,
            RentalRequest.unit_id == unit_id,
            RentalRequest.status == RentalRequestStatus.PENDING,
        )
    )

    existing_request = existing_result.scalar_one_or_none()

    if existing_request:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have a pending request for this unit.",
        )

    # --------------------------------------------------------
    # Create rental request
    # --------------------------------------------------------

    rental_request = RentalRequest(
        tenant_id=tenant.id,
        unit_id=unit_id,
        message=message,
        status=RentalRequestStatus.PENDING,
    )

    db.add(rental_request)

    await db.flush()

    # --------------------------------------------------------
    # Find property owner
    # --------------------------------------------------------

    owner_result = await db.execute(
        select(Property.owner_id).where(
            Property.id == unit.property_id
        )
    )

    owner_id = owner_result.scalar_one_or_none()

    if not owner_id:
        await db.rollback()

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property owner not found.",
        )

    # --------------------------------------------------------
    # Notify owner
    # --------------------------------------------------------

    await create_notification(
        db=db,
        user_id=owner_id,
        notification_type=NotificationType.RENTAL_REQUEST,
        title="New Rental Request",
        message=(
            f"A tenant has submitted a rental request "
            f"for unit {unit.unit_number}."
        ),
    )

    await db.commit()
    await db.refresh(rental_request)

    return rental_request


async def get_my_rental_requests(
    db: AsyncSession,
    tenant: User,
):
    # --------------------------------------------------------
    # Only tenants can view their requests
    # --------------------------------------------------------

    if tenant.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can view their rental requests.",
        )

    result = await db.execute(
        select(RentalRequest)
        .where(
            RentalRequest.tenant_id == tenant.id
        )
        .order_by(
            RentalRequest.created_at.desc()
        )
    )

    return list(result.scalars().all())


async def get_owner_rental_requests(
    db: AsyncSession,
    owner: User,
):
    # --------------------------------------------------------
    # Only owners can view owner requests
    # --------------------------------------------------------

    if owner.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can view rental requests.",
        )

    result = await db.execute(
        select(RentalRequest)
        .join(
            Unit,
            RentalRequest.unit_id == Unit.id,
        )
        .join(
            Property,
            Unit.property_id == Property.id,
        )
        .where(
            Property.owner_id == owner.id
        )
        .order_by(
            RentalRequest.created_at.desc()
        )
    )

    return list(result.scalars().all())


async def update_rental_request_status(
    db: AsyncSession,
    owner: User,
    request_id: UUID,
    new_status: RentalRequestStatus,
):
    # --------------------------------------------------------
    # Only owners can approve/reject requests
    # --------------------------------------------------------

    if owner.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can update rental requests.",
        )

    # --------------------------------------------------------
    # Find request belonging to this owner's property
    # --------------------------------------------------------

    result = await db.execute(
        select(RentalRequest)
        .join(
            Unit,
            RentalRequest.unit_id == Unit.id,
        )
        .join(
            Property,
            Unit.property_id == Property.id,
        )
        .where(
            RentalRequest.id == request_id,
            Property.owner_id == owner.id,
        )
    )

    rental_request = result.scalar_one_or_none()

    if not rental_request:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rental request not found.",
        )

    # --------------------------------------------------------
    # Only pending requests can be updated
    # --------------------------------------------------------

    if rental_request.status != RentalRequestStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending requests can be updated.",
        )

    # --------------------------------------------------------
    # Find requested unit
    # --------------------------------------------------------

    unit_result = await db.execute(
        select(Unit).where(
            Unit.id == rental_request.unit_id
        )
    )

    unit = unit_result.scalar_one_or_none()

    if not unit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Unit not found.",
        )

    # ========================================================
    # REJECTION
    # ========================================================

    if new_status == RentalRequestStatus.REJECTED:

        rental_request.status = RentalRequestStatus.REJECTED

        await db.commit()
        await db.refresh(rental_request)

        await create_notification(
            db=db,
            user_id=rental_request.tenant_id,
            notification_type=NotificationType.RENTAL_REQUEST,
            title="Rental Request Rejected",
            message=(
                f"Your rental request for unit "
                f"{unit.unit_number} has been rejected "
                f"by the owner."
            ),
        )

        return rental_request

    # ========================================================
    # APPROVAL
    # ========================================================

    if new_status == RentalRequestStatus.APPROVED:

        # ----------------------------------------------------
        # Unit must still be available
        # ----------------------------------------------------

        if unit.status != UnitStatus.AVAILABLE:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This unit is no longer available.",
            )

        # ----------------------------------------------------
        # Check whether tenant already has an active agreement
        # ----------------------------------------------------

        tenant_agreement_result = await db.execute(
            select(RentalAgreement).where(
                RentalAgreement.tenant_id == rental_request.tenant_id,
                RentalAgreement.status == AgreementStatus.ACTIVE,
            )
        )

        existing_tenant_agreement = (
            tenant_agreement_result.scalar_one_or_none()
        )

        if existing_tenant_agreement:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    "This tenant already has an active "
                    "rental agreement."
                ),
            )

        # ----------------------------------------------------
        # Check whether unit already has active agreement
        # ----------------------------------------------------

        unit_agreement_result = await db.execute(
            select(RentalAgreement).where(
                RentalAgreement.unit_id == rental_request.unit_id,
                RentalAgreement.status == AgreementStatus.ACTIVE,
            )
        )

        existing_unit_agreement = (
            unit_agreement_result.scalar_one_or_none()
        )

        if existing_unit_agreement:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    "This unit already has an active "
                    "rental agreement."
                ),
            )

        # ----------------------------------------------------
        # Create agreement dates
        #
        # Start = today
        # End = one year minus one day
        # ----------------------------------------------------

        start_date = date.today()
        end_date = start_date + timedelta(days=364)

        # ----------------------------------------------------
        # Create agreement
        #
        # This service:
        # - validates owner
        # - validates tenant
        # - creates ACTIVE agreement
        # - changes unit to OCCUPIED
        # - sends agreement notification
        # ----------------------------------------------------

        agreement_data = RentalAgreementCreate(
            unit_id=unit.id,
            tenant_id=rental_request.tenant_id,
            start_date=start_date,
            end_date=end_date,
            monthly_rent=float(unit.monthly_rent),
            security_deposit=float(unit.security_deposit),
            terms=(
                "Standard residential rental agreement. "
                "Subject to the terms agreed between the "
                "owner and tenant."
            ),
        )

        agreement = await create_rental_agreement(
            db=db,
            owner=owner,
            data=agreement_data,
        )

        # ----------------------------------------------------
        # Create the first rent invoice automatically
        #
        # Example:
        # Agreement starts on 06 Oct 2026
        # Billing month = 01 Oct 2026
        # Due date = 10 Oct 2026
        # Amount = agreement monthly rent
        # ----------------------------------------------------

        billing_month = date(
            start_date.year,
            start_date.month,
            1,
        )

        due_day = 10

        # Make sure the due date is valid for the month.
        # This also handles February and other shorter months.
        from calendar import monthrange

        last_day = monthrange(
            billing_month.year,
            billing_month.month,
        )[1]

        due_date = date(
            billing_month.year,
            billing_month.month,
            min(due_day, last_day),
        )

        invoice_data = RentInvoiceCreate(
            agreement_id=agreement.id,
            billing_month=billing_month,
            amount=float(agreement.monthly_rent),
            due_date=due_date,
        )

        await create_rent_invoice(
            db=db,
            owner=owner,
            data=invoice_data,
        )

        # ----------------------------------------------------
        # Agreement creation and first invoice are now complete.
        # Mark request as approved.
        # ----------------------------------------------------

        rental_request.status = RentalRequestStatus.APPROVED

        await db.commit()
        await db.refresh(rental_request)

        # ----------------------------------------------------
        # Send rental-request approval notification
        # ----------------------------------------------------

        await create_notification(
            db=db,
            user_id=rental_request.tenant_id,
            notification_type=NotificationType.RENTAL_REQUEST,
            title="Rental Request Approved",
            message=(
                f"Your rental request for unit "
                f"{unit.unit_number} has been approved. "
                f"Your rental agreement and first rent invoice "
                f"have been created."
            ),
        )

        return rental_request

    # --------------------------------------------------------
    # Reject unsupported status transitions
    # --------------------------------------------------------

    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=(
            "Only APPROVED or REJECTED status transitions "
            "are supported."
        ),
    )