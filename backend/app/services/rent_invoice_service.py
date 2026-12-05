from datetime import date
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.property import Property
from app.models.rental_agreement import (
    AgreementStatus,
    RentalAgreement,
)
from app.models.rent_invoice import (
    RentInvoice,
    RentInvoiceStatus,
)
from app.models.unit import Unit
from app.models.user import User, UserRole
from app.schemas.rent_invoice import RentInvoiceCreate

from app.models.notification import NotificationType
from app.services.notification_service import create_notification

async def create_rent_invoice(
    db: AsyncSession,
    owner: User,
    data: RentInvoiceCreate,
):
    if owner.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can create rent invoices.",
        )

    # Find the agreement and verify that the owner owns its unit.
    result = await db.execute(
        select(RentalAgreement)
        .join(Unit, RentalAgreement.unit_id == Unit.id)
        .join(Property, Unit.property_id == Property.id)
        .where(
            RentalAgreement.id == data.agreement_id,
            Property.owner_id == owner.id,
        )
    )

    agreement = result.scalar_one_or_none()

    if not agreement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rental agreement not found or you do not own this agreement.",
        )

    if agreement.status != AgreementStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Invoices can only be created for active agreements.",
        )

    # Prevent duplicate invoice for the same agreement and billing month.
    existing_result = await db.execute(
        select(RentInvoice).where(
            RentInvoice.agreement_id == data.agreement_id,
            RentInvoice.billing_month == data.billing_month,
        )
    )

    if existing_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An invoice already exists for this billing month.",
        )

    # Generate a simple unique invoice number.
    invoice_number = (
        f"RENT-{data.billing_month.strftime('%Y%m')}-"
        f"{str(agreement.id)[:8].upper()}"
    )

    invoice = RentInvoice(
        agreement_id=agreement.id,
        tenant_id=agreement.tenant_id,
        invoice_number=invoice_number,
        billing_month=data.billing_month,
        amount=data.amount,
        due_date=data.due_date,
        status=RentInvoiceStatus.PENDING,
    )

    db.add(invoice)

    await db.commit()
    await db.refresh(invoice)

    await create_notification(
    db=db,
    user_id=agreement.tenant_id,
    notification_type=NotificationType.RENT_REMINDER,
    title="Rent Invoice Created",
    message=(
        f"Your rent invoice {invoice.invoice_number} "
        f"for ₹{invoice.amount} is due on "
        f"{invoice.due_date.strftime('%d %B %Y')}."
    ),
)

    return invoice


async def get_owner_invoices(
    db: AsyncSession,
    owner: User,
):
    if owner.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can view owner invoices.",
        )

    result = await db.execute(
        select(RentInvoice)
        .join(RentalAgreement, RentInvoice.agreement_id == RentalAgreement.id)
        .join(Unit, RentalAgreement.unit_id == Unit.id)
        .join(Property, Unit.property_id == Property.id)
        .where(Property.owner_id == owner.id)
        .order_by(RentInvoice.created_at.desc())
    )

    return list(result.scalars().all())


async def get_tenant_invoices(
    db: AsyncSession,
    tenant: User,
):
    if tenant.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can view tenant invoices.",
        )

    result = await db.execute(
        select(RentInvoice)
        .where(RentInvoice.tenant_id == tenant.id)
        .order_by(RentInvoice.due_date.desc())
    )

    return list(result.scalars().all())


async def mark_invoice_paid(
    db: AsyncSession,
    owner: User,
    invoice_id: UUID,
    paid_date: date | None,
):
    if owner.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can mark invoices as paid.",
        )

    result = await db.execute(
        select(RentInvoice)
        .join(RentalAgreement, RentInvoice.agreement_id == RentalAgreement.id)
        .join(Unit, RentalAgreement.unit_id == Unit.id)
        .join(Property, Unit.property_id == Property.id)
        .where(
            RentInvoice.id == invoice_id,
            Property.owner_id == owner.id,
        )
    )

    invoice = result.scalar_one_or_none()

    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found.",
        )

    if invoice.status == RentInvoiceStatus.CANCELLED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cancelled invoices cannot be marked as paid.",
        )

    invoice.status = RentInvoiceStatus.PAID
    invoice.paid_date = paid_date or date.today()

    await db.commit()
    await db.refresh(invoice)

    return invoice