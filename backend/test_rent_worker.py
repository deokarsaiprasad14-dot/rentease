import asyncio

from app.workers.rent_reminder_worker import process_rent_invoices


async def main():
    await process_rent_invoices()
    print("Rent reminder worker completed successfully.")


if __name__ == "__main__":
    asyncio.run(main())