from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.property import Property
from app.models.unit import Unit, UnitStatus
from app.schemas.property import PropertyCreate, PropertyUpdate


async def create_property(
    db: AsyncSession,
    owner_id: UUID,
    data: PropertyCreate,
):
    property_obj = Property(
        owner_id=owner_id,
        name=data.name,
        property_type=data.property_type,
        address=data.address,
        city=data.city,
        state=data.state,
        pincode=data.pincode,
        description=data.description,
        total_units=data.total_units,
    )

    db.add(property_obj)

    await db.commit()
    await db.refresh(property_obj)

    return property_obj


async def get_properties(
    db: AsyncSession,
    owner_id: UUID,
):
    result = await db.execute(
        select(Property)
        .where(Property.owner_id == owner_id)
        .order_by(Property.created_at.desc())
    )

    return list(result.scalars().all())


async def get_property(
    db: AsyncSession,
    owner_id: UUID,
    property_id: UUID,
):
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


async def update_property(
    db: AsyncSession,
    owner_id: UUID,
    property_id: UUID,
    data: PropertyUpdate,
):
    property_obj = await get_property(
        db=db,
        owner_id=owner_id,
        property_id=property_id,
    )

    update_data = data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(property_obj, field, value)

    await db.commit()
    await db.refresh(property_obj)

    return property_obj


async def delete_property(
    db: AsyncSession,
    owner_id: UUID,
    property_id: UUID,
):
    property_obj = await get_property(
        db=db,
        owner_id=owner_id,
        property_id=property_id,
    )

    await db.delete(property_obj)
    await db.commit()


async def get_available_properties(
    db: AsyncSession,
):
    """
    Return all properties that currently have at least one
    AVAILABLE unit.

    Used by tenants when searching for rental properties.
    """

    result = await db.execute(
        select(Property, Unit)
        .join(
            Unit,
            Unit.property_id == Property.id,
        )
        .where(
            Unit.status == UnitStatus.AVAILABLE
        )
        .order_by(
            Property.created_at.desc(),
            Unit.unit_number,
        )
    )

    rows = result.all()

    properties = {}

    for property_obj, unit in rows:

        if property_obj.id not in properties:
            properties[property_obj.id] = {
                "id": property_obj.id,
                "name": property_obj.name,
                "property_type": property_obj.property_type,
                "address": property_obj.address,
                "city": property_obj.city,
                "state": property_obj.state,
                "pincode": property_obj.pincode,
                "description": property_obj.description,
                "available_units": [],
            }

        properties[property_obj.id]["available_units"].append(
            {
                "id": unit.id,
                "unit_number": unit.unit_number,
                "unit_type": unit.unit_type,
                "monthly_rent": float(unit.monthly_rent),
                "security_deposit": float(unit.security_deposit),
                "description": unit.description,
                "status": unit.status.value,
            }
        )

    return list(properties.values())

async def get_available_property_details(
    db: AsyncSession,
    property_id: UUID,
):
    result = await db.execute(
        select(Property, Unit)
        .join(
            Unit,
            Unit.property_id == Property.id,
        )
        .where(
            Property.id == property_id,
            Unit.status == UnitStatus.AVAILABLE,
        )
        .order_by(Unit.unit_number)
    )

    rows = result.all()

    if not rows:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found or no units are currently available.",
        )

    property_obj = rows[0][0]

    return {
        "id": property_obj.id,
        "name": property_obj.name,
        "property_type": property_obj.property_type,
        "address": property_obj.address,
        "city": property_obj.city,
        "state": property_obj.state,
        "pincode": property_obj.pincode,
        "description": property_obj.description,
        "available_units": [
            {
                "id": unit.id,
                "unit_number": unit.unit_number,
                "unit_type": unit.unit_type,
                "monthly_rent": float(unit.monthly_rent),
                "security_deposit": float(unit.security_deposit),
                "description": unit.description,
                "status": unit.status.value,
            }
            for _, unit in rows
        ],
    }