from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.user_settings import (
    UserSettingsResponse,
    UserSettingsUpdate,
)
from app.services.user_settings_service import (
    get_user_settings,
    update_user_settings,
)


router = APIRouter(
    prefix="/settings",
    tags=["Settings"],
)


@router.get(
    "",
    response_model=UserSettingsResponse,
)
async def get_settings(
    current_user: User = Depends(
        get_current_user
    ),
    db: AsyncSession = Depends(get_db),
):
    return await get_user_settings(
        db=db,
        user=current_user,
    )


@router.put(
    "",
    response_model=UserSettingsResponse,
)
async def update_settings(
    data: UserSettingsUpdate,
    current_user: User = Depends(
        get_current_user
    ),
    db: AsyncSession = Depends(get_db),
):
    return await update_user_settings(
        db=db,
        user=current_user,
        data=data,
    )