"""Pydantic request/response schemas for Module 9 LMS content API."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from server.models.lms import ContentType, ReleaseType


class ContentUploadRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str | None = None
    file_url: str = Field(..., min_length=1)
    content_type: ContentType
    site_id: int = Field(..., gt=0)
    uploaded_by: int = Field(..., gt=0)
    is_watermarked: bool = False
    duration_seconds: int | None = Field(default=None, ge=1)
    expires_at: datetime | None = None

    @field_validator("content_type")
    @classmethod
    def allowed_multimedia_types(cls, value: ContentType) -> ContentType:
        if value not in (ContentType.VIDEO, ContentType.PDF, ContentType.AUDIO):
            raise ValueError("content_type must be VIDEO, PDF, or AUDIO")
        return value

    @field_validator("expires_at")
    @classmethod
    def expiration_must_be_future(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return value
        now = datetime.now(timezone.utc)
        expires = value if value.tzinfo else value.replace(tzinfo=timezone.utc)
        if expires <= now:
            raise ValueError("expires_at must be a future date/time (Requirement 9.10)")
        return expires

    @model_validator(mode="after")
    def duration_required_for_streaming_media(self) -> ContentUploadRequest:
        if self.content_type in (ContentType.VIDEO, ContentType.AUDIO):
            if self.duration_seconds is None:
                raise ValueError(
                    "duration_seconds is required for VIDEO and AUDIO assets"
                )
        return self


class ToggleReleaseRequest(BaseModel):
    is_unlocked: bool | None = Field(
        default=None,
        description="Explicit unlock state; omit to atomically toggle",
    )


class TrackProgressRequest(BaseModel):
    trainee_id: int = Field(..., gt=0)
    content_id: int = Field(..., gt=0)
    watch_duration_seconds: int = Field(..., ge=0)


class ContentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    content_id: int
    title: str
    description: str | None
    file_url: str
    content_type: ContentType
    version: int
    is_watermarked: bool
    expires_at: datetime | None
    site_id: int | None = None
    duration_seconds: int | None = None

    @classmethod
    def from_repository(cls, row: Any) -> ContentResponse:
        return cls(
            content_id=row.id,
            title=row.title,
            description=row.description,
            file_url=row.file_url,
            content_type=row.content_type,
            version=row.version,
            is_watermarked=row.is_watermarked,
            expires_at=row.expires_at,
            site_id=row.site_id,
            duration_seconds=row.duration_seconds,
        )


class ContentUploadResponse(ContentResponse):
    uploaded_by: int


class TimedReleaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    schedule_id: int
    content_id: int
    session_id: int
    release_type: ReleaseType
    is_unlocked: bool
    live_stream_notified: bool = True


class KnowledgeBaseResponse(BaseModel):
    site_id: int
    total: int
    items: list[ContentResponse]


class ContentViewResponse(ContentResponse):
    watermark_metadata: dict[str, str] | None = None


class TrackProgressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    trainee_id: int
    content_id: int
    watch_duration_seconds: int
    is_completed: bool
    required_duration_seconds: int | None = None


class ScenarioNode(BaseModel):
    node_id: str
    label: str
    content_excerpt: str | None = None
    choices: dict[str, str] = Field(default_factory=dict)


class ScenarioGraphResponse(BaseModel):
    content_id: int
    title: str
    root_node_id: str
    nodes: dict[str, ScenarioNode]
