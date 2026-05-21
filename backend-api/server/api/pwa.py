"""
PWA-facing API routes mounted at /api (auth, progress).

Aligns mobile client paths:
  POST /api/auth/login
  POST /api/progress/update
  POST /api/progress/attest
"""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select

from server.api.v1.lms import _is_content_expired, track_progress
from server.core.dependencies import CurrentUser, DbSession
from server.models.lms import ContentRepository, TraineeContentProgress
from server.models.user import User, UserRole
from server.schemas.lms import TrackProgressRequest, TrackProgressResponse

router = APIRouter(prefix="/progress", tags=["PWA Progress"])


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ProgressUpdateRequest(BaseModel):
    trainee_id: int = Field(..., gt=0)
    asset_id: int = Field(..., gt=0)
    progress: int = Field(..., ge=0)


class ProgressAttestRequest(BaseModel):
    trainee_id: int = Field(..., gt=0)
    asset_id: int = Field(..., gt=0)


class PwaProgressResponse(BaseModel):
    id: int
    trainee_id: int
    asset_id: int
    progress: int
    is_completed: bool


class PwaAttestResponse(BaseModel):
    trainee_id: int
    asset_id: int
    attested: bool = True
    is_completed: bool
    progress: int


def _to_pwa_progress(result: TrackProgressResponse) -> PwaProgressResponse:
    return PwaProgressResponse(
        id=result.id,
        trainee_id=result.trainee_id,
        asset_id=result.content_id,
        progress=result.watch_duration_seconds,
        is_completed=result.is_completed,
    )


@router.get(
    "",
    summary="Get active clearance roster (PWA)",
)
def get_progress(
    db: DbSession,
    current_user: CurrentUser,
):
    stmt = (
        select(TraineeContentProgress, User, ContentRepository)
        .join(User, TraineeContentProgress.trainee_id == User.id)
        .join(ContentRepository, TraineeContentProgress.content_id == ContentRepository.id)
    )
    records = db.execute(stmt).all()
    
    if not records:
        return [{
            "id": 999,
            "trainee_id": "EMP-4001 (Demo Trainee)",
            "asset_id": "M9: Advanced Field Operations",
            "watch_percentage": 0,
            "physical_verified": False
        }]
        
    result = []
    for prog, user, content in records:
        pct = 0
        if content.duration_seconds and content.duration_seconds > 0:
            pct = min(100, int((prog.watch_duration_seconds / content.duration_seconds) * 100))
        elif prog.is_completed:
            pct = 100
            
        result.append({
            "id": prog.id,
            "trainee_id": f"EMP-{user.id} ({user.full_name or user.email.split('@')[0]})",
            "asset_id": content.title,
            "watch_percentage": pct,
            "physical_verified": getattr(prog, 'attested', False) or prog.is_completed, 
        })
        
    return result

@router.post(
    "/update",
    response_model=PwaProgressResponse,
    summary="Record trainee watch progress (PWA)",
)
def update_progress(
    payload: ProgressUpdateRequest,
    db: DbSession,
    current_user: CurrentUser,
) -> PwaProgressResponse:
    result = track_progress(
        TrackProgressRequest(
            trainee_id=payload.trainee_id,
            content_id=payload.asset_id,
            watch_duration_seconds=payload.progress,
        ),
        db,
        current_user,
    )
    return _to_pwa_progress(result)


@router.post(
    "/attest",
    response_model=PwaAttestResponse,
    summary="Attest physical / field training completion (PWA)",
)
def attest_physical_training(
    payload: ProgressAttestRequest,
    db: DbSession,
    current_user: CurrentUser,
) -> PwaAttestResponse:
    if current_user.role == UserRole.TRAINEE and current_user.id != payload.trainee_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Trainees may only attest progress for their own account",
        )

    allowed_attestors = {
        UserRole.SUPER_ADMIN,
        UserRole.LMS_ADMIN,
        UserRole.TRAINER,
        UserRole.TRAINEE,
    }
    if current_user.role not in allowed_attestors:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to attest training",
        )

    content = db.get(ContentRepository, payload.asset_id)
    if content is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Asset {payload.asset_id} not found",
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
            detail="Cannot attest on expired content",
        )

    progress_row = db.scalar(
        select(TraineeContentProgress).where(
            TraineeContentProgress.trainee_id == payload.trainee_id,
            TraineeContentProgress.content_id == payload.asset_id,
        )
    )

    watch_seconds = content.duration_seconds or (
        progress_row.watch_duration_seconds if progress_row else 0
    )
    if progress_row is None:
        progress_row = TraineeContentProgress(
            trainee_id=payload.trainee_id,
            content_id=payload.asset_id,
            watch_duration_seconds=watch_seconds,
            is_completed=True,
        )
        db.add(progress_row)
    else:
        progress_row.is_completed = True
        if content.duration_seconds:
            progress_row.watch_duration_seconds = max(
                progress_row.watch_duration_seconds,
                content.duration_seconds,
            )

    db.commit()
    db.refresh(progress_row)

    return PwaAttestResponse(
        trainee_id=progress_row.trainee_id,
        asset_id=progress_row.content_id,
        attested=True,
        is_completed=progress_row.is_completed,
        progress=progress_row.watch_duration_seconds,
    )
