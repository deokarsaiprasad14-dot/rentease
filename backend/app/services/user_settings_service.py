from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.models.user_settings import UserSettings
from app.schemas.user_settings import UserSettingsUpdate


async def get_user_settings(
    db: AsyncSession,
    user: User,
) -> UserSettings:
    result = await db.execute(
        select(UserSettings).where(
            UserSettings.user_id == user.id
        )
    )

    settings = result.scalar_one_or_none()

    if settings:
        return settings

    settings = UserSettings(
        user_id=user.id,
    )

    db.add(settings)

    await db.commit()
    await db.refresh(settings)

    return settings


async def update_user_settings(
    db: AsyncSession,
    user: User,
    data: UserSettingsUpdate,
) -> UserSettings:
    result = await db.execute(
        select(UserSettings).where(
            UserSettings.user_id == user.id
        )
    )

    settings = result.scalar_one_or_none()

    if not settings:
        settings = UserSettings(
            user_id=user.id,
        )

        db.add(settings)

        await db.flush()

    update_data = data.model_dump(
        exclude_unset=True
    )

    for field, value in update_data.items():
        setattr(
            settings,
            field,
            value,
        )

    await db.commit()
    await db.refresh(settings)

    return settings