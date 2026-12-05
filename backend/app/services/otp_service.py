import hashlib
import secrets

import redis.asyncio as redis

from app.core.config import settings
from app.services.email_service import send_otp_email


OTP_TTL_SECONDS = 600


def get_redis():
    return redis.from_url(
        settings.redis_url,
        decode_responses=True,
    )


async def send_verification_otp(email: str) -> None:
    client = get_redis()

    try:
        rate_key = f"otp:rate:{email.lower()}"
        if await client.exists(rate_key):
            raise ValueError(
                "Please wait before requesting another code."
            )

        otp = f"{secrets.randbelow(1_000_000):06d}"
        otp_hash = hashlib.sha256(otp.encode()).hexdigest()

        await send_otp_email(email, otp)

        await client.set(
            f"otp:code:{email.lower()}",
            otp_hash,
            ex=OTP_TTL_SECONDS,
        )
        await client.set(rate_key, "1", ex=60)
    finally:
        await client.aclose()


async def verify_email_otp(email: str, otp: str) -> bool:
    client = get_redis()
    key = f"otp:code:{email.lower()}"

    try:
        stored_hash = await client.get(key)
        if not stored_hash:
            return False

        submitted_hash = hashlib.sha256(otp.encode()).hexdigest()
        if not secrets.compare_digest(stored_hash, submitted_hash):
            return False

        await client.delete(key)
        return True
    finally:
        await client.aclose()