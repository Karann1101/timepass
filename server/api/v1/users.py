"""
User Management API.

CRUD for employee roster + bulk CSV import.
Routes protected: SUPER_ADMIN / LMS_ADMIN.
"""

from __future__ import annotations

import hashlib
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError

from server.core.dependencies import DbSession, require_roles
from server.models.site import Site
from server.models.user import User, UserRole
from server.schemas.users import (
    BulkRowResult,
    BulkUploadRequest,
    BulkUploadResponse,
    CreateUserRequest,
    SiteResponse,
    UpdateUserRequest,
    UserListResponse,
    UserResponse,
)

router = APIRouter(prefix="/users", tags=["User Management"])

AdminOnly = Depends(require_roles(UserRole.SUPER_ADMIN, UserRole.LMS_ADMIN))


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def _user_to_response(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        employee_id=user.employee_id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        site_id=user.site_id,
        is_active=True,
    )


@router.get(
    "",
    response_model=UserListResponse,
    summary="Paginated user roster with optional role/search filters",
)
def list_users(
    db: DbSession,
    _actor: User = AdminOnly,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    role: UserRole | None = None,
    search: str | None = None,
) -> UserListResponse:
    stmt = select(User)

    if role is not None:
        stmt = stmt.where(User.role == role)

    if search:
        pattern = f"%{search}%"
        stmt = stmt.where(
            or_(
                User.full_name.ilike(pattern),
                User.employee_id.ilike(pattern),
                User.email.ilike(pattern),
            )
        )

    total = db.scalar(select(func.count()).select_from(stmt.subquery()))

    stmt = stmt.order_by(User.id.desc()).offset((page - 1) * page_size).limit(page_size)
    rows = list(db.scalars(stmt).all())

    return UserListResponse(
        users=[_user_to_response(u) for u in rows],
        total=total or 0,
        page=page,
        page_size=page_size,
    )


@router.post(
    "",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a single user account",
)
def create_user(
    payload: CreateUserRequest,
    db: DbSession,
    _actor: User = AdminOnly,
) -> UserResponse:
    employee_id = payload.employee_id.strip().upper()

    existing = db.scalar(select(User).where(User.employee_id == employee_id))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Employee ID {employee_id} is already registered",
        )

    existing_email = db.scalar(select(User).where(User.email == payload.email))
    if existing_email is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Email {payload.email} is already registered",
        )

    if payload.site_id is not None and db.get(Site, payload.site_id) is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"site_id {payload.site_id} does not exist",
        )

    user = User(
        employee_id=employee_id,
        email=payload.email.strip(),
        full_name=payload.full_name.strip(),
        role=payload.role,
        site_id=payload.site_id,
        password_hash=_hash_password(payload.password),
    )

    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Integrity conflict — check employee_id and email uniqueness",
        ) from exc

    db.refresh(user)
    return _user_to_response(user)


@router.put(
    "/{user_id}",
    response_model=UserResponse,
    summary="Update an existing user",
)
def update_user(
    user_id: int,
    payload: UpdateUserRequest,
    db: DbSession,
    _actor: User = AdminOnly,
) -> UserResponse:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User {user_id} not found",
        )

    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
    if payload.email is not None:
        user.email = payload.email.strip()
    if payload.role is not None:
        user.role = payload.role
    if payload.site_id is not None:
        if db.get(Site, payload.site_id) is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"site_id {payload.site_id} does not exist",
            )
        user.site_id = payload.site_id

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Integrity conflict — check email uniqueness",
        ) from exc

    db.refresh(user)
    return _user_to_response(user)


@router.post(
    "/bulk",
    response_model=BulkUploadResponse,
    summary="Bulk create users from a validated array",
)
def bulk_create_users(
    payload: BulkUploadRequest,
    db: DbSession,
    _actor: User = AdminOnly,
) -> BulkUploadResponse:
    results: list[BulkRowResult] = []
    created_count = 0
    error_count = 0

    for idx, entry in enumerate(payload.users, start=1):
        employee_id = entry.employee_id.strip().upper()

        # Check existing
        existing = db.scalar(select(User).where(User.employee_id == employee_id))
        if existing is not None:
            results.append(
                BulkRowResult(
                    row=idx,
                    employee_id=employee_id,
                    success=False,
                    error=f"Employee ID {employee_id} already exists",
                )
            )
            error_count += 1
            continue

        existing_email = db.scalar(select(User).where(User.email == entry.email))
        if existing_email is not None:
            results.append(
                BulkRowResult(
                    row=idx,
                    employee_id=employee_id,
                    success=False,
                    error=f"Email {entry.email} already exists",
                )
            )
            error_count += 1
            continue

        if entry.site_id is not None and db.get(Site, entry.site_id) is None:
            results.append(
                BulkRowResult(
                    row=idx,
                    employee_id=employee_id,
                    success=False,
                    error=f"site_id {entry.site_id} does not exist",
                )
            )
            error_count += 1
            continue

        user = User(
            employee_id=employee_id,
            email=entry.email.strip(),
            full_name=entry.full_name.strip(),
            role=entry.role,
            site_id=entry.site_id,
            password_hash=_hash_password(entry.password),
        )

        try:
            db.add(user)
            db.flush()
            results.append(
                BulkRowResult(
                    row=idx,
                    employee_id=employee_id,
                    success=True,
                    user_id=user.id,
                )
            )
            created_count += 1
        except IntegrityError:
            db.rollback()
            results.append(
                BulkRowResult(
                    row=idx,
                    employee_id=employee_id,
                    success=False,
                    error="Database integrity conflict",
                )
            )
            error_count += 1

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to commit bulk user creation",
        )

    return BulkUploadResponse(
        total_submitted=len(payload.users),
        total_created=created_count,
        total_errors=error_count,
        results=results,
    )


@router.get(
    "/sites",
    response_model=list[SiteResponse],
    summary="List all sites for dropdown population",
)
def list_sites(
    db: DbSession,
    _actor: User = AdminOnly,
) -> list[SiteResponse]:
    rows = list(db.scalars(select(Site).order_by(Site.name)).all())
    return [SiteResponse.model_validate(r) for r in rows]
