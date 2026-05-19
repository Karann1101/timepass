"""Pydantic request/response schemas for RBAC permissions API."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class PermissionEntry(BaseModel):
    """Single feature permission state across non-SUPER_ADMIN roles."""

    model_config = ConfigDict(from_attributes=True)

    feature_key: str
    lms_admin: bool = False
    trainer: bool = False
    trainee: bool = False


class PermissionMapResponse(BaseModel):
    """Full permission map returned by GET and POST endpoints."""

    permissions: list[PermissionEntry]
    updated_at: datetime | None = None
    updated_by: int | None = None


class PermissionMapRequest(BaseModel):
    """Payload accepted by POST to persist updated permissions."""

    permissions: list[PermissionEntry] = Field(..., min_length=1)
