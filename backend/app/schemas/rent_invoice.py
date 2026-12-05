from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.rent_invoice import RentInvoiceStatus


class RentInvoiceCreate(BaseModel):
    agreement_id: UUID
    billing_month: date
    amount: float = Field(gt=0)
    due_date: date


class RentInvoiceResponse(BaseModel):
    id: UUID
    agreement_id: UUID
    tenant_id: UUID
    invoice_number: str
    billing_month: date
    amount: float
    due_date: date
    paid_date: date | None
    status: RentInvoiceStatus
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class RentInvoicePaymentUpdate(BaseModel):
    paid_date: date | None = None