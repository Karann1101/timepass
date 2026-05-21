"""
Phase 2 — Content Library ORM (content_items and related tables).
"""

from __future__ import annotations

import enum
from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from server.db.base import Base


def _enum_values(enum_cls: type[enum.Enum]) -> list[str]:
    return [member.value for member in enum_cls]


class FileType(str, enum.Enum):
    PDF = "pdf"
    PPT = "ppt"
    VIDEO = "video"
    AUDIO = "audio"


class ContentLanguage(str, enum.Enum):
    EN = "en"
    HI = "hi"
    MR = "mr"
    TA = "ta"
    TE = "te"
    KN = "kn"
    BN = "bn"
    OR = "or"


class ContentTag(str, enum.Enum):
    FIELD_WORK = "field_work"
    THEORY = "theory"
    SAFETY = "safety"


class ReleaseType(str, enum.Enum):
    PRE_STUDY = "pre_study"
    TIMED = "timed"
    IMMEDIATE = "immediate"


class AccessAction(str, enum.Enum):
    VIEWED = "viewed"
    DOWNLOADED = "downloaded"
    COMPLETED = "completed"


class ContentItem(Base):
    __tablename__ = "content_items"
    __table_args__ = (
        Index("ix_content_items_company_id", "company_id"),
        Index("ix_content_items_topic_id", "topic_id"),
        Index("ix_content_items_is_deleted", "is_deleted"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    file_type: Mapped[FileType] = mapped_column(
        Enum(FileType, values_callable=_enum_values, native_enum=False, length=16),
        nullable=False,
    )
    file_url: Mapped[str] = mapped_column(Text, nullable=False)
    file_size_mb: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    thumbnail_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    language: Mapped[ContentLanguage] = mapped_column(
        Enum(ContentLanguage, values_callable=_enum_values, native_enum=False, length=8),
        nullable=False,
    )
    content_tag: Mapped[ContentTag] = mapped_column(
        Enum(ContentTag, values_callable=_enum_values, native_enum=False, length=32),
        nullable=False,
    )
    topic_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("topics.id", ondelete="RESTRICT"),
        nullable=False,
    )
    company_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("companies.id", ondelete="RESTRICT"),
        nullable=False,
    )
    uploaded_by: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    is_watermarked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_locked: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    version: Mapped[str] = mapped_column(String(50), default="1", nullable=False)
    copyright_validity: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    release_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    versions: Mapped[list["ContentVersion"]] = relationship(
        back_populates="content_item",
        cascade="all, delete-orphan",
    )
    releases: Mapped[list["ContentRelease"]] = relationship(
        back_populates="content_item",
        cascade="all, delete-orphan",
    )
    access_logs: Mapped[list["ContentAccessLog"]] = relationship(
        back_populates="content_item",
        cascade="all, delete-orphan",
    )
    expiry_records: Mapped[list["ContentExpiry"]] = relationship(
        back_populates="content_item",
        cascade="all, delete-orphan",
    )


class ContentVersion(Base):
    __tablename__ = "content_versions"
    __table_args__ = (
        Index("ix_content_versions_content_item_id", "content_item_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    content_item_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("content_items.id", ondelete="CASCADE"),
        nullable=False,
    )
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    file_url: Mapped[str] = mapped_column(Text, nullable=False)
    change_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    uploaded_by: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    content_item: Mapped[ContentItem] = relationship(back_populates="versions")


class ContentRelease(Base):
    __tablename__ = "content_releases"
    __table_args__ = (
        Index("ix_content_releases_content_item_id", "content_item_id"),
        Index("ix_content_releases_is_released", "is_released"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    content_item_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("content_items.id", ondelete="CASCADE"),
        nullable=False,
    )
    training_session_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("training_sessions.id", ondelete="SET NULL"),
        nullable=True,
    )  # FK to training_sessions — built in Phase 1 calendar module
    release_type: Mapped[ReleaseType] = mapped_column(
        Enum(ReleaseType, values_callable=_enum_values, native_enum=False, length=32),
        nullable=False,
    )
    release_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    is_released: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    released_by: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    content_item: Mapped[ContentItem] = relationship(back_populates="releases")


class ContentAccessLog(Base):
    __tablename__ = "content_access_log"
    __table_args__ = (
        Index("ix_content_access_log_content_item_id", "content_item_id"),
        Index("ix_content_access_log_user_id", "user_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    content_item_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("content_items.id", ondelete="CASCADE"),
        nullable=False,
    )
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    action: Mapped[AccessAction] = mapped_column(
        Enum(AccessAction, values_callable=_enum_values, native_enum=False, length=32),
        nullable=False,
    )
    progress_percent: Mapped[float | None] = mapped_column(Float, nullable=True)
    accessed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    geo_lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    geo_lng: Mapped[float | None] = mapped_column(Float, nullable=True)

    content_item: Mapped[ContentItem] = relationship(back_populates="access_logs")


class ContentExpiry(Base):
    __tablename__ = "content_expiry"
    __table_args__ = (
        Index("ix_content_expiry_content_item_id", "content_item_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    content_item_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("content_items.id", ondelete="CASCADE"),
        nullable=False,
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_by: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )

    content_item: Mapped[ContentItem] = relationship(back_populates="expiry_records")
