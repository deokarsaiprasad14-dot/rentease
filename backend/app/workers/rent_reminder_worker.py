from datetime import date

from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models.rent_invoice import RentInvoice, RentInvoiceStatus
from app.models.notification import Notification, NotificationType
from app.services.notification_service import create_notification


async def reminder_already_sent(
    db,
    invoice: RentInvoice,
    title: str,
):
    result = await db.execute(
        select(Notification).where(
            Notification.user_id == invoice.tenant_id,
            Notification.notification_type == NotificationType.RENT_REMINDER,
            Notification.title == title,
            Notification.message.contains(invoice.invoice_number),
        )
    )

    return result.scalar_one_or_none() is not None


async def process_rent_invoices():
    today = date.today()

    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(RentInvoice).where(
                RentInvoice.status == RentInvoiceStatus.PENDING
            )
        )

        invoices = list(result.scalars().all())

        for invoice in invoices:
            days_until_due = (invoice.due_date - today).days

            # Overdue
            if days_until_due < 0:
                invoice.status = RentInvoiceStatus.OVERDUE

                await db.commit()

                title = "Rent Overdue"

                already_sent = await reminder_already_sent(
                    db,
                    invoice,
                    title,
                )

                if not already_sent:
                    await create_notification(
                        db=db,
                        user_id=invoice.tenant_id,
                        notification_type=NotificationType.RENT_REMINDER,
                        title=title,
                        message=(
                            f"Your rent invoice {invoice.invoice_number} "
                            f"for ₹{invoice.amount:.2f} is overdue."
                        ),
                    )

                continue

            # Due in 3 days
            if days_until_due == 3:
                title = "Rent Due in 3 Days"

                already_sent = await reminder_already_sent(
                    db,
                    invoice,
                    title,
                )

                if not already_sent:
                    await create_notification(
                        db=db,
                        user_id=invoice.tenant_id,
                        notification_type=NotificationType.RENT_REMINDER,
                        title=title,
                        message=(
                            f"Your rent of ₹{invoice.amount:.2f} "
                            f"for invoice {invoice.invoice_number} "
                            f"is due on "
                            f"{invoice.due_date.strftime('%d %B %Y')}."
                        ),
                    )

            # Due tomorrow
            elif days_until_due == 1:
                title = "Rent Due Tomorrow"

                already_sent = await reminder_already_sent(
                    db,
                    invoice,
                    title,
                )

                if not already_sent:
                    await create_notification(
                        db=db,
                        user_id=invoice.tenant_id,
                        notification_type=NotificationType.RENT_REMINDER,
                        title=title,
                        message=(
                            f"Your rent of ₹{invoice.amount:.2f} "
                            f"for invoice {invoice.invoice_number} "
                            f"is due tomorrow."
                        ),
                    )