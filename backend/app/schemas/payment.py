from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.payment import PaymentMethod, PaymentStatus


class PaymentCreate(BaseModel):
    invoice_id: UUID
    payment_method: PaymentMethod = PaymentMethod.RAZORPAY


class PaymentResponse(BaseModel):
    id: UUID
    invoice_id: UUID
    tenant_id: UUID
    amount: float
    payment_method: PaymentMethod
    status: PaymentStatus
    gateway_order_id: str | None
    gateway_payment_id: str | None
    gateway_signature: str | None = None
    paid_at: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class MockPaymentSuccess(BaseModel):
    payment_id: UUID
    gateway_payment_id: str = Field(
        min_length=3,
        max_length=150,
    )


class RazorpayOrderCreate(BaseModel):
    invoice_id: UUID


class RazorpayOrderResponse(BaseModel):
    payment_id: UUID
    invoice_id: UUID
    amount: float
    amount_paise: int
    currency: str
    razorpay_key_id: str
    razorpay_order_id: str


class RazorpayPaymentVerify(BaseModel):
    payment_id: UUID
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str