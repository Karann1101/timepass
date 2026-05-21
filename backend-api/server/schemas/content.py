"""Pydantic request/response models for Phase 2 Content Library API."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from server.models.content import (
    AccessAction,
    ContentItem,
    ContentLanguage,
    ContentTag,
    FileType,
    ReleaseType,
)


class ContentItemBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str | None = None
    file_type: FileType
    language: ContentLanguage
    content_tag: ContentTag
    topic_id: int = Field(..., gt=0)
    company_id: int = Field(..., gt=0)


class ContentItemResponse(BaseModel):
    id: int
    title: str
    description: str | None
    file_type: FileType
    file_url: str | None = None
    file_size_mb: float
    thumbnail_url: str | None
    language: ContentLanguage
    content_tag: ContentTag
    topic_id: int
    company_id: int
    uploaded_by: int
    status: str
    is_watermarked: bool
    is_locked: bool
    version: str
    copyright_validity: datetime | None = None
    release_date: datetime | None = None
    is_deleted: bool
    created_at: datetime
    updated_at: datetime
    signed_url: str | None = None
    watermark: bool | None = None
    watermark_text: str | None = None

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_item(
        cls,
        item: ContentItem,
        *,
        status: str,
        file_url: str | None = None,
        signed_url: str | None = None,
        watermark: bool | None = None,
        watermark_text: str | None = None,
        is_locked: bool | None = None,
    ) -> ContentItemResponse:
        return cls(
            id=item.id,
            title=item.title,
            description=item.description,
            file_type=item.file_type,
            file_url=file_url,
            file_size_mb=float(item.file_size_mb),
            thumbnail_url=item.thumbnail_url,
            language=item.language,
            content_tag=item.content_tag,
            topic_id=item.topic_id,
            company_id=item.company_id,
            uploaded_by=item.uploaded_by,
            status=status,
            is_watermarked=item.is_watermarked,
            is_locked=item.is_locked if is_locked is None else is_locked,
            version=item.version,
            copyright_validity=item.copyright_validity,
            release_date=item.release_date,
            is_deleted=item.is_deleted,
            created_at=item.created_at,
            updated_at=item.updated_at,
            signed_url=signed_url,
            watermark=watermark,
            watermark_text=watermark_text,
        )


class ContentListResponse(BaseModel):
    items: list[ContentItemResponse]
    total: int
    page: int
    page_size: int


class ContentReleaseRequest(BaseModel):
    release_type: ReleaseType
    release_at: datetime | None = None
    training_session_id: int | None = None  # FK to training_sessions — Phase 1


class ContentReleaseResponse(BaseModel):
    id: int
    content_item_id: int
    release_type: ReleaseType
    release_at: datetime | None
    is_released: bool
    training_session_id: int | None


class ContentAccessLogRequest(BaseModel):
    action: AccessAction
    progress_percent: float | None = Field(default=None, ge=0, le=100)
    geo_lat: float | None = None
    geo_lng: float | None = None


class ContentAccessLogResponse(BaseModel):
    id: int
    content_item_id: int
    user_id: int
    action: AccessAction
    progress_percent: float | None
    accessed_at: datetime


class ContentVersionResponse(BaseModel):
    id: int
    content_item_id: int
    version_number: int
    file_url: str
    change_notes: str | None
    uploaded_by: int
    created_at: datetime

    model_config = {"from_attributes": True}


class ContentVersionListResponse(BaseModel):
    versions: list[ContentVersionResponse]


class ContentExpiryRequest(BaseModel):
    expires_at: datetime


class ContentExpiryResponse(BaseModel):
    id: int
    content_item_id: int
    expires_at: datetime
    created_by: int


class TopicResponse(BaseModel):
    id: int
    name: str
    company_id: int

    model_config = {"from_attributes": True}


class AccessLogEntryResponse(BaseModel):
    id: int
    user_id: int
    action: AccessAction
    progress_percent: float | None
    accessed_at: datetime

    model_config = {"from_attributes": True}


class ContentDetailResponse(ContentItemResponse):
    access_logs: list[AccessLogEntryResponse] = []
    expires_at: datetime | None = None
