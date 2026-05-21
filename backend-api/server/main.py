"""FastAPI application entrypoint."""

from pathlib import Path

from dotenv import load_dotenv

# Load `server/.env` first, then optional repo-root `.env` (server wins on conflicts).
_server_dir = Path(__file__).resolve().parent
load_dotenv(_server_dir / ".env")
load_dotenv(_server_dir.parent / ".env", override=False)

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from server.api.v1 import auth_router, content_library_router, lms_router, rbac_router, users_router
from server.core.scheduler import content_scheduler_lifespan


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with content_scheduler_lifespan(app):
        yield


app = FastAPI(title="LMS Content API", version="1.0.0", lifespan=lifespan)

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

