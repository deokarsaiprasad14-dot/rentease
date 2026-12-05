from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.rental_agreement import (
    RentalAgreementCreate,
    RentalAgreementResponse,
)
from app.services.rental_agreement_service import (
    create_rental_agreement,
    get_owner_agreements,
    get_tenant_agreements,
)

router = APIRouter(
    prefix="/rental-agreements",
    tags=["Rental Agreements"],
)


@router.post(
    "",
    response_model=RentalAgreementResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_agreement(
    data: RentalAgreementCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await create_rental_agreement(
        db=db,
        owner=current_user,
        data=data,
    )


@router.get(
    "/owner",
    response_model=list[RentalAgreementResponse],
)
async def owner_agreements(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_owner_agreements(
        db=db,
        owner=current_user,
    )


@router.get(
    "/tenant",
    response_model=list[RentalAgreementResponse],
)
async def tenant_agreements(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_tenant_agreements(
        db=db,
        tenant=current_user,
    )