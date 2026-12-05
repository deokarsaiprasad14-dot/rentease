from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.property import Property
from app.models.rent_invoice import RentInvoice
from app.models.rental_agreement import AgreementStatus, RentalAgreement
from app.models.tenant_profile import TenantProfile
from app.models.unit import Unit, UnitStatus
from app.models.user import User, UserRole


router = APIRouter(
    prefix="/tenant",
    tags=["Tenant"],
)


@router.get("/my-rental")
async def get_my_current_rental(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get the currently active rental agreement and related
    property/unit information for the logged-in tenant.
    """

    if current_user.role != UserRole.TENANT:
        raise HTTPException(
            status_code=403,
            detail="Only tenants can access this endpoint",
        )

    result = await db.execute(
        select(RentalAgreement, Unit, Property)
        .join(Unit, RentalAgreement.unit_id == Unit.id)
        .join(Property, Unit.property_id == Property.id)
        .where(
            RentalAgreement.tenant_id == current_user.id,
            RentalAgreement.status == AgreementStatus.ACTIVE,
        )
        .order_by(RentalAgreement.start_date.desc())
    )

    row = result.first()

    if not row:
        return {
            "has_active_rental": False,
            "rental": None,
        }

    agreement, unit, property_obj = row

    return {
        "has_active_rental": True,
        "rental": {
            "agreement_id": agreement.id,
            "property_id": property_obj.id,
            "property_name": property_obj.name,
            "property_type": property_obj.property_type,
            "address": property_obj.address,
            "city": property_obj.city,
            "state": property_obj.state,
            "pincode": property_obj.pincode,
            "unit_id": unit.id,
            "unit_number": unit.unit_number,
            "unit_type": unit.unit_type,
            "monthly_rent": float(agreement.monthly_rent),
            "security_deposit": float(agreement.security_deposit),
            "start_date": agreement.start_date,
            "end_date": agreement.end_date,
            "status": agreement.status.value,
        },
    }


@router.get("/owner-tenants")
async def get_owner_tenants(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all active tenants renting units owned by the
    currently logged-in owner.

    Includes:
    - Basic tenant information
    - Personal information
    - Masked KYC information
    - Property information
    - Unit information
    - Rental agreement information
    """

    # ---------------------------------------------------------
    # Owner authorization
    # ---------------------------------------------------------

    if current_user.role != UserRole.OWNER:
        raise HTTPException(
            status_code=403,
            detail="Only owners can access this endpoint",
        )

    # ---------------------------------------------------------
    # Get tenant + profile + agreement + unit + property
    # ---------------------------------------------------------

    result = await db.execute(
        select(
            RentalAgreement,
            User,
            TenantProfile,
            Unit,
            Property,
        )
        .join(
            User,
            RentalAgreement.tenant_id == User.id,
        )
        .outerjoin(
            TenantProfile,
            TenantProfile.user_id == User.id,
        )
        .join(
            Unit,
            RentalAgreement.unit_id == Unit.id,
        )
        .join(
            Property,
            Unit.property_id == Property.id,
        )
        .where(
            Property.owner_id == current_user.id,
            RentalAgreement.status == AgreementStatus.ACTIVE,
            User.role == UserRole.TENANT,
        )
        .order_by(
            RentalAgreement.start_date.desc()
        )
    )

    rows = result.all()

    tenants = []

    for (
        agreement,
        tenant,
        tenant_profile,
        unit,
        property_obj,
    ) in rows:

        # -----------------------------------------------------
        # Mask Aadhaar
        # -----------------------------------------------------

        masked_aadhaar = None

        if (
            tenant_profile
            and tenant_profile.aadhaar_number
        ):
            aadhaar = tenant_profile.aadhaar_number

            if len(aadhaar) >= 4:
                masked_aadhaar = (
                    "XXXX XXXX "
                    + aadhaar[-4:]
                )

        # -----------------------------------------------------
        # Mask PAN
        # -----------------------------------------------------

        masked_pan = None

        if (
            tenant_profile
            and tenant_profile.pan_number
        ):
            pan = tenant_profile.pan_number

            if len(pan) >= 6:
                masked_pan = (
                    pan[:5]
                    + "****"
                    + pan[-1:]
                )

        # -----------------------------------------------------
        # Tenant response
        # -----------------------------------------------------

        tenants.append(
            {
                # =============================================
                # BASIC TENANT INFORMATION
                # =============================================

                "tenant_id": tenant.id,
                "tenant_name": tenant.full_name,
                "email": tenant.email,
                "phone": tenant.phone,
                "tenant_is_active": tenant.is_active,

                # =============================================
                # PERSONAL INFORMATION
                # =============================================

                "date_of_birth": (
                    tenant_profile.date_of_birth
                    if tenant_profile
                    else None
                ),

                "permanent_address": (
                    tenant_profile.permanent_address
                    if tenant_profile
                    else None
                ),

                "emergency_contact_name": (
                    tenant_profile.emergency_contact_name
                    if tenant_profile
                    else None
                ),

                "emergency_contact_phone": (
                    tenant_profile.emergency_contact_phone
                    if tenant_profile
                    else None
                ),

                # =============================================
                # KYC INFORMATION
                # =============================================

                "aadhaar_number": masked_aadhaar,

                "pan_number": masked_pan,

                "kyc_status": (
                    tenant_profile.kyc_status
                    if tenant_profile
                    else "NOT_SUBMITTED"
                ),

                # =============================================
                # PROPERTY INFORMATION
                # =============================================

                "property_id": property_obj.id,
                "property_name": property_obj.name,

                # =============================================
                # UNIT INFORMATION
                # =============================================

                "unit_id": unit.id,
                "unit_number": unit.unit_number,
                "unit_type": unit.unit_type,

                # =============================================
                # RENTAL INFORMATION
                # =============================================

                "monthly_rent": float(
                    agreement.monthly_rent
                ),

                "security_deposit": float(
                    agreement.security_deposit
                ),

                "start_date": agreement.start_date,
                "end_date": agreement.end_date,

                "agreement_id": agreement.id,

                "agreement_status": (
                    agreement.status.value
                ),
            }
        )

    return tenants


@router.get("/owner-summary")
async def get_owner_summary(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get basic dashboard statistics for the logged-in owner.
    """

    if current_user.role != UserRole.OWNER:
        raise HTTPException(
            status_code=403,
            detail="Only owners can access this endpoint",
        )

    properties_result = await db.execute(
        select(func.count(Property.id)).where(
            Property.owner_id == current_user.id
        )
    )

    total_properties = properties_result.scalar_one()

    units_result = await db.execute(
        select(func.count(Unit.id))
        .join(Property, Unit.property_id == Property.id)
        .where(
            Property.owner_id == current_user.id
        )
    )

    total_units = units_result.scalar_one()

    available_result = await db.execute(
        select(func.count(Unit.id))
        .join(Property, Unit.property_id == Property.id)
        .where(
            Property.owner_id == current_user.id,
            Unit.status == UnitStatus.AVAILABLE,
        )
    )

    available_units = available_result.scalar_one()

    occupied_result = await db.execute(
        select(func.count(Unit.id))
        .join(Property, Unit.property_id == Property.id)
        .where(
            Property.owner_id == current_user.id,
            Unit.status == UnitStatus.OCCUPIED,
        )
    )

    occupied_units = occupied_result.scalar_one()

    maintenance_result = await db.execute(
        select(func.count(Unit.id))
        .join(Property, Unit.property_id == Property.id)
        .where(
            Property.owner_id == current_user.id,
            Unit.status == UnitStatus.MAINTENANCE,
        )
    )

    maintenance_units = maintenance_result.scalar_one()

    tenants_result = await db.execute(
        select(func.count(RentalAgreement.id))
        .join(
            Unit,
            RentalAgreement.unit_id == Unit.id,
        )
        .join(
            Property,
            Unit.property_id == Property.id,
        )
        .where(
            Property.owner_id == current_user.id,
            RentalAgreement.status == AgreementStatus.ACTIVE,
        )
    )

    total_tenants = tenants_result.scalar_one()

    rent_result = await db.execute(
        select(
            func.coalesce(
                func.sum(
                    RentalAgreement.monthly_rent
                ),
                0,
            )
        )
        .join(
            Unit,
            RentalAgreement.unit_id == Unit.id,
        )
        .join(
            Property,
            Unit.property_id == Property.id,
        )
        .where(
            Property.owner_id == current_user.id,
            RentalAgreement.status == AgreementStatus.ACTIVE,
        )
    )

    monthly_rent = rent_result.scalar_one()

    return {
        "total_properties": total_properties,
        "total_units": total_units,
        "occupied_units": occupied_units,
        "available_units": available_units,
        "maintenance_units": maintenance_units,
        "total_tenants": total_tenants,
        "monthly_rent": float(monthly_rent),
    }


@router.get("/dashboard")
async def get_tenant_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get the main dashboard data for the logged-in tenant.
    """

    if current_user.role != UserRole.TENANT:
        raise HTTPException(
            status_code=403,
            detail="Only tenants can access this endpoint",
        )

    # ---------------------------------------------------------
    # Active rental
    # ---------------------------------------------------------

    rental_result = await db.execute(
        select(RentalAgreement, Unit, Property)
        .join(
            Unit,
            RentalAgreement.unit_id == Unit.id,
        )
        .join(
            Property,
            Unit.property_id == Property.id,
        )
        .where(
            RentalAgreement.tenant_id == current_user.id,
            RentalAgreement.status == AgreementStatus.ACTIVE,
        )
        .order_by(
            RentalAgreement.start_date.desc()
        )
    )

    rental_row = rental_result.first()

    if not rental_row:
        return {
            "has_active_rental": False,
            "rental": None,
            "latest_invoice": None,
        }

    agreement, unit, property_obj = rental_row

    # ---------------------------------------------------------
    # Latest invoice for this agreement
    # ---------------------------------------------------------

    invoice_result = await db.execute(
        select(RentInvoice)
        .where(
            RentInvoice.agreement_id == agreement.id,
            RentInvoice.tenant_id == current_user.id,
        )
        .order_by(
            RentInvoice.billing_month.desc(),
            RentInvoice.created_at.desc(),
        )
    )

    invoice = invoice_result.scalars().first()

    latest_invoice = None

    if invoice:
        latest_invoice = {
            "id": invoice.id,
            "invoice_number": invoice.invoice_number,
            "billing_month": invoice.billing_month,
            "amount": float(invoice.amount),
            "due_date": invoice.due_date,
            "paid_date": invoice.paid_date,
            "status": invoice.status.value,
        }

    # ---------------------------------------------------------
    # Dashboard response
    # ---------------------------------------------------------

    return {
        "has_active_rental": True,
        "rental": {
            "agreement_id": agreement.id,
            "property_id": property_obj.id,
            "property_name": property_obj.name,
            "property_type": property_obj.property_type,
            "address": property_obj.address,
            "city": property_obj.city,
            "state": property_obj.state,
            "pincode": property_obj.pincode,
            "unit_id": unit.id,
            "unit_number": unit.unit_number,
            "unit_type": unit.unit_type,
            "monthly_rent": float(
                agreement.monthly_rent
            ),
            "start_date": agreement.start_date,
            "end_date": agreement.end_date,
            "status": agreement.status.value,
        },
        "latest_invoice": latest_invoice,
    }