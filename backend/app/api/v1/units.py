from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.unit import (
    UnitCreate,
    UnitResponse,
    UnitUpdate,
)
from app.services.unit_service import (
    create_unit,
    delete_unit,
    get_unit,
    get_units,
    update_unit,
)

router = APIRouter(
    prefix="/properties/{property_id}/units",
    tags=["Units"],
)


@router.post(
    "",
    response_model=UnitResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_unit_endpoint(
    property_id: UUID,
    data: UnitCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await create_unit(
        db=db,
        owner_id=current_user.id,
        property_id=property_id,
        data=data,
    )


@router.get(
    "",
    response_model=list[UnitResponse],
)
async def list_units(
    property_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_units(
        db=db,
        owner_id=current_user.id,
        property_id=property_id,
    )


@router.get(
    "/{unit_id}",
    response_model=UnitResponse,
)
async def read_unit(
    property_id: UUID,
    unit_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_unit(
        db=db,
        owner_id=current_user.id,
        property_id=property_id,
        unit_id=unit_id,
    )


@router.put(
    "/{unit_id}",
    response_model=UnitResponse,
)
async def edit_unit(
    property_id: UUID,
    unit_id: UUID,
    data: UnitUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await update_unit(
        db=db,
        owner_id=current_user.id,
        property_id=property_id,
        unit_id=unit_id,
        data=data,
    )


@router.delete(
    "/{unit_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def remove_unit(
    property_id: UUID,
    unit_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await delete_unit(
        db=db,
        owner_id=current_user.id,
        property_id=property_id,
        unit_id=unit_id,
    )