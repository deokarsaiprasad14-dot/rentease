from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class UserSettingsResponse(BaseModel):
    id: UUID
    user_id: UUID

    whatsapp_enabled: bool
    sms_enabled: bool
    email_enabled: bool
    in_app_enabled: bool

    rent_reminders: bool
    payment_notifications: bool
    maintenance_notifications: bool
    agreement_notifications: bool

    rent_reminder_days: int
    default_due_day: int
    default_agreement_duration_months: int

    theme: str
    accent_color: str
    compact_mode: bool
    animations_enabled: bool

    language: str
    currency: str
    date_format: str
    timezone: str

    privacy_mode: bool
    show_sensitive_information: bool

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True,
    )


class UserSettingsUpdate(BaseModel):
    whatsapp_enabled: bool | None = None
    sms_enabled: bool | None = None
    email_enabled: bool | None = None
    in_app_enabled: bool | None = None

    rent_reminders: bool | None = None
    payment_notifications: bool | None = None
    maintenance_notifications: bool | None = None
    agreement_notifications: bool | None = None

    rent_reminder_days: int | None = Field(
        default=None,
        ge=0,
        le=30,
    )

    default_due_day: int | None = Field(
        default=None,
        ge=1,
        le=28,
    )

    default_agreement_duration_months: int | None = Field(
        default=None,
        ge=1,
        le=120,
    )

    theme: str | None = Field(
        default=None,
        pattern="^(light|dark|system)$",
    )

    accent_color: str | None = Field(
        default=None,
        pattern="^(emerald|teal|green)$",
    )

    compact_mode: bool | None = None
    animations_enabled: bool | None = None

    language: str | None = Field(
        default=None,
        max_length=20,
    )

    currency: str | None = Field(
        default=None,
        max_length=10,
    )

    date_format: str | None = Field(
        default=None,
        max_length=30,
    )

    timezone: str | None = Field(
        default=None,
        max_length=50,
    )

    privacy_mode: bool | None = None
    show_sensitive_information: bool | None = None