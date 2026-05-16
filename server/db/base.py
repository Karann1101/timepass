"""Shared SQLAlchemy declarative base for FastAPI + Alembic."""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Application-wide ORM base. Import metadata via ``Base.metadata`` in Alembic env."""

    pass
