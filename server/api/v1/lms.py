"""
Module 9 — Content & Learning Management API.

Requirements: 9.1–9.10
Roles: SUPER_ADMIN, LMS_ADMIN, TRAINER, TRAINEE
"""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.exc import IntegrityError
from server.core.dependencies import (
    CurrentUser,
    DbSession,
    ReleaseManager,
    RepositoryAdmin,
)
from server.models.lms import (
    ContentReleaseSchedule,
    ContentRepository,
    ContentType,
    ReleaseType,
    TraineeContentProgress,
)
from server.models.site import Site
from server.models.user import User, UserRole
from server.schemas.lms import (
    ContentResponse,
    ContentUploadRequest,
    ContentUploadResponse,
    ContentViewResponse,
    KnowledgeBaseResponse,
    ScenarioGraphResponse,
    ScenarioNode,
    TimedReleaseResponse,
    ToggleReleaseRequest,
    TrackProgressRequest,
    TrackProgressResponse,
)

router = APIRouter(prefix="/content", tags=["LMS Content"])


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _display_name(user: User) -> str:
    return user.full_name.strip() if user.full_name else user.email.split("@")[0]


def _next_content_version(db: DbSession, *, title: str, site_id: int) -> int:
    current_max = db.scalar(
        select(func.max(ContentRepository.version)).where(
            ContentRepository.title == title,
            ContentRepository.site_id == site_id,
        )
    )
    return int(current_max or 0) + 1


def _is_content_expired(content: ContentRepository, now: datetime) -> bool:
    if content.expires_at is None:
        return False
    expires = content.expires_at
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    return expires <= now


def _completion_reached(
    content: ContentRepository,
    watch_duration_seconds: int,
) -> bool:
    if content.content_type not in (ContentType.VIDEO, ContentType.AUDIO):
        return False
    if content.duration_seconds is None or content.duration_seconds <= 0:
        return False
    return watch_duration_seconds >= content.duration_seconds


def _build_scenario_graph(content: ContentRepository) -> ScenarioGraphResponse:
    root = "start"
    nodes = {
        root: ScenarioNode(
            node_id=root,
            label=f"Introduction — {content.title}",
            content_excerpt=(content.description or "")[:280] or None,
            choices={
                "proceed_field": "field_check",
                "review_policy": "policy_review",
                "abort": "end_abort",
            },
        ),
        "field_check": ScenarioNode(
            node_id="field_check",
            label="Field safety verification",
            content_excerpt="Perform on-site hazard assessment before continuing.",
            choices={
                "pass": "completion",
                "fail": "remediation",
            },
        ),
        "policy_review": ScenarioNode(
            node_id="policy_review",
            label="Policy acknowledgment",
            content_excerpt="Review organizational compliance guidelines.",
            choices={"acknowledge": "completion"},
        ),
        "remediation": ScenarioNode(
            node_id="remediation",
            label="Remediation required",
            content_excerpt="Escalate to supervisor and repeat safety module.",
            choices={"retry": root},
        ),
        "completion": ScenarioNode(
            node_id="completion",
            label="Scenario complete",
            content_excerpt="All branching objectives satisfied for this asset.",
            choices={},
        ),
        "end_abort": ScenarioNode(
            node_id="end_abort",
            label="Session aborted",
            content_excerpt="Trainee exited the interactive simulation.",
            choices={},
        ),
    }
    return ScenarioGraphResponse(
        content_id=content.id,
        title=content.title,
        root_node_id=root,
        nodes=nodes,
    )


@router.post(
    "/upload",
    response_model=ContentUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register multimedia content metadata (Req 9.3, 9.4, 9.10)",
)
def upload_content(
    payload: ContentUploadRequest,
    db: DbSession,
    _actor: RepositoryAdmin,
) -> ContentUploadResponse:
    if db.get(Site, payload.site_id) is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"site_id {payload.site_id} does not exist",
        )

    uploader = db.get(User, payload.uploaded_by)
    if uploader is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"uploaded_by user {payload.uploaded_by} does not exist",
        )

    version = _next_content_version(db, title=payload.title, site_id=payload.site_id)

    content = ContentRepository(
        title=payload.title,
        description=payload.description,
        file_url=payload.file_url,
        content_type=payload.content_type,
        version=version,
        is_watermarked=payload.is_watermarked,
        duration_seconds=payload.duration_seconds,
        expires_at=payload.expires_at,
        site_id=payload.site_id,
        uploaded_by=payload.uploaded_by,
    )

    db.add(content)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Content version conflict for this site and title",
        ) from exc

    db.refresh(content)
    response = ContentResponse.from_repository(content)
    return ContentUploadResponse(
        **response.model_dump(),
        uploaded_by=content.uploaded_by,
    )


@router.get(
    "/knowledge-base",
    response_model=KnowledgeBaseResponse,
    summary="List active, unexpired, unlocked content for a site (Req 9.6)",
)
def get_knowledge_base(
    db: DbSession,
    current_user: CurrentUser,
    site_id: int | None = Query(default=None, gt=0),
) -> KnowledgeBaseResponse:
    resolved_site_id = site_id

    if current_user.role == UserRole.TRAINEE:
        if current_user.site_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Trainee account is not assigned to a site",
            )
        if site_id is not None and site_id != current_user.site_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Trainees may only query their assigned site",
            )
        resolved_site_id = current_user.site_id
    elif resolved_site_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="site_id query parameter is required",
        )

    if db.get(Site, resolved_site_id) is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"site_id {resolved_site_id} does not exist",
        )

    now = _utcnow()
    unlocked_content_ids = select(ContentReleaseSchedule.content_id).where(
        ContentReleaseSchedule.is_unlocked.is_(True)
    )

    stmt = (
        select(ContentRepository)
        .where(
            ContentRepository.site_id == resolved_site_id,
            ContentRepository.id.in_(unlocked_content_ids),
            or_(
                ContentRepository.expires_at.is_(None),
                ContentRepository.expires_at > now,
            ),
        )
        .order_by(ContentRepository.title, ContentRepository.version.desc())
    )

    rows = list(db.scalars(stmt).all())
    items = [ContentResponse.from_repository(row) for row in rows]
    return KnowledgeBaseResponse(
        site_id=resolved_site_id,
        total=len(items),
        items=items,
    )


