from datetime import datetime, timezone
from uuid import UUID

import razorpay
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.payment import (
    Payment,
    PaymentMethod,
    PaymentStatus,
)
from app.models.rent_invoice import (
    RentInvoice,
    RentInvoiceStatus,
)
from app.models.user import User, UserRole
from app.models.notification import NotificationType
from app.schemas.payment import PaymentCreate
from app.services.notification_service import create_notification


def get_razorpay_client():
    return razorpay.Client(
        auth=(
            settings.razorpay_key_id,
            settings.razorpay_key_secret,
        )
    )


async def create_payment(
    db: AsyncSession,
    tenant: User,
    data: PaymentCreate,
):
    if tenant.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can create payments.",
        )

    result = await db.execute(
        select(RentInvoice).where(
            RentInvoice.id == data.invoice_id,
            RentInvoice.tenant_id == tenant.id,
        )
    )

    invoice = result.scalar_one_or_none()

    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found.",
        )

    if invoice.status not in {
        RentInvoiceStatus.PENDING,
        RentInvoiceStatus.OVERDUE,
    }:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This invoice is not available for payment.",
        )

    existing_result = await db.execute(
        select(Payment)
        .where(
            Payment.invoice_id == invoice.id,
            Payment.tenant_id == tenant.id,
            Payment.status == PaymentStatus.CREATED,
        )
        .order_by(Payment.created_at.desc())
    )

    existing_payment = existing_result.scalars().first()

    if existing_payment:
        return existing_payment

    payment = Payment(
        invoice_id=invoice.id,
        tenant_id=tenant.id,
        amount=invoice.amount,
        payment_method=data.payment_method,
        status=PaymentStatus.CREATED,
    )

    db.add(payment)

    await db.commit()
    await db.refresh(payment)

    return payment


async def create_razorpay_order(
    db: AsyncSession,
    tenant: User,
    invoice_id: UUID,
):
    if tenant.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can create Razorpay orders.",
        )

    invoice_result = await db.execute(
        select(RentInvoice).where(
            RentInvoice.id == invoice_id,
            RentInvoice.tenant_id == tenant.id,
        )
    )

    invoice = invoice_result.scalar_one_or_none()

    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found.",
        )

    if invoice.status not in {
        RentInvoiceStatus.PENDING,
        RentInvoiceStatus.OVERDUE,
    }:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This invoice is not available for payment.",
        )

    payment_result = await db.execute(
        select(Payment)
        .where(
            Payment.invoice_id == invoice.id,
            Payment.tenant_id == tenant.id,
            Payment.status == PaymentStatus.CREATED,
        )
        .order_by(Payment.created_at.desc())
    )

    payment = payment_result.scalars().first()

    if payment and payment.gateway_order_id:
        return {
            "payment_id": payment.id,
            "invoice_id": invoice.id,
            "amount": float(payment.amount),
            "amount_paise": int(round(float(payment.amount) * 100)),
            "currency": settings.razorpay_currency,
            "razorpay_key_id": settings.razorpay_key_id,
            "razorpay_order_id": payment.gateway_order_id,
        }

    if not payment:
        payment = Payment(
            invoice_id=invoice.id,
            tenant_id=tenant.id,
            amount=invoice.amount,
            payment_method=PaymentMethod.RAZORPAY,
            status=PaymentStatus.CREATED,
        )

        db.add(payment)
        await db.flush()

    amount_paise = int(round(float(invoice.amount) * 100))

    if amount_paise <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invoice amount must be greater than zero.",
        )

    client = get_razorpay_client()

    try:
        order = client.order.create(
            {
                "amount": amount_paise,
                "currency": settings.razorpay_currency,
                "receipt": str(payment.id),
                "notes": {
                    "payment_id": str(payment.id),
                    "invoice_id": str(invoice.id),
                    "tenant_id": str(tenant.id),
                },
            }
        )
    except Exception as exc:
        await db.rollback()

        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to create Razorpay order: {exc}",
        )

    payment.gateway_order_id = order["id"]
    payment.payment_method = PaymentMethod.RAZORPAY

    await db.commit()
    await db.refresh(payment)

    return {
        "payment_id": payment.id,
        "invoice_id": invoice.id,
        "amount": float(payment.amount),
        "amount_paise": amount_paise,
        "currency": settings.razorpay_currency,
        "razorpay_key_id": settings.razorpay_key_id,
        "razorpay_order_id": order["id"],
    }


