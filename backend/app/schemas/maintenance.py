from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.maintenance import (
    MaintenancePriority,
    MaintenanceStatus,
)


class MaintenanceRequestCreate(BaseModel):
    unit_id: UUID
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=5, max_length=3000)
    priority: MaintenancePriority = MaintenancePriority.MEDIUM


class MaintenanceRequestResponse(BaseModel):
    id: UUID
    unit_id: UUID
    tenant_id: UUID
    title: str
    description: str
    priority: MaintenancePriority
    status: MaintenanceStatus
    resolution_note: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class MaintenanceStatusUpdate(BaseModel):
    status: MaintenanceStatus
    resolution_note: str | None = Field(
        default=None,
        max_length=3000,
    )