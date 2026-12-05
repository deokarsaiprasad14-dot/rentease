from datetime import date
from uuid import UUID

from pydantic import BaseModel, Field


class TenantProfileCreate(BaseModel):
    date_of_birth: date | None = None

    aadhaar_number: str | None = Field(
        default=None,
        min_length=12,
        max_length=12,
    )

    pan_number: str | None = Field(
        default=None,
        min_length=10,
        max_length=10,
    )

    permanent_address: str | None = None

    emergency_contact_name: str | None = Field(
        default=None,
        max_length=150,
    )

    emergency_contact_phone: str | None = Field(
        default=None,
        min_length=10,
        max_length=20,
    )


class TenantProfileResponse(BaseModel):
    id: UUID
    user_id: UUID
    date_of_birth: date | None
    aadhaar_number: str | None
    pan_number: str | None
    permanent_address: str | None
    emergency_contact_name: str | None
    emergency_contact_phone: str | None
    kyc_status: str

    model_config = {
        "from_attributes": True
    }


class TenantProfileUpdate(BaseModel):
    date_of_birth: date | None = None
    aadhaar_number: str | None = Field(
        default=None,
        min_length=12,
        max_length=12,
    )
    pan_number: str | None = Field(
        default=None,
        min_length=10,
        max_length=10,
    )
    permanent_address: str | None = None
    emergency_contact_name: str | None = Field(
        default=None,
        max_length=150,
    )
    emergency_contact_phone: str | None = Field(
        default=None,
        min_length=10,
        max_length=20,
    )