@router.put(
    "/timed-release/{schedule_id}",
    response_model=TimedReleaseResponse,
    summary="Toggle session content unlock for live trainee delivery (Req 9.1, 9.2)",
)
def toggle_timed_release(
    schedule_id: int,
    db: DbSession,
    _actor: ReleaseManager,
    body: ToggleReleaseRequest = ToggleReleaseRequest(),
) -> TimedReleaseResponse:
    schedule = db.scalar(
        select(ContentReleaseSchedule)
        .where(ContentReleaseSchedule.id == schedule_id)
        .with_for_update()
    )
    if schedule is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Release schedule {schedule_id} not found",
        )

    schedule.is_unlocked = (
        body.is_unlocked
        if body.is_unlocked is not None
        else not schedule.is_unlocked
    )

    try:
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to update release schedule",
        ) from exc

    db.refresh(schedule)
    return TimedReleaseResponse(
        schedule_id=schedule.id,
        content_id=schedule.content_id,
        session_id=schedule.session_id,
        release_type=schedule.release_type,
        is_unlocked=schedule.is_unlocked,
        live_stream_notified=schedule.is_unlocked,
    )


@router.get(
    "/view/{content_id}",
    response_model=ContentViewResponse,
    summary="Serve content metadata with optional watermark instructions (Req 9.7)",
)
def view_content(
    content_id: int,
    db: DbSession,
    current_user: CurrentUser,
) -> ContentViewResponse:
    content = db.get(ContentRepository, content_id)
    if content is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Content {content_id} not found",
        )

    if _is_content_expired(content, _utcnow()):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Content has expired and is no longer available",
        )

    base = ContentResponse.from_repository(content)
    watermark_metadata = None
    if content.is_watermarked:
        watermark_metadata = {
            "watermark_string": f"[{current_user.id} - {_display_name(current_user)}]",
        }

    return ContentViewResponse(
        **base.model_dump(),
        watermark_metadata=watermark_metadata,
    )


@router.post(
    "/progress",
    response_model=TrackProgressResponse,
    summary="Record trainee playback progress (Req 9.8)",
)
def track_progress(
    payload: TrackProgressRequest,
    db: DbSession,
    current_user: CurrentUser,
) -> TrackProgressResponse:
    if (
        current_user.role == UserRole.TRAINEE
        and current_user.id != payload.trainee_id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Trainees may only submit progress for their own account",
        )

    content = db.get(ContentRepository, payload.content_id)
    if content is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Content {payload.content_id} not found",
        )

    trainee = db.get(User, payload.trainee_id)
    if trainee is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Trainee {payload.trainee_id} not found",
        )

    if trainee.role != UserRole.TRAINEE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="trainee_id must reference a TRAINEE account",
        )

    if _is_content_expired(content, _utcnow()):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot track progress on expired content",
        )

    progress = db.scalar(
        select(TraineeContentProgress).where(
            TraineeContentProgress.trainee_id == payload.trainee_id,
            TraineeContentProgress.content_id == payload.content_id,
        )
    )

    watch_seconds = payload.watch_duration_seconds
    completed = _completion_reached(content, watch_seconds)

    if progress is None:
        progress = TraineeContentProgress(
            trainee_id=payload.trainee_id,
            content_id=payload.content_id,
            watch_duration_seconds=watch_seconds,
            is_completed=completed,
        )
        db.add(progress)
    else:
        progress.watch_duration_seconds = max(
            progress.watch_duration_seconds,
            watch_seconds,
        )
        if completed:
            progress.is_completed = True

    db.commit()
    db.refresh(progress)

    return TrackProgressResponse(
        id=progress.id,
        trainee_id=progress.trainee_id,
        content_id=progress.content_id,
        watch_duration_seconds=progress.watch_duration_seconds,
        is_completed=progress.is_completed,
        required_duration_seconds=content.duration_seconds,
    )


@router.get(
    "/scenario/{content_id}",
    response_model=ScenarioGraphResponse,
    summary="Interactive field simulation branching graph (Req 9.9)",
)
def get_content_scenario(
    content_id: int,
    db: DbSession,
    current_user: CurrentUser,
) -> ScenarioGraphResponse:
    content = db.get(ContentRepository, content_id)
    if content is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Content {content_id} not found",
        )

    if _is_content_expired(content, _utcnow()):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Scenario content has expired",
        )

    if current_user.role == UserRole.TRAINEE:
        if current_user.site_id != content.site_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Content is not available for your site",
            )
        unlocked = db.scalar(
            select(ContentReleaseSchedule.id).where(
                and_(
                    ContentReleaseSchedule.content_id == content_id,
                    ContentReleaseSchedule.is_unlocked.is_(True),
                )
            )
        )
        if unlocked is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Content is not unlocked for trainee access",
            )

    return _build_scenario_graph(content)
