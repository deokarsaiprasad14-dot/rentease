from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User, UserRole
from app.schemas.property import (
    AvailablePropertyResponse,
    PropertyCreate,
    PropertyResponse,
    PropertyUpdate,
)
from app.services.property_service import (
    create_property,
    delete_property,
    get_available_properties,
    get_available_property_details,
    get_properties,
    get_property,
    update_property,
)


router = APIRouter(
    prefix="/properties",
    tags=["Properties"],
)


# ============================================================
# OWNER - CREATE PROPERTY
# ============================================================

@router.post(
    "",
    response_model=PropertyResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_property_endpoint(
    data: PropertyCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can create properties.",
        )

    return await create_property(
        db=db,
        owner_id=current_user.id,
        data=data,
    )


# ============================================================
# TENANT - LIST AVAILABLE PROPERTIES
# ============================================================

@router.get(
    "/available",
    response_model=list[AvailablePropertyResponse],
)
async def list_available_properties(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can search available properties.",
        )

    return await get_available_properties(
        db=db,
    )


# ============================================================
# TENANT - VIEW AVAILABLE PROPERTY DETAILS
# ============================================================

@router.get(
    "/available/{property_id}",
    response_model=AvailablePropertyResponse,
)
async def read_available_property(
    property_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != UserRole.TENANT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only tenants can view available property details.",
        )

    return await get_available_property_details(
        db=db,
        property_id=property_id,
    )


# ============================================================
# OWNER - LIST OWN PROPERTIES
# ============================================================

@router.get(
    "",
    response_model=list[PropertyResponse],
)
async def list_properties(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can access their property list.",
        )

    return await get_properties(
        db=db,
        owner_id=current_user.id,
    )


# ============================================================
# OWNER - GET SINGLE PROPERTY
# ============================================================

@router.get(
    "/{property_id}",
    response_model=PropertyResponse,
)
async def read_property(
    property_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can access this property.",
        )

    return await get_property(
        db=db,
        owner_id=current_user.id,
        property_id=property_id,
    )


# ============================================================
# OWNER - UPDATE PROPERTY
# ============================================================

@router.put(
    "/{property_id}",
    response_model=PropertyResponse,
)
async def edit_property(
    property_id: UUID,
    data: PropertyUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can update properties.",
        )

    return await update_property(
        db=db,
        owner_id=current_user.id,
        property_id=property_id,
        data=data,
    )


# ============================================================
# OWNER - DELETE PROPERTY
# ============================================================

@router.delete(
    "/{property_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def remove_property(
    property_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can delete properties.",
        )

    await delete_property(
        db=db,
        owner_id=current_user.id,
        property_id=property_id,
    )

    return None