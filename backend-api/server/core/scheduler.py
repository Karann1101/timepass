"""
Background scheduler for timed content releases.

Checks content_releases every 5 minutes (business rule 3).
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from apscheduler.schedulers.background import BackgroundScheduler

from server.core.constants import RELEASE_SCHEDULER_INTERVAL_MINUTES
from server.core.database_health import is_db_ready
from server.db.session import SessionLocal
from server.services import content_service as svc

logger = logging.getLogger(__name__)
_scheduler: BackgroundScheduler | None = None


def _run_release_job() -> None:
    if not is_db_ready():
        return

    db = SessionLocal()
    try:
        count = svc.process_scheduled_releases(db)
        if count:
            logger.info("Released %s scheduled content item(s)", count)
    except Exception:
        logger.warning("Timed release scheduler skipped (database unavailable)")
        db.rollback()
    finally:
        db.close()


@asynccontextmanager
async def content_scheduler_lifespan(app):  # noqa: ARG001
    """Start APScheduler on app startup; shut down on exit."""
    global _scheduler
    _scheduler = BackgroundScheduler()
    _scheduler.add_job(
        _run_release_job,
        "interval",
        minutes=RELEASE_SCHEDULER_INTERVAL_MINUTES,
        id="content_timed_release",
    )
    _scheduler.start()
    logger.info(
        "Content release scheduler started (every %s min)",
        RELEASE_SCHEDULER_INTERVAL_MINUTES,
    )
    yield
    if _scheduler:
        _scheduler.shutdown(wait=False)
        _scheduler = None
