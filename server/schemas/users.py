"""Pydantic request/response schemas for User Management API."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from server.models.user import UserRole


class UserResponse(BaseModel):
    """Single user record returned in roster listings."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_id: str
    email: str
    full_name: str
    role: UserRole
    site_id: int | None = None
    is_active: bool = True


class UserListResponse(BaseModel):
    """Paginated user list response."""

    users: list[UserResponse]
    total: int
    page: int
    page_size: int


class CreateUserRequest(BaseModel):
    """Payload to create a single user."""

    full_name: str = Field(..., min_length=2, max_length=255)
    employee_id: str = Field(..., min_length=3, max_length=32)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    role: UserRole
    site_id: int | None = None
    is_active: bool = True

    @field_validator("employee_id")
    @classmethod
    def normalize_employee_id(cls, value: str) -> str:
        return value.strip().upper()


class UpdateUserRequest(BaseModel):
    """Payload to update an existing user."""

    full_name: str | None = Field(default=None, min_length=2, max_length=255)
    email: str | None = Field(default=None, min_length=5, max_length=255)
    role: UserRole | None = None
    site_id: int | None = None
    is_active: bool | None = None


class BulkUserEntry(BaseModel):
    """Single row in a bulk user upload."""

    full_name: str = Field(..., min_length=2, max_length=255)
    employee_id: str = Field(..., min_length=3, max_length=32)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    role: UserRole
    site_id: int | None = None

    @field_validator("employee_id")
    @classmethod
    def normalize_employee_id(cls, value: str) -> str:
        return value.strip().upper()


class BulkUploadRequest(BaseModel):
    """Payload for bulk user creation."""

    users: list[BulkUserEntry] = Field(..., min_length=1, max_length=500)


class BulkRowResult(BaseModel):
    """Per-row result in a bulk upload response."""

    row: int
    employee_id: str
    success: bool
    error: str | None = None
    user_id: int | None = None


class BulkUploadResponse(BaseModel):
    """Response from bulk user creation."""

    total_submitted: int
    total_created: int
    total_errors: int
    results: list[BulkRowResult]


class SiteResponse(BaseModel):
    """Simple site listing response."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
