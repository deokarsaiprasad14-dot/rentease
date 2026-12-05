from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.property import Property
from app.models.unit import Unit
from app.schemas.unit import UnitCreate, UnitUpdate


async def verify_property_ownership(
    db: AsyncSession,
    owner_id: UUID,
    property_id: UUID,
) -> Property:
    result = await db.execute(
        select(Property).where(
            Property.id == property_id,
            Property.owner_id == owner_id,
        )
    )

    property_obj = result.scalar_one_or_none()

    if not property_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found.",
        )

    return property_obj


async def create_unit(
    db: AsyncSession,
    owner_id: UUID,
    property_id: UUID,
    data: UnitCreate,
) -> Unit:
    await verify_property_ownership(
        db,
        owner_id,
        property_id,
    )

    existing_result = await db.execute(
        select(Unit).where(
            Unit.property_id == property_id,
            Unit.unit_number == data.unit_number,
        )
    )

    if existing_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Unit number already exists in this property.",
        )

    unit = Unit(
        property_id=property_id,
        unit_number=data.unit_number,
        unit_type=data.unit_type,
        monthly_rent=data.monthly_rent,
        security_deposit=data.security_deposit,
        status=data.status,
        description=data.description,
    )

    db.add(unit)
    await db.commit()
    await db.refresh(unit)

    return unit


async def get_units(
    db: AsyncSession,
    owner_id: UUID,
    property_id: UUID,
) -> list[Unit]:
    await verify_property_ownership(
        db,
        owner_id,
        property_id,
    )

    result = await db.execute(
        select(Unit)
        .where(Unit.property_id == property_id)
        .order_by(Unit.unit_number)
    )

    return list(result.scalars().all())


async def get_unit(
    db: AsyncSession,
    owner_id: UUID,
    property_id: UUID,
    unit_id: UUID,
) -> Unit:
    await verify_property_ownership(
        db,
        owner_id,
        property_id,
    )

    result = await db.execute(
        select(Unit).where(
            Unit.id == unit_id,
            Unit.property_id == property_id,
        )
    )

    unit = result.scalar_one_or_none()

    if not unit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Unit not found.",
        )

    return unit


async def update_unit(
    db: AsyncSession,
    owner_id: UUID,
    property_id: UUID,
    unit_id: UUID,
    data: UnitUpdate,
) -> Unit:
    unit = await get_unit(
        db,
        owner_id,
        property_id,
        unit_id,
    )

    update_data = data.model_dump(
        exclude_unset=True,
    )

    if "unit_number" in update_data:
        existing_result = await db.execute(
            select(Unit).where(
                Unit.property_id == property_id,
                Unit.unit_number == update_data["unit_number"],
                Unit.id != unit_id,
            )
        )

        if existing_result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Unit number already exists in this property.",
            )

    for field, value in update_data.items():
        setattr(unit, field, value)

    await db.commit()
    await db.refresh(unit)

    return unit


async def delete_unit(
    db: AsyncSession,
    owner_id: UUID,
    property_id: UUID,
    unit_id: UUID,
) -> None:
    unit = await get_unit(
        db,
        owner_id,
        property_id,
        unit_id,
    )

    await db.delete(unit)
    await db.commit()