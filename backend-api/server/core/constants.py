"""
Shared role and content-library constants.

Maps Phase 2 spec role names to existing UserRole enum values.
Never hardcode role strings in routes — import from here.
"""

from __future__ import annotations

from server.models.user import UserRole

# Spec: Super Admin, Trainer, Trainee, Client, Site Coordinator
ROLE_SUPER_ADMIN = UserRole.SUPER_ADMIN
ROLE_TRAINER = UserRole.TRAINER
ROLE_TRAINEE = UserRole.TRAINEE
# LMS_ADMIN covers org-level admin; CLIENT / SITE_COORDINATOR reserved for Phase 3+
ROLE_LMS_ADMIN = UserRole.LMS_ADMIN

CONTENT_UPLOAD_ROLES = frozenset(
    {ROLE_SUPER_ADMIN, ROLE_TRAINER, ROLE_LMS_ADMIN}
)
CONTENT_RELEASE_ROLES = frozenset(
    {ROLE_SUPER_ADMIN, ROLE_TRAINER, ROLE_LMS_ADMIN}
)
CONTENT_VERSION_VIEW_ROLES = frozenset(
    {ROLE_SUPER_ADMIN, ROLE_TRAINER, ROLE_LMS_ADMIN}
)
CONTENT_DELETE_ROLES = frozenset({ROLE_SUPER_ADMIN, ROLE_TRAINER, ROLE_LMS_ADMIN})
CONTENT_EXPIRY_ROLES = frozenset({ROLE_SUPER_ADMIN, ROLE_LMS_ADMIN})
CONTENT_ACCESS_LOG_ROLES = frozenset({ROLE_TRAINEE})

# Trainee-equivalent read access (released content only)
CONTENT_TRAINEE_READ_ROLES = frozenset({ROLE_TRAINEE})

MAX_FILE_SIZE_MB_VIDEO = 500
MAX_FILE_SIZE_MB_OTHER = 50
SIGNED_URL_EXPIRY_SECONDS = 7200  # 2 hours
VIDEO_COMPLETION_THRESHOLD_PERCENT = 95
RELEASE_SCHEDULER_INTERVAL_MINUTES = 5
