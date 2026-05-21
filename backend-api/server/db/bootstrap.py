"""Create SQLite schema and seed dev accounts when using DEV_USE_SQLITE."""

from __future__ import annotations

import hashlib
import logging

from sqlalchemy import select
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from server.core.database_health import probe_database, set_db_ready
from server.db.base import Base
from server.db.session import is_sqlite_mode
from server.models import Company, Site, User, UserRole

logger = logging.getLogger(__name__)

DEV_ACCOUNTS = (
    ("EMP-4001", "Trainee@123", "Demo Trainee", UserRole.TRAINEE),
    ("EMP-3001", "Trainer@123", "Demo Trainer", UserRole.TRAINER),
)


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def _seed_dev_accounts(session: Session) -> None:
    if session.scalar(select(User.id).limit(1)) is not None:
        return

    if session.get(Site, 1) is None:
        session.add(Site(id=1, name="Default Site"))
    if session.get(Company, 1) is None:
        session.add(Company(id=1, name="Default Company"))
    session.flush()

    for employee_id, password, full_name, role in DEV_ACCOUNTS:
        slug = employee_id.lower().replace("-", ".")
        session.add(
            User(
                employee_id=employee_id,
                email=f"{slug}@lms.local",
                password_hash=_hash_password(password),
                full_name=full_name,
                role=role,
                site_id=1 if role == UserRole.TRAINEE else None,
                company_id=1 if role == UserRole.TRAINEE else None,
            )
        )

    session.commit()
    logger.info("Seeded dev accounts: %s", ", ".join(a[0] for a in DEV_ACCOUNTS))


def initialize_database(engine: Engine) -> bool:
    if not probe_database(engine):
        set_db_ready(False)
        return False

    if is_sqlite_mode():
        import server.models  # noqa: F401 — register all tables on Base.metadata

        Base.metadata.create_all(bind=engine)
        with Session(engine) as session:
            _seed_dev_accounts(session)
        logger.info("SQLite dev database ready (DEV_USE_SQLITE=1)")

    set_db_ready(True)
    return True
