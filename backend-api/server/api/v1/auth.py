"""
Authentication — Employee ID login backed by PostgreSQL.
"""

from __future__ import annotations

import secrets
import hashlib
from typing import Final

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from server.core.dependencies import DbSession
from server.core.security import create_access_token
from server.models.user import User, UserRole
from server.schemas.auth import LoginRequest, RegisterRequest, RegisterResponse, TokenResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def _verify_password(plain: str, hashed: str) -> bool:
    return secrets.compare_digest(_hash_password(plain), hashed)


@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new employee account",
)
def register(payload: RegisterRequest, db: DbSession) -> RegisterResponse:
    employee_id = payload.employee_id.strip().upper()
    existing_user = db.scalar(select(User).where(User.employee_id == employee_id))

    if existing_user is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Employee ID is already registered",
        )

    site_id = 1 if payload.role == UserRole.TRAINEE else None
    email_slug = employee_id.lower().replace("-", ".")
    
    chosen_password = (
        payload.password.strip()
        if payload.password
        else f"{employee_id}@LMS"
    )

    user = User(
        employee_id=employee_id,
        email=f"{email_slug}@lms.local",
        full_name=payload.full_name.strip(),
        role=payload.role,
        site_id=site_id,
        password_hash=_hash_password(chosen_password),
    )
    
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Error registering user (email or employee ID might conflict).",
        )
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while saving account.",
        )

    db.refresh(user)

    return RegisterResponse(
        employee_id=employee_id,
        full_name=user.full_name,
        role=user.role,
        message="Registration successful. Sign in with your Employee ID and password.",
        initial_password_hint="your chosen password" if payload.password else chosen_password,
    )


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Authenticate with Employee ID and password",
)
def login(payload: LoginRequest, db: DbSession) -> TokenResponse:
    employee_id = payload.employee_id.strip().upper()
    user = db.scalar(select(User).where(User.employee_id == employee_id))

    if user is None or not _verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid employee ID or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(
        subject=user.id,
        role=user.role.value,
        name=user.full_name,
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user_id=user.id,
        name=user.full_name,
        role=user.role,
    )
