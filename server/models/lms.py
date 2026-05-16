"""
Module 9 — Content & Learning Management (SQLAlchemy ORM).
"""

from __future__ import annotations

import enum
from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from server.db.base import Base


def _enum_values(enum_cls: type[enum.Enum]) -> list[str]:
    return [member.value for member in enum_cls]


class ContentType(str, enum.Enum):
    VIDEO = "VIDEO"
    PDF = "PDF"
    AUDIO = "AUDIO"


class ReleaseType(str, enum.Enum):
    PRE_STUDY = "PRE_STUDY"
    TIMED_LIVE = "TIMED_LIVE"


class ContentRepository(Base):
    __tablename__ = "content_repositories"
    __table_args__ = (
        Index("ix_content_repositories_site_id", "site_id"),
        Index("ix_content_repositories_uploaded_by", "uploaded_by"),
        Index("ix_content_repositories_expires_at", "expires_at"),
        Index("ix_content_repositories_content_type", "content_type"),
        UniqueConstraint(
            "site_id",
            "title",
            "version",
            name="uq_content_repository_site_title_version",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    file_url: Mapped[str] = mapped_column(Text, nullable=False)
    content_type: Mapped[ContentType] = mapped_column(
        Enum(ContentType, values_callable=_enum_values, native_enum=False, length=16),
        nullable=False,
    )
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_watermarked: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    site_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("sites.id", ondelete="RESTRICT"),
        nullable=False,
    )
    uploaded_by: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )

    uploader: Mapped["User"] = relationship("User", foreign_keys=[uploaded_by])
    release_schedules: Mapped[list["ContentReleaseSchedule"]] = relationship(
        back_populates="content",
        cascade="all, delete-orphan",
    )
    trainee_progress: Mapped[list["TraineeContentProgress"]] = relationship(
        back_populates="content",
        cascade="all, delete-orphan",
    )


class ContentReleaseSchedule(Base):
    __tablename__ = "content_release_schedules"
    __table_args__ = (
        Index("ix_content_release_schedules_session_id", "session_id"),
        Index("ix_content_release_schedules_content_id", "content_id"),
        UniqueConstraint(
            "content_id",
            "session_id",
            name="uq_content_release_content_session",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    content_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("content_repositories.id", ondelete="CASCADE"),
        nullable=False,
    )
    session_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("training_sessions.id", ondelete="CASCADE"),
        nullable=False,
    )
    release_type: Mapped[ReleaseType] = mapped_column(
        Enum(ReleaseType, values_callable=_enum_values, native_enum=False, length=32),
        nullable=False,
        default=ReleaseType.PRE_STUDY,
    )
    is_unlocked: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    content: Mapped[ContentRepository] = relationship(back_populates="release_schedules")
    session: Mapped["TrainingSession"] = relationship(
        "TrainingSession",
        foreign_keys=[session_id],
    )


class TraineeContentProgress(Base):
    __tablename__ = "trainee_content_progress"
    __table_args__ = (
        UniqueConstraint(
            "trainee_id",
            "content_id",
            name="uq_trainee_content_progress_trainee_content",
        ),
        Index("ix_trainee_content_progress_trainee_id", "trainee_id"),
        Index("ix_trainee_content_progress_content_id", "content_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    trainee_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    content_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("content_repositories.id", ondelete="CASCADE"),
        nullable=False,
    )
    watch_duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_completed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    trainee: Mapped["User"] = relationship("User", foreign_keys=[trainee_id])
    content: Mapped[ContentRepository] = relationship(back_populates="trainee_progress")
