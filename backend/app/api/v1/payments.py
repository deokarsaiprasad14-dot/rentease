import hashlib
import hmac
import json
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.payment import (
    MockPaymentSuccess,
    PaymentCreate,
    PaymentResponse,
    RazorpayOrderCreate,
    RazorpayOrderResponse,
    RazorpayPaymentVerify,
)
from app.services.payment_service import (
    create_payment,
    create_razorpay_order,
    get_owner_payments,
    get_tenant_payments,
    handle_razorpay_webhook,
    mock_payment_success,
    verify_razorpay_payment,
)


router = APIRouter(
    prefix="/payments",
    tags=["Payments"],
)


@router.post(
    "",
    response_model=PaymentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_payment_endpoint(
    data: PaymentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await create_payment(
        db=db,
        tenant=current_user,
        data=data,
    )


@router.post(
    "/razorpay/order",
    response_model=RazorpayOrderResponse,
)
async def create_razorpay_order_endpoint(
    data: RazorpayOrderCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await create_razorpay_order(
        db=db,
        tenant=current_user,
        invoice_id=data.invoice_id,
    )


@router.post(
    "/razorpay/verify",
    response_model=PaymentResponse,
)
async def verify_razorpay_payment_endpoint(
    data: RazorpayPaymentVerify,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await verify_razorpay_payment(
        db=db,
        tenant=current_user,
        payment_id=data.payment_id,
        razorpay_order_id=data.razorpay_order_id,
        razorpay_payment_id=data.razorpay_payment_id,
        razorpay_signature=data.razorpay_signature,
    )


@router.post(
    "/razorpay/webhook",
)
async def razorpay_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    if not settings.razorpay_webhook_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Razorpay webhook secret is not configured.",
        )

    raw_body = await request.body()

    received_signature = request.headers.get(
        "X-Razorpay-Signature"
    )

    if not received_signature:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing Razorpay webhook signature.",
        )

    expected_signature = hmac.new(
        settings.razorpay_webhook_secret.encode("utf-8"),
        raw_body,
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(
        expected_signature,
        received_signature,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Razorpay webhook signature.",
        )

    try:
        payload = json.loads(raw_body.decode("utf-8"))
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid webhook JSON.",
        )

    return await handle_razorpay_webhook(
        db=db,
        payload=payload,
    )


@router.post(
    "/mock-success",
    response_model=PaymentResponse,
)
async def mock_success_endpoint(
    data: MockPaymentSuccess,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await mock_payment_success(
        db=db,
        tenant=current_user,
        payment_id=data.payment_id,
        gateway_payment_id=data.gateway_payment_id,
    )


@router.get(
    "/tenant",
    response_model=list[PaymentResponse],
)
async def tenant_payments(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_tenant_payments(
        db=db,
        tenant=current_user,
    )


@router.get(
    "/owner",
    response_model=list[PaymentResponse],
)
async def owner_payments(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_owner_payments(
        db=db,
        owner=current_user,
    )