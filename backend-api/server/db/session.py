"""SQLAlchemy session factory for FastAPI dependency injection."""

import os
from collections.abc import Generator
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

_server_dir = Path(__file__).resolve().parent.parent
_sqlite_path = _server_dir / "data" / "dev.sqlite"

_DEV_SQLITE = os.getenv("DEV_USE_SQLITE", "").strip().lower() in ("1", "true", "yes")


def is_sqlite_mode() -> bool:
    return _DEV_SQLITE or DATABASE_URL.startswith("sqlite")


if _DEV_SQLITE:
    _sqlite_path.parent.mkdir(parents=True, exist_ok=True)
    DATABASE_URL = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{_sqlite_path.as_posix()}",
    )
else:
    DATABASE_URL = os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg2://postgres:postgres@localhost:5432/lms_prototype_db",
    )

_engine_kwargs: dict = {"pool_pre_ping": True}
if DATABASE_URL.startswith("sqlite"):
    _engine_kwargs["connect_args"] = {"check_same_thread": False}

engine = create_engine(DATABASE_URL, **_engine_kwargs)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)


def get_db() -> Generator[Session, None, None]:
    from server.core.database_health import require_database

    require_database()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
