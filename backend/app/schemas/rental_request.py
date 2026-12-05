from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.rental_request import RentalRequestStatus


class RentalRequestCreate(BaseModel):
    unit_id: UUID
    message: str | None = Field(default=None, max_length=1000)


class RentalRequestResponse(BaseModel):
    id: UUID
    tenant_id: UUID
    unit_id: UUID
    message: str | None
    status: RentalRequestStatus
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class RentalRequestStatusUpdate(BaseModel):
    status: RentalRequestStatus