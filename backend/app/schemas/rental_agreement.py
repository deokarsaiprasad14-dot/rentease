from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.rental_agreement import AgreementStatus


class RentalAgreementCreate(BaseModel):
    unit_id: UUID
    tenant_id: UUID

    start_date: date
    end_date: date | None = None

    monthly_rent: float = Field(gt=0)
    security_deposit: float = Field(ge=0)

    terms: str | None = Field(
        default=None,
        max_length=5000,
    )


class RentalAgreementResponse(BaseModel):
    id: UUID
    unit_id: UUID
    tenant_id: UUID

    start_date: date
    end_date: date | None

    monthly_rent: float
    security_deposit: float

    terms: str | None
    status: AgreementStatus

    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class RentalAgreementStatusUpdate(BaseModel):
    status: AgreementStatus