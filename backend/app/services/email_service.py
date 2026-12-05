import aiosmtplib
from email.message import EmailMessage

from app.core.config import settings


async def send_otp_email(to_email: str, otp: str) -> None:
    message = EmailMessage()
    message["Subject"] = "RentEase Email Verification"
    message["From"] = settings.smtp_from_email
    message["To"] = to_email
    message.set_content(
        f"Your RentEase verification code is {otp}.\n"
        "It expires in 10 minutes. Do not share this code."
    )

    await aiosmtplib.send(
        message,
        hostname=settings.smtp_host,
        port=settings.smtp_port,
        username=settings.smtp_username,
        password=settings.smtp_password,
        start_tls=True,
        timeout=20,
    )