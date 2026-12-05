import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class UserSettings(Base):
    __tablename__ = "user_settings"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "users.id",
            ondelete="CASCADE",
        ),
        unique=True,
        nullable=False,
        index=True,
    )

    # ---------------------------------------------------------
    # NOTIFICATION CHANNELS
    # ---------------------------------------------------------

    whatsapp_enabled: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    sms_enabled: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    email_enabled: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
    )

    in_app_enabled: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
    )

    # ---------------------------------------------------------
    # NOTIFICATION TYPES
    # ---------------------------------------------------------

    rent_reminders: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
    )

    payment_notifications: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
    )

    maintenance_notifications: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
    )

    agreement_notifications: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
    )

    # ---------------------------------------------------------
    # RENT / PAYMENT PREFERENCES
    # ---------------------------------------------------------

    rent_reminder_days: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=3,
    )

    default_due_day: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=10,
    )

    default_agreement_duration_months: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=12,
    )

    # ---------------------------------------------------------
    # APPEARANCE
    # ---------------------------------------------------------

    theme: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="light",
    )

    accent_color: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="emerald",
    )

    compact_mode: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    animations_enabled: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
    )

    # ---------------------------------------------------------
    # REGIONAL
    # ---------------------------------------------------------

    language: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="en-IN",
    )

    currency: Mapped[str] = mapped_column(
        String(10),
        nullable=False,
        default="INR",
    )

    date_format: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="DD MMM YYYY",
    )

    timezone: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="Asia/Kolkata",
    )

    # ---------------------------------------------------------
    # PRIVACY
    # ---------------------------------------------------------

    privacy_mode: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    show_sensitive_information: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    # ---------------------------------------------------------
    # TIMESTAMPS
    # ---------------------------------------------------------

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )