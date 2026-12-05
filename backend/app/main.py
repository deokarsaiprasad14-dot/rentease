from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.auth import router as auth_router
from app.api.v1.rent_invoices import router as rent_invoices_router
from app.api.v1.properties import router as properties_router
from app.api.v1.units import router as units_router
from app.api.v1.rental_requests import router as rental_requests_router
from app.api.v1.tenant_profile import router as tenant_profile_router
from app.api.v1.tenant import router as tenant_router
from app.api.v1.rental_agreements import router as rental_agreements_router
from app.api.v1.payments import router as payments_router
from app.api.v1.maintenance import router as maintenance_router
from app.api.v1.notifications import router as notifications_router
from app.api.v1.settings import router as settings_router
from app.core.config import settings


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="RentEase Rental Management Platform API",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in settings.cors_origins.split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(
    auth_router,
    prefix="/api/v1",
)

app.include_router(
    properties_router,
    prefix="/api/v1",
)

app.include_router(
    units_router,
    prefix="/api/v1",
)

app.include_router(
    tenant_profile_router,
    prefix="/api/v1",
)

app.include_router(
    tenant_router,
    prefix="/api/v1",
)

app.include_router(
    rental_requests_router,
    prefix="/api/v1",
)

app.include_router(
    rental_agreements_router,
    prefix="/api/v1",
)

app.include_router(
    rent_invoices_router,
    prefix="/api/v1",
)

app.include_router(
    payments_router,
    prefix="/api/v1",
)

app.include_router(
    maintenance_router,
    prefix="/api/v1",
)

app.include_router(
    notifications_router,
    prefix="/api/v1",
)

app.include_router(
    settings_router,
    prefix="/api/v1",
)


@app.get("/health")
async def health_check():
    return {
        "success": True,
        "message": "RentEase API is running",
        "version": settings.app_version,
    }