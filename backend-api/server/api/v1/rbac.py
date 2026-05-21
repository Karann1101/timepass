"""
RBAC Permissions API.

Endpoints for reading and persisting per-feature permission flags.
Only SUPER_ADMIN may invoke these routes.
"""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select

from server.core.dependencies import DbSession, require_roles
from server.models.rbac import RbacPermission
from server.models.user import User, UserRole
from server.schemas.rbac import (
    PermissionEntry,
    PermissionMapRequest,
    PermissionMapResponse,
)

router = APIRouter(prefix="/rbac", tags=["RBAC"])

SuperAdminOnly = Depends(require_roles(UserRole.SUPER_ADMIN))

# ---------- canonical default permission map ----------

DEFAULT_PERMISSIONS: list[dict] = [
    # Content Management
    {"feature_key": "upload_content",              "lms_admin": True,  "trainer": False, "trainee": False},
    {"feature_key": "edit_content_metadata",       "lms_admin": True,  "trainer": True,  "trainee": False},
    {"feature_key": "delete_content",              "lms_admin": True,  "trainer": False, "trainee": False},
    {"feature_key": "toggle_content_lock",         "lms_admin": True,  "trainer": True,  "trainee": False},
    {"feature_key": "set_prestudy_release_window", "lms_admin": True,  "trainer": True,  "trainee": False},
    {"feature_key": "manage_content_versions",     "lms_admin": True,  "trainer": False, "trainee": False},
    {"feature_key": "assign_category_tags",        "lms_admin": True,  "trainer": True,  "trainee": False},
    {"feature_key": "set_copyright_expiry_date",   "lms_admin": True,  "trainer": False, "trainee": False},
    {"feature_key": "view_knowledge_base_library", "lms_admin": True,  "trainer": True,  "trainee": True},
    {"feature_key": "view_watermarked_content",    "lms_admin": True,  "trainer": True,  "trainee": True},
    # User Management
    {"feature_key": "create_new_user",             "lms_admin": True,  "trainer": False, "trainee": False},
    {"feature_key": "edit_user_profile",           "lms_admin": True,  "trainer": False, "trainee": False},
    {"feature_key": "deactivate_user_account",     "lms_admin": True,  "trainer": False, "trainee": False},
    {"feature_key": "bulk_upload_users",           "lms_admin": True,  "trainer": False, "trainee": False},
    {"feature_key": "assign_roles",                "lms_admin": False, "trainer": False, "trainee": False},
    {"feature_key": "view_all_users",              "lms_admin": True,  "trainer": True,  "trainee": False},
    # Reporting & Analytics
    {"feature_key": "view_compliance_dashboard",   "lms_admin": True,  "trainer": True,  "trainee": False},
    {"feature_key": "export_reports",              "lms_admin": True,  "trainer": True,  "trainee": False},
    {"feature_key": "view_trainee_progress",       "lms_admin": True,  "trainer": True,  "trainee": True},
    {"feature_key": "view_site_level_analytics",   "lms_admin": True,  "trainer": False, "trainee": False},
    # System Configuration
    {"feature_key": "manage_rbac_settings",        "lms_admin": False, "trainer": False, "trainee": False},
    {"feature_key": "configure_site_master_data",  "lms_admin": True,  "trainer": False, "trainee": False},
    {"feature_key": "view_audit_logs",             "lms_admin": True,  "trainer": False, "trainee": False},
    {"feature_key": "manage_system_settings",      "lms_admin": False, "trainer": False, "trainee": False},
]


def _seed_defaults(db: DbSession) -> list[RbacPermission]:
    """Seed the rbac_permissions table with defaults if empty, return all rows."""
    existing = list(db.scalars(select(RbacPermission).order_by(RbacPermission.id)).all())
    if existing:
        return existing

    now = datetime.now(timezone.utc)
    rows = []
    for d in DEFAULT_PERMISSIONS:
        row = RbacPermission(
            feature_key=d["feature_key"],
            lms_admin=d["lms_admin"],
            trainer=d["trainer"],
            trainee=d["trainee"],
            updated_at=now,
        )
        db.add(row)
        rows.append(row)
    db.commit()
    for r in rows:
        db.refresh(r)
    return rows


@router.get(
    "/permissions",
    response_model=PermissionMapResponse,
    summary="Retrieve current RBAC permission map",
)
def get_permissions(
    db: DbSession,
    _actor: User = SuperAdminOnly,
) -> PermissionMapResponse:
    rows = _seed_defaults(db)
    latest_update = max((r.updated_at for r in rows), default=None)
    latest_updater = None
    if latest_update:
        for r in rows:
            if r.updated_at == latest_update and r.updated_by is not None:
                latest_updater = r.updated_by
                break

    return PermissionMapResponse(
        permissions=[
            PermissionEntry(
                feature_key=r.feature_key,
                lms_admin=r.lms_admin,
                trainer=r.trainer,
                trainee=r.trainee,
            )
            for r in rows
        ],
        updated_at=latest_update,
        updated_by=latest_updater,
    )


@router.post(
    "/permissions",
    response_model=PermissionMapResponse,
    summary="Persist updated RBAC permission map",
)
def save_permissions(
    payload: PermissionMapRequest,
    db: DbSession,
    actor: User = SuperAdminOnly,
) -> PermissionMapResponse:
    now = datetime.now(timezone.utc)
    incoming_map = {p.feature_key: p for p in payload.permissions}

    # Seed defaults if table is empty
    _seed_defaults(db)

    existing = list(db.scalars(select(RbacPermission)).all())
    existing_map = {r.feature_key: r for r in existing}

    for feature_key, entry in incoming_map.items():
        row = existing_map.get(feature_key)
        if row is None:
            row = RbacPermission(
                feature_key=feature_key,
                lms_admin=entry.lms_admin,
                trainer=entry.trainer,
                trainee=entry.trainee,
                updated_at=now,
                updated_by=actor.id,
            )
            db.add(row)
        else:
            row.lms_admin = entry.lms_admin
            row.trainer = entry.trainer
            row.trainee = entry.trainee
            row.updated_at = now
            row.updated_by = actor.id

    try:
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save permissions",
        ) from exc

    all_rows = list(db.scalars(select(RbacPermission).order_by(RbacPermission.id)).all())
    return PermissionMapResponse(
        permissions=[
            PermissionEntry(
                feature_key=r.feature_key,
                lms_admin=r.lms_admin,
                trainer=r.trainer,
                trainee=r.trainee,
            )
            for r in all_rows
        ],
        updated_at=now,
        updated_by=actor.id,
    )
