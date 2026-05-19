"""API v1 routers."""

from server.api.v1.auth import router as auth_router
from server.api.v1.content_library import router as content_library_router
from server.api.v1.lms import router as lms_router
from server.api.v1.rbac import router as rbac_router
from server.api.v1.users import router as users_router

__all__ = [
    "auth_router",
    "lms_router",
    "rbac_router",
    "users_router",
    "content_library_router",
]

