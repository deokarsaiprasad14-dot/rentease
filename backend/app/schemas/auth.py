from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, model_validator

from app.models.user import UserRole


class RegisterRequest(BaseModel):
    full_name: str = Field(
        min_length=2,
        max_length=150,
    )

    email: EmailStr

    phone: str = Field(
        min_length=10,
        max_length=20,
    )

    password: str = Field(
        min_length=8,
        max_length=72,
    )

    role: UserRole = UserRole.TENANT


class UserResponse(BaseModel):
    id: UUID
    full_name: str
    email: EmailStr
    phone: str
    role: UserRole
    is_active: bool
    is_verified: bool

    model_config = {
        "from_attributes": True
    }


class RegisterResponse(BaseModel):
    success: bool
    message: str
    user: UserResponse


class LoginRequest(BaseModel):
    email: EmailStr

    password: str = Field(
        min_length=8,
        max_length=72,
    )


class LoginResponse(BaseModel):
    success: bool
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserResponse


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(
        min_length=8,
        max_length=72,
    )

    new_password: str = Field(
        min_length=8,
        max_length=72,
    )

    confirm_password: str = Field(
        min_length=8,
        max_length=72,
    )

    @model_validator(mode="after")
    def validate_passwords(self):
        if self.new_password != self.confirm_password:
            raise ValueError(
                "New password and confirmation password do not match."
            )

        if self.current_password == self.new_password:
            raise ValueError(
                "New password must be different from the current password."
            )

        return self


class ChangePasswordResponse(BaseModel):
    success: bool
    message: str

class VerifyEmailRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=6, max_length=6)


class ResendOtpRequest(BaseModel):
    email: EmailStr