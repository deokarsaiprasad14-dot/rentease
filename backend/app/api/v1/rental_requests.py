from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.rental_request import (
    RentalRequestCreate,
    RentalRequestResponse,
    RentalRequestStatusUpdate,
)
from app.services.rental_request_service import (
    create_rental_request,
    get_my_rental_requests,
    get_owner_rental_requests,
    update_rental_request_status,
)

router = APIRouter(
    prefix="/rental-requests",
    tags=["Rental Requests"],
)


@router.post(
    "",
    response_model=RentalRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_request(
    data: RentalRequestCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await create_rental_request(
        db=db,
        tenant=current_user,
        unit_id=data.unit_id,
        message=data.message,
    )


@router.get(
    "/my",
    response_model=list[RentalRequestResponse],
)
async def my_requests(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_my_rental_requests(
        db=db,
        tenant=current_user,
    )


@router.get(
    "/owner",
    response_model=list[RentalRequestResponse],
)
async def owner_requests(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_owner_rental_requests(
        db=db,
        owner=current_user,
    )


@router.put(
    "/{request_id}/status",
    response_model=RentalRequestResponse,
)
async def change_request_status(
    request_id: UUID,
    data: RentalRequestStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await update_rental_request_status(
        db=db,
        owner=current_user,
        request_id=request_id,
        new_status=data.status,
    )