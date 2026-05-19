"""
Content Library business logic.

Enforces: release visibility, expiry 403, version archiving, completion >= 95%.
"""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session

from server.core.constants import VIDEO_COMPLETION_THRESHOLD_PERCENT
from server.models.content import (
    AccessAction,
    ContentAccessLog,
    ContentExpiry,
    ContentItem,
    ContentRelease,
    ContentVersion,
    FileType,
    ReleaseType,
)
from server.models.user import User, UserRole
from server.services.storage import generate_signed_url


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def display_name(user: User) -> str:
    return user.full_name.strip() if user.full_name else user.email.split("@")[0]


def resolve_company_id(user: User, company_id: int | None) -> int:
    """Use explicit company_id or fall back to user's company."""
    if company_id is not None:
        return company_id
    if user.company_id is not None:
        return user.company_id
    return 1


def latest_expiry(db: Session, content_item_id: int) -> datetime | None:
    """Return the most recent expiry datetime for an item, if any."""
    return db.scalar(
        select(func.max(ContentExpiry.expires_at)).where(
            ContentExpiry.content_item_id == content_item_id
        )
    )


def is_expired(db: Session, item: ContentItem, now: datetime | None = None) -> bool:
    """Business rule 4: expired content must block trainee access."""
    now = now or utcnow()
    expires = latest_expiry(db, item.id)
    if expires is None:
        return False
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    return expires <= now


def is_released(db: Session, content_item_id: int) -> bool:
    """True when at least one release row has is_released=True."""
    released = db.scalar(
        select(ContentRelease.id).where(
            ContentRelease.content_item_id == content_item_id,
            ContentRelease.is_released.is_(True),
        ).limit(1)
    )
    return released is not None


def current_version_number(db: Session, content_item_id: int) -> int:
    max_ver = db.scalar(
        select(func.max(ContentVersion.version_number)).where(
            ContentVersion.content_item_id == content_item_id
        )
    )
    return int(max_ver or 0)


def archive_current_version(
    db: Session,
    item: ContentItem,
    *,
    uploaded_by: int,
    change_notes: str | None,
) -> None:
    """
    Business rule 5: copy current file to content_versions before updating item.
    Never deletes the old file_url from storage.
    """
    version_num = current_version_number(db, item.id) + 1
    db.add(
        ContentVersion(
            content_item_id=item.id,
            version_number=version_num,
            file_url=item.file_url,
            change_notes=change_notes,
            uploaded_by=uploaded_by,
        )
    )


def assert_trainee_can_access(
    db: Session,
    item: ContentItem,
    user: User,
) -> None:
    """Enforce release + expiry for trainee role."""
    if user.role != UserRole.TRAINEE:
        return
    if is_expired(db, item):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Content has expired",
        )
    if not is_released(db, item.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Content is not yet released",
        )
    if user.company_id is not None and item.company_id != user.company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Content not available for your organization",
        )


def build_access_url(
    item: ContentItem,
    user: User,
    *,
    watermark: bool = False,
) -> dict:
    """
    Return signed URL metadata; trainees never get raw file_url.

    Business rule 1: PDF/PPT include watermark flags for client-side overlay.
    """
    signed = generate_signed_url(item.file_url)
    payload: dict = {"signed_url": signed, "file_type": item.file_type.value}
    if watermark and item.file_type in (FileType.PDF, FileType.PPT):
        emp = getattr(user, "employee_id", str(user.id))
        payload["watermark"] = True
        payload["watermark_text"] = f"{emp} - {display_name(user)}"
    return payload


def normalize_access_action(
    action: AccessAction,
    progress_percent: float | None,
) -> AccessAction:
    """
    Business rule 2: 'completed' only when progress_percent >= 95 for video.
    """
    if action == AccessAction.COMPLETED:
        if progress_percent is None or progress_percent < VIDEO_COMPLETION_THRESHOLD_PERCENT:
            return AccessAction.VIEWED
    return action


def process_scheduled_releases(db: Session) -> int:
    """
    Business rule 3: timed releases — set is_released when release_at <= now.

    Called every 5 minutes by the background scheduler.
    """
    now = utcnow()
    pending = list(
        db.scalars(
            select(ContentRelease).where(
                ContentRelease.is_released.is_(False),
                ContentRelease.release_at.is_not(None),
                ContentRelease.release_at <= now,
            )
        ).all()
    )
    for release in pending:
        release.is_released = True
    if pending:
        db.commit()
    return len(pending)


def content_status(db: Session, item: ContentItem) -> str:
    """Derive Draft / Released / Expired for admin UI."""
    if is_expired(db, item):
        return "Expired"
    if is_released(db, item.id):
        return "Released"
    return "Draft"
