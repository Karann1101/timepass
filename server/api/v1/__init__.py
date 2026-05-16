"""API v1 routers."""

from server.api.v1.auth import router as auth_router
from server.api.v1.lms import router as lms_router

__all__ = ["auth_router", "lms_router"]
