"""
Phase 2 — Content Library API.

Routes mounted at /api/content (see main.py).
"""

from __future__ import annotations

from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import select, func

from server.core.constants import (
    CONTENT_ACCESS_LOG_ROLES,
    CONTENT_DELETE_ROLES,
    CONTENT_EXPIRY_ROLES,
    CONTENT_RELEASE_ROLES,
    CONTENT_UPLOAD_ROLES,
    CONTENT_VERSION_VIEW_ROLES,
    MAX_FILE_SIZE_MB_OTHER,
    MAX_FILE_SIZE_MB_VIDEO,
)
from server.core.dependencies import CurrentUser, DbSession, require_roles
from server.models.company import Company
from server.models.content import (
    AccessAction,
    ContentAccessLog,
    ContentExpiry,
    ContentItem,
    ContentLanguage,
    ContentRelease,
    ContentTag,
    ContentVersion,
    FileType,
    ReleaseType,
)
from server.models.topic import Topic
from server.models.user import User, UserRole
from server.schemas.content import (
    AccessLogEntryResponse,
    ContentAccessLogRequest,
    ContentAccessLogResponse,
    ContentDetailResponse,
    ContentExpiryRequest,
    ContentExpiryResponse,
    ContentItemResponse,
    ContentListResponse,
    ContentReleaseRequest,
    ContentReleaseResponse,
    ContentVersionListResponse,
    ContentVersionResponse,
    TopicResponse,
)
from server.services import content_service as svc
from server.services.storage import generate_signed_url, save_upload

router = APIRouter(prefix="/content", tags=["Content Library"])

ContentUploader = Depends(require_roles(*CONTENT_UPLOAD_ROLES))
ContentReleaser = Depends(require_roles(*CONTENT_RELEASE_ROLES))
ContentVersionViewer = Depends(require_roles(*CONTENT_VERSION_VIEW_ROLES))
ContentDeleter = Depends(require_roles(*CONTENT_DELETE_ROLES))
ContentExpiryAdmin = Depends(require_roles(*CONTENT_EXPIRY_ROLES))
ContentLogger = Depends(require_roles(*CONTENT_ACCESS_LOG_ROLES))


def _validate_file_size(file_type: FileType, size_mb: float) -> None:
    limit = MAX_FILE_SIZE_MB_VIDEO if file_type == FileType.VIDEO else MAX_FILE_SIZE_MB_OTHER
    if size_mb > limit:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum size of {limit}MB for {file_type.value}",
        )


def _item_response(
    db: DbSession,
    item: ContentItem,
    user: User,
    *,
    include_raw_url: bool = False,
) -> ContentItemResponse:
    status_label = svc.content_status(db, item)
    signed = None
    watermark = None
    watermark_text = None
    raw_url = item.file_url if include_raw_url else None

    # Compute dynamic lock status based on time release
    computed_locked = item.is_locked
    if item.release_date:
        now = datetime.now(item.release_date.tzinfo or timezone.utc)
        if item.release_date <= now:
            computed_locked = False

    if user.role == UserRole.TRAINEE:
        meta = svc.build_access_url(item, user, watermark=True)
        signed = meta.get("signed_url")
        watermark = meta.get("watermark")
        watermark_text = meta.get("watermark_text")
    elif item.file_type in (FileType.VIDEO, FileType.PDF, FileType.PPT):
        signed = generate_signed_url(item.file_url)

    return ContentItemResponse.from_orm_item(
        item,
        status=status_label,
        file_url=raw_url,
        signed_url=signed,
        watermark=watermark,
        watermark_text=watermark_text,
        is_locked=computed_locked,
    )


