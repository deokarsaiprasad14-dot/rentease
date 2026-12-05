from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.maintenance import (
    MaintenanceRequestCreate,
    MaintenanceRequestResponse,
    MaintenanceStatusUpdate,
)
from app.services.maintenance_service import (
    create_maintenance_request,
    get_owner_maintenance_requests,
    get_tenant_maintenance_requests,
    update_maintenance_status,
)

router = APIRouter(
    prefix="/maintenance",
    tags=["Maintenance"],
)


@router.post(
    "",
    response_model=MaintenanceRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_request(
    data: MaintenanceRequestCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await create_maintenance_request(
        db=db,
        tenant=current_user,
        data=data,
    )


@router.get(
    "/tenant",
    response_model=list[MaintenanceRequestResponse],
)
async def tenant_requests(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_tenant_maintenance_requests(
        db=db,
        tenant=current_user,
    )


@router.get(
    "/owner",
    response_model=list[MaintenanceRequestResponse],
)
async def owner_requests(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_owner_maintenance_requests(
        db=db,
        owner=current_user,
    )


@router.put(
    "/{request_id}/status",
    response_model=MaintenanceRequestResponse,
)
async def change_status(
    request_id: UUID,
    data: MaintenanceStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await update_maintenance_status(
        db=db,
        owner=current_user,
        request_id=request_id,
        new_status=data.status,
        resolution_note=data.resolution_note,
    )