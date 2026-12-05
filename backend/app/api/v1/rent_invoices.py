from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.rent_invoice import (
    RentInvoiceCreate,
    RentInvoicePaymentUpdate,
    RentInvoiceResponse,
)
from app.services.rent_invoice_service import (
    create_rent_invoice,
    get_owner_invoices,
    get_tenant_invoices,
    mark_invoice_paid,
)

router = APIRouter(
    prefix="/rent-invoices",
    tags=["Rent Invoices"],
)


@router.post(
    "",
    response_model=RentInvoiceResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_invoice(
    data: RentInvoiceCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await create_rent_invoice(
        db=db,
        owner=current_user,
        data=data,
    )


@router.get(
    "/owner",
    response_model=list[RentInvoiceResponse],
)
async def owner_invoices(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_owner_invoices(
        db=db,
        owner=current_user,
    )


@router.get(
    "/tenant",
    response_model=list[RentInvoiceResponse],
)
async def tenant_invoices(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_tenant_invoices(
        db=db,
        tenant=current_user,
    )


@router.put(
    "/{invoice_id}/paid",
    response_model=RentInvoiceResponse,
)
async def mark_paid(
    invoice_id: UUID,
    data: RentInvoicePaymentUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await mark_invoice_paid(
        db=db,
        owner=current_user,
        invoice_id=invoice_id,
        paid_date=data.paid_date,
    )