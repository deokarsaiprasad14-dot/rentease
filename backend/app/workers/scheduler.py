import asyncio

from app.workers.invoice_generation_worker import (
    generate_monthly_invoices,
)
from app.workers.rent_reminder_worker import (
    process_rent_invoices,
)


async def run_scheduler():
    while True:
        try:
            print("========================================")
            print("RentEase worker cycle started")
            print("========================================")

            print("Generating monthly invoices...")
            await generate_monthly_invoices()

            print("Processing rent reminders...")
            await process_rent_invoices()

            print("RentEase worker cycle completed.")
            print("Next run in 24 hours.")

        except Exception as exc:
            print(f"RentEase worker error: {exc}")

        await asyncio.sleep(60 * 60 * 24)


if __name__ == "__main__":
    asyncio.run(run_scheduler())