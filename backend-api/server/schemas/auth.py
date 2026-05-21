"""Authentication request/response schemas."""

import re

from pydantic import BaseModel, Field, field_validator

from server.models.user import UserRole


class LoginRequest(BaseModel):
    employee_id: str = Field(..., min_length=1, max_length=32)
    password: str = Field(..., min_length=1, max_length=128)


PORTAL_ALLOWED_ROLES = frozenset({UserRole.SUPER_ADMIN, UserRole.LMS_ADMIN})


class RegisterRequest(BaseModel):
    employee_id: str = Field(..., min_length=3, max_length=32)
    full_name: str = Field(..., min_length=2, max_length=255)
    mobile_number: str = Field(..., min_length=8, max_length=20)
    role: UserRole
    password: str | None = Field(default=None, min_length=8, max_length=128)

    @field_validator("role")
    @classmethod
    def admin_roles_only(cls, value: UserRole) -> UserRole:
        if value not in PORTAL_ALLOWED_ROLES:
            raise ValueError(
                "This portal is restricted to Super Admin and LMS Admin accounts"
            )
        return value

    @field_validator("employee_id")
    @classmethod
    def normalize_employee_id(cls, value: str) -> str:
        normalized = value.strip().upper()
        if not re.match(r"^EMP-\d{4,}$", normalized):
            raise ValueError("Employee ID must match pattern EMP-#### (e.g. EMP-5001)")
        return normalized

    @field_validator("mobile_number")
    @classmethod
    def validate_mobile(cls, value: str) -> str:
        digits = re.sub(r"\D", "", value)
        if len(digits) < 8:
            raise ValueError("Mobile number must contain at least 8 digits")
        return value.strip()


class RegisterResponse(BaseModel):
    employee_id: str
    full_name: str
    role: UserRole
    message: str
    initial_password_hint: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    name: str
    role: UserRole
