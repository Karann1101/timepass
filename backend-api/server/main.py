"""FastAPI application entrypoint."""

from pathlib import Path

from dotenv import load_dotenv

# Load `server/.env` first, then optional repo-root `.env` (server wins on conflicts).
_server_dir = Path(__file__).resolve().parent
load_dotenv(_server_dir / ".env")
load_dotenv(_server_dir.parent / ".env", override=False)

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError
from fastapi.staticfiles import StaticFiles

from server.api.pwa import router as pwa_progress_router
from server.api.v1 import auth_router, content_library_router, lms_router, rbac_router, users_router
from server.core.database_health import DB_UNAVAILABLE_DETAIL, is_db_ready
from server.core.scheduler import content_scheduler_lifespan
from server.db.bootstrap import initialize_database
from server.db.session import engine

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.db_ready = initialize_database(engine)
    if not app.state.db_ready:
        logger.error(
            "Database unavailable — API will return 503 until PostgreSQL is running "
            "or DEV_USE_SQLITE=1 is set in server/.env"
        )
        yield
        return

    async with content_scheduler_lifespan(app):
        yield


app = FastAPI(title="LMS Content API", version="1.0.0", lifespan=lifespan)

@app.exception_handler(OperationalError)
async def database_operational_error_handler(
    _request: Request,
    _exc: OperationalError,
) -> JSONResponse:
    return JSONResponse(
        status_code=503,
        content={"detail": DB_UNAVAILABLE_DETAIL},
    )

# Mount static uploads directory for direct streaming (e.g., video files)
app.mount("/uploads", StaticFiles(directory=str(_server_dir.parent / "uploads")), name="uploads")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api/v1")
app.include_router(lms_router, prefix="/api/v1")
app.include_router(rbac_router, prefix="/api/v1")
app.include_router(users_router, prefix="/api/v1")
app.include_router(content_library_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
app.include_router(pwa_progress_router, prefix="/api")