@router.post(
    "/upload",
    response_model=ContentItemResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload training material (Trainer / Super Admin)",
)
async def upload_content(
    db: DbSession,
    current_user: CurrentUser,
    _auth: User = ContentUploader,
    file: UploadFile = File(...),
    title: str = Form(...),
    description: str | None = Form(None),
    file_type: FileType = Form(...),
    language: ContentLanguage = Form(...),
    content_tag: ContentTag = Form(...),
    topic_id: int = Form(...),
    company_id: int | None = Form(None),
    is_watermarked: bool = Form(False),
    version: str = Form("1"),
    copyright_validity: datetime | None = Form(None),
    release_date: datetime | None = Form(None),
) -> ContentItemResponse:
    """Persist multipart upload and create content_items row (draft until released)."""
    resolved_company = svc.resolve_company_id(current_user, company_id)
    if db.get(Company, resolved_company) is None:
        raise HTTPException(status_code=400, detail="company_id does not exist")
    if db.get(Topic, topic_id) is None:
        raise HTTPException(status_code=400, detail="topic_id does not exist")

    storage_path, size_mb = await save_upload(file, file_type=file_type.value)
    _validate_file_size(file_type, size_mb)

    item = ContentItem(
        title=title,
        description=description,
        file_type=file_type,
        file_url=storage_path,
        file_size_mb=size_mb,
        language=language,
        content_tag=content_tag,
        topic_id=topic_id,
        company_id=resolved_company,
        uploaded_by=current_user.id,
        is_watermarked=is_watermarked,
        is_locked=True,
        version=version,
        copyright_validity=copyright_validity,
        release_date=release_date,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _item_response(db, item, current_user, include_raw_url=True)


@router.get("", response_model=ContentListResponse, summary="List content with filters")
def list_content(
    db: DbSession,
    current_user: CurrentUser,
    topic_id: int | None = None,
    content_tag: ContentTag | None = None,
    language: ContentLanguage | None = None,
    file_type: FileType | None = None,
    company_id: int | None = None,
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
) -> ContentListResponse:
    """
    Trainers/Admins see all non-deleted items; trainees see released, non-expired only.
    """
    stmt = select(ContentItem).where(ContentItem.is_deleted.is_(False))

    if current_user.role == UserRole.TRAINEE:
        stmt = stmt.where(
            (ContentItem.release_date.is_(None)) | (ContentItem.release_date <= func.now())
        )

    if company_id is not None:
        stmt = stmt.where(ContentItem.company_id == company_id)
    if topic_id is not None:
        stmt = stmt.where(ContentItem.topic_id == topic_id)
    if content_tag is not None:
        stmt = stmt.where(ContentItem.content_tag == content_tag)
    if language is not None:
        stmt = stmt.where(ContentItem.language == language)
    if file_type is not None:
        stmt = stmt.where(ContentItem.file_type == file_type)
    if search:
        stmt = stmt.where(ContentItem.title.ilike(f"%{search}%"))

    rows = list(db.scalars(stmt.order_by(ContentItem.created_at.desc())).all())

    if current_user.role == UserRole.TRAINEE:
        if current_user.company_id:
            rows = [r for r in rows if r.company_id == current_user.company_id]

    total = len(rows)
    offset = (page - 1) * page_size
    page_rows = rows[offset : offset + page_size]
    include_raw = current_user.role != UserRole.TRAINEE

    return ContentListResponse(
        items=[
            _item_response(db, r, current_user, include_raw_url=include_raw)
            for r in page_rows
        ],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/topics", response_model=list[TopicResponse], summary="Topic master for uploads")
def list_topics(
    db: DbSession,
    current_user: CurrentUser,
    company_id: int | None = None,
) -> list[TopicResponse]:
    resolved = svc.resolve_company_id(current_user, company_id)
    rows = db.scalars(
        select(Topic).where(Topic.company_id == resolved).order_by(Topic.name)
    ).all()
    return [TopicResponse.model_validate(t) for t in rows]


@router.get("/{content_id}", response_model=ContentDetailResponse, summary="Content detail")
def get_content(
    content_id: int,
    db: DbSession,
    current_user: CurrentUser,
) -> ContentDetailResponse:
    """Signed URLs for video/PDF/PPT; watermark metadata for trainees on documents."""
    item = db.get(ContentItem, content_id)
    if item is None or item.is_deleted:
        raise HTTPException(status_code=404, detail="Content not found")

    svc.assert_trainee_can_access(db, item, current_user)
    base = _item_response(
        db,
        item,
        current_user,
        include_raw_url=current_user.role != UserRole.TRAINEE,
    )
    logs = db.scalars(
        select(ContentAccessLog)
        .where(ContentAccessLog.content_item_id == content_id)
        .order_by(ContentAccessLog.accessed_at.desc())
        .limit(50)
    ).all()
    expiry = svc.latest_expiry(db, content_id)
    return ContentDetailResponse(
        **base.model_dump(),
        access_logs=[AccessLogEntryResponse.model_validate(l) for l in logs],
        expires_at=expiry,
    )


@router.post(
    "/{content_id}/release",
    response_model=ContentReleaseResponse,
    summary="Release or schedule content",
)
def release_content(
    content_id: int,
    body: ContentReleaseRequest,
    db: DbSession,
    current_user: CurrentUser,
    _auth: User = ContentReleaser,
) -> ContentReleaseResponse:
    item = db.get(ContentItem, content_id)
    if item is None or item.is_deleted:
        raise HTTPException(status_code=404, detail="Content not found")

    release_at = body.release_at
    is_released_now = body.release_type == ReleaseType.IMMEDIATE

    if body.release_type == ReleaseType.PRE_STUDY and body.training_session_id:
        release_at = release_at or (svc.utcnow() + timedelta(hours=48))

    release = ContentRelease(
        content_item_id=content_id,
        training_session_id=body.training_session_id,
        release_type=body.release_type,
        release_at=release_at,
        is_released=is_released_now,
        released_by=current_user.id,
    )
    db.add(release)
    db.commit()
    db.refresh(release)
    return ContentReleaseResponse(
        id=release.id,
        content_item_id=release.content_item_id,
        release_type=release.release_type,
        release_at=release.release_at,
        is_released=release.is_released,
        training_session_id=release.training_session_id,
    )


@router.post(
    "/{content_id}/versions",
    response_model=ContentItemResponse,
    summary="Upload new version (archives previous)",
)
async def upload_version(
    content_id: int,
    db: DbSession,
    current_user: CurrentUser,
    _auth: User = ContentUploader,
    file: UploadFile = File(...),
    change_notes: str | None = Form(None),
) -> ContentItemResponse:
    """Business rule 5: archive current file_url to content_versions before update."""
    item = db.get(ContentItem, content_id)
    if item is None or item.is_deleted:
        raise HTTPException(status_code=404, detail="Content not found")

    storage_path, size_mb = await save_upload(file, file_type=item.file_type.value)
    _validate_file_size(item.file_type, size_mb)

    svc.archive_current_version(
        db,
        item,
        uploaded_by=current_user.id,
        change_notes=change_notes,
    )
    item.file_url = storage_path
    item.file_size_mb = size_mb
    db.commit()
    db.refresh(item)
    return _item_response(db, item, current_user, include_raw_url=True)


@router.get(
    "/{content_id}/versions",
    response_model=ContentVersionListResponse,
    summary="Version history for audit",
)
def list_versions(
    content_id: int,
    db: DbSession,
    current_user: CurrentUser,
    _auth: User = ContentVersionViewer,
) -> ContentVersionListResponse:
    item = db.get(ContentItem, content_id)
    if item is None or item.is_deleted:
        raise HTTPException(status_code=404, detail="Content not found")
    versions = db.scalars(
        select(ContentVersion)
        .where(ContentVersion.content_item_id == content_id)
        .order_by(ContentVersion.version_number.desc())
    ).all()
    return ContentVersionListResponse(
        versions=[ContentVersionResponse.model_validate(v) for v in versions]
    )


@router.put("/{content_id}/lock", summary="Toggle content lock manually")
def toggle_content_lock(
    content_id: int,
    db: DbSession,
    current_user: CurrentUser,
    _auth: User = ContentReleaser,
) -> dict:
    item = db.get(ContentItem, content_id)
    if item is None or item.is_deleted:
        raise HTTPException(status_code=404, detail="Content not found")
    
    item.is_locked = not item.is_locked
    db.commit()
    db.refresh(item)
    return {"is_locked": item.is_locked}

@router.delete("/{content_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Soft delete")
def delete_content(
    content_id: int,
    db: DbSession,
    current_user: CurrentUser,
    _auth: User = ContentDeleter,
) -> None:
    item = db.get(ContentItem, content_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Content not found")
    item.is_deleted = True
    db.commit()


@router.post(
    "/{content_id}/log",
    response_model=ContentAccessLogResponse,
    summary="Log trainee view/download/completion",
)
def log_access(
    content_id: int,
    body: ContentAccessLogRequest,
    db: DbSession,
    current_user: CurrentUser,
    _auth: User = ContentLogger,
) -> ContentAccessLogResponse:
    """
  Business rule 2: completion only when progress_percent >= 95.
    """
    item = db.get(ContentItem, content_id)
    if item is None or item.is_deleted:
        raise HTTPException(status_code=404, detail="Content not found")
    svc.assert_trainee_can_access(db, item, current_user)

    action = svc.normalize_access_action(body.action, body.progress_percent)
    entry = ContentAccessLog(
        content_item_id=content_id,
        user_id=current_user.id,
        action=action,
        progress_percent=body.progress_percent,
        geo_lat=body.geo_lat,
        geo_lng=body.geo_lng,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return ContentAccessLogResponse(
        id=entry.id,
        content_item_id=entry.content_item_id,
        user_id=entry.user_id,
        action=entry.action,
        progress_percent=entry.progress_percent,
        accessed_at=entry.accessed_at,
    )


@router.post(
    "/{content_id}/expiry",
    response_model=ContentExpiryResponse,
    summary="Set copyright/expiry date (Super Admin)",
)
def set_expiry(
    content_id: int,
    body: ContentExpiryRequest,
    db: DbSession,
    current_user: CurrentUser,
    _auth: User = ContentExpiryAdmin,
) -> ContentExpiryResponse:
    item = db.get(ContentItem, content_id)
    if item is None or item.is_deleted:
        raise HTTPException(status_code=404, detail="Content not found")
    record = ContentExpiry(
        content_item_id=content_id,
        expires_at=body.expires_at,
        created_by=current_user.id,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return ContentExpiryResponse(
        id=record.id,
        content_item_id=record.content_item_id,
        expires_at=record.expires_at,
        created_by=record.created_by,
    )