async def verify_razorpay_payment(
    db: AsyncSession,
    tenant: User,
    payment_id: UUID,
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
):
    if tenant.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can verify payments.",
        )

    result = await db.execute(
        select(Payment).where(
            Payment.id == payment_id,
            Payment.tenant_id == tenant.id,
        )
    )

    payment = result.scalar_one_or_none()

    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found.",
        )

    if payment.status == PaymentStatus.SUCCESS:
        return payment

    if not payment.gateway_order_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Razorpay order was not created.",
        )

    if payment.gateway_order_id != razorpay_order_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Razorpay order ID mismatch.",
        )

    client = get_razorpay_client()

    try:
        client.utility.verify_payment_signature(
            {
                "razorpay_order_id": razorpay_order_id,
                "razorpay_payment_id": razorpay_payment_id,
                "razorpay_signature": razorpay_signature,
            }
        )
    except Exception:
        payment.status = PaymentStatus.FAILED
        await db.commit()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Razorpay payment signature verification failed.",
        )

    payment.gateway_payment_id = razorpay_payment_id
    payment.gateway_signature = razorpay_signature
    payment.status = PaymentStatus.SUCCESS
    payment.paid_at = datetime.now(timezone.utc)

    invoice_result = await db.execute(
        select(RentInvoice).where(
            RentInvoice.id == payment.invoice_id
        )
    )

    invoice = invoice_result.scalar_one_or_none()

    if not invoice:
        await db.rollback()

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found.",
        )

    invoice.status = RentInvoiceStatus.PAID
    invoice.paid_date = datetime.now(timezone.utc).date()

    await db.commit()
    await db.refresh(payment)

    await create_notification(
        db=db,
        user_id=tenant.id,
        notification_type=NotificationType.PAYMENT_SUCCESS,
        title="Rent Payment Successful",
        message=(
            f"Your payment of ₹{float(payment.amount):.2f} "
            f"for invoice {invoice.invoice_number} "
            f"was successful."
        ),
    )

    return payment


async def mock_payment_success(
    db: AsyncSession,
    tenant: User,
    payment_id: UUID,
    gateway_payment_id: str,
):
    if tenant.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can complete payments.",
        )

    result = await db.execute(
        select(Payment).where(
            Payment.id == payment_id,
            Payment.tenant_id == tenant.id,
        )
    )

    payment = result.scalar_one_or_none()

    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found.",
        )

    if payment.status != PaymentStatus.CREATED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This payment cannot be completed.",
        )

    invoice_result = await db.execute(
        select(RentInvoice).where(
            RentInvoice.id == payment.invoice_id
        )
    )

    invoice = invoice_result.scalar_one_or_none()

    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found.",
        )

    payment.status = PaymentStatus.SUCCESS
    payment.gateway_payment_id = gateway_payment_id
    payment.paid_at = datetime.now(timezone.utc)

    invoice.status = RentInvoiceStatus.PAID
    invoice.paid_date = datetime.now(timezone.utc).date()

    await db.commit()
    await db.refresh(payment)

    await create_notification(
        db=db,
        user_id=tenant.id,
        notification_type=NotificationType.PAYMENT_SUCCESS,
        title="Rent Payment Successful",
        message=(
            f"Your payment of ₹{float(payment.amount):.2f} "
            f"for invoice {invoice.invoice_number} "
            f"was successful."
        ),
    )

    return payment


async def handle_razorpay_webhook(
    db: AsyncSession,
    payload: dict,
):
    event = payload.get("event")

    payment_entity = (
        payload.get("payload", {})
        .get("payment", {})
        .get("entity", {})
    )

    razorpay_payment_id = payment_entity.get("id")
    razorpay_order_id = payment_entity.get("order_id")

    if not razorpay_payment_id or not razorpay_order_id:
        return {"success": True, "message": "Webhook ignored."}

    result = await db.execute(
        select(Payment).where(
            Payment.gateway_order_id == razorpay_order_id
        )
    )

    payment = result.scalar_one_or_none()

    if not payment:
        return {"success": True, "message": "Payment not found."}

    if event == "payment.captured":
        if payment.status == PaymentStatus.SUCCESS:
            return {
                "success": True,
                "message": "Payment already processed.",
            }

        payment.status = PaymentStatus.SUCCESS
        payment.gateway_payment_id = razorpay_payment_id
        payment.paid_at = datetime.now(timezone.utc)

        invoice_result = await db.execute(
            select(RentInvoice).where(
                RentInvoice.id == payment.invoice_id
            )
        )

        invoice = invoice_result.scalar_one_or_none()

        if invoice and invoice.status != RentInvoiceStatus.PAID:
            invoice.status = RentInvoiceStatus.PAID
            invoice.paid_date = datetime.now(timezone.utc).date()

        await db.commit()

    elif event == "payment.failed":
        if payment.status == PaymentStatus.CREATED:
            payment.status = PaymentStatus.FAILED
            await db.commit()

    return {
        "success": True,
        "message": "Webhook processed.",
    }


async def get_tenant_payments(
    db: AsyncSession,
    tenant: User,
):
    if tenant.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can view payments.",
        )

    result = await db.execute(
        select(Payment)
        .where(Payment.tenant_id == tenant.id)
        .order_by(Payment.created_at.desc())
    )

    return list(result.scalars().all())


async def get_owner_payments(
    db: AsyncSession,
    owner: User,
):
    if owner.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can view payments.",
        )

    from app.models.property import Property
    from app.models.rental_agreement import RentalAgreement
    from app.models.unit import Unit

    result = await db.execute(
        select(Payment)
        .join(
            RentInvoice,
            Payment.invoice_id == RentInvoice.id,
        )
        .join(
            RentalAgreement,
            RentInvoice.agreement_id == RentalAgreement.id,
        )
        .join(
            Unit,
            RentalAgreement.unit_id == Unit.id,
        )
        .join(
            Property,
            Unit.property_id == Property.id,
        )
        .where(Property.owner_id == owner.id)
        .order_by(Payment.created_at.desc())
    )

    return list(result.scalars().all())