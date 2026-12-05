from uuid import UUID

from pydantic import BaseModel, Field

from app.models.unit import UnitStatus


class UnitCreate(BaseModel):
    unit_number: str = Field(min_length=1, max_length=50)
    unit_type: str = Field(min_length=2, max_length=50)
    monthly_rent: float = Field(gt=0)
    security_deposit: float = Field(ge=0)
    status: UnitStatus = UnitStatus.AVAILABLE
    description: str | None = None


class UnitResponse(BaseModel):
    id: UUID
    property_id: UUID
    unit_number: str
    unit_type: str
    monthly_rent: float
    security_deposit: float
    status: UnitStatus
    description: str | None

    model_config = {
        "from_attributes": True
    }


class UnitUpdate(BaseModel):
    unit_number: str | None = Field(
        default=None,
        min_length=1,
        max_length=50,
    )
    unit_type: str | None = Field(
        default=None,
        min_length=2,
        max_length=50,
    )
    monthly_rent: float | None = Field(
        default=None,
        gt=0,
    )
    security_deposit: float | None = Field(
        default=None,
        ge=0,
    )
    status: UnitStatus | None = None
    description: str | None = None