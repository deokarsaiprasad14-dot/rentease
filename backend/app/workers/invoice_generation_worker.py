from calendar import monthrange
from datetime import date

from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models.rent_invoice import RentInvoice
from app.models.rental_agreement import AgreementStatus, RentalAgreement
from app.models.notification import NotificationType
from app.services.notification_service import create_notification


def next_month(year: int, month: int) -> tuple[int, int]:
    if month == 12:
        return year + 1, 1
    return year, month + 1


async def generate_monthly_invoices():
    today = date.today()

    year = today.year
    month = today.month

    billing_month = date(year, month, 1)

    due_day = 10
    last_day = monthrange(year, month)[1]
    due_date = date(year, month, min(due_day, last_day))

    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(RentalAgreement).where(
                RentalAgreement.status == AgreementStatus.ACTIVE,
                RentalAgreement.start_date <= today,
                RentalAgreement.end_date >= today,
            )
        )

        agreements = list(result.scalars().all())

        created_count = 0

        for agreement in agreements:
            existing_result = await db.execute(
                select(RentInvoice).where(
                    RentInvoice.agreement_id == agreement.id,
                    RentInvoice.billing_month == billing_month,
                )
            )

            existing_invoice = existing_result.scalar_one_or_none()

            if existing_invoice:
                continue

            invoice_number = (
                f"RENT-{year}{month:02d}-"
                f"{str(agreement.id).replace('-', '')[:8].upper()}"
            )

            invoice = RentInvoice(
                agreement_id=agreement.id,
                tenant_id=agreement.tenant_id,
                invoice_number=invoice_number,
                billing_month=billing_month,
                amount=agreement.monthly_rent,
                due_date=due_date,
            )

            db.add(invoice)

            await db.flush()

            await create_notification(
                db=db,
                user_id=agreement.tenant_id,
                notification_type=NotificationType.RENT_REMINDER,
                title="Monthly Rent Invoice Created",
                message=(
                    f"Your rent invoice {invoice.invoice_number} "
                    f"for ₹{agreement.monthly_rent:.2f} "
                    f"is due on {due_date.strftime('%d %B %Y')}."
                ),
            )

            created_count += 1

        await db.commit()

        print(
            f"Monthly invoice generation completed. "
            f"Created {created_count} invoice(s)."
        )


if __name__ == "__main__":
    import asyncio

    asyncio.run(generate_monthly_invoices())