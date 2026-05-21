"""Database connectivity checks and user-facing error messages."""

from __future__ import annotations

import logging

from fastapi import HTTPException, status
from sqlalchemy import text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import OperationalError

logger = logging.getLogger(__name__)

_db_ready: bool = False

DB_UNAVAILABLE_DETAIL = (
    "Database is not available. Start PostgreSQL on port 5432, run "
    "'alembic upgrade head' from backend-api, or set DEV_USE_SQLITE=1 in server/.env "
    "for local development without PostgreSQL."
)


def set_db_ready(value: bool) -> None:
    global _db_ready
    _db_ready = value


def is_db_ready() -> bool:
    return _db_ready


def probe_database(engine: Engine) -> bool:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except OperationalError as exc:
        logger.warning("Database probe failed: %s", exc)
        return False


def require_database() -> None:
    if not _db_ready:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=DB_UNAVAILABLE_DETAIL,
        )
