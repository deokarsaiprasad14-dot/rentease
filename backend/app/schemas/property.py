from uuid import UUID

from pydantic import BaseModel, Field


class PropertyCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    property_type: str = Field(min_length=2, max_length=50)
    address: str = Field(min_length=5)
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    pincode: str = Field(min_length=6, max_length=10)
    description: str | None = None
    total_units: int = Field(default=0, ge=0)


class PropertyResponse(BaseModel):
    id: UUID
    owner_id: UUID
    name: str
    property_type: str
    address: str
    city: str
    state: str
    pincode: str
    description: str | None
    total_units: int

    model_config = {
        "from_attributes": True
    }


class PropertyUpdate(BaseModel):
    name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )
    property_type: str | None = Field(
        default=None,
        min_length=2,
        max_length=50,
    )
    address: str | None = Field(
        default=None,
        min_length=5,
    )
    city: str | None = Field(
        default=None,
        min_length=2,
        max_length=100,
    )
    state: str | None = Field(
        default=None,
        min_length=2,
        max_length=100,
    )
    pincode: str | None = Field(
        default=None,
        min_length=6,
        max_length=10,
    )
    description: str | None = None
    total_units: int | None = Field(
        default=None,
        ge=0,
    )


class AvailableUnitResponse(BaseModel):
    id: UUID
    unit_number: str
    unit_type: str
    monthly_rent: float
    security_deposit: float
    description: str | None
    status: str


class AvailablePropertyResponse(BaseModel):
    id: UUID
    name: str
    property_type: str
    address: str
    city: str
    state: str
    pincode: str
    description: str | None
    available_units: list[AvailableUnitResponse]