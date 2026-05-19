"""
Local/cloud file storage and signed URL generation for content assets.

Trainees must never receive permanent raw file paths — use generate_signed_url.
"""

from __future__ import annotations

import hashlib
import hmac
import os
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from server.core.constants import SIGNED_URL_EXPIRY_SECONDS

_STORAGE_ROOT = Path(
    os.getenv("CONTENT_STORAGE_PATH", "uploads/content")
).resolve()
_SIGNING_SECRET = os.getenv("CONTENT_SIGNING_SECRET", "change-me-in-production")


def ensure_storage_root() -> Path:
    """Create upload directory if missing."""
    _STORAGE_ROOT.mkdir(parents=True, exist_ok=True)
    return _STORAGE_ROOT


async def save_upload(file: UploadFile, *, file_type: str) -> tuple[str, float]:
    """
    Persist multipart upload to disk; returns (storage_path, size_mb).

    Storage path is relative under CONTENT_STORAGE_PATH for DB persistence.
    """
    root = ensure_storage_root()
    ext = Path(file.filename or "asset").suffix or f".{file_type}"
    object_name = f"{uuid.uuid4().hex}{ext}"
    dest = root / object_name

    size_bytes = 0
    chunk_size = 1024 * 1024
    try:
        with dest.open("wb") as out:
            while True:
                chunk = await file.read(chunk_size)
                if not chunk:
                    break
                size_bytes += len(chunk)
                out.write(chunk)
    except OSError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to store uploaded file",
        ) from exc

    size_mb = round(size_bytes / (1024 * 1024), 2)
    relative = f"content/{object_name}"
    return relative, size_mb


def generate_signed_url(storage_path: str, *, expires_in: int | None = None) -> str:
    """
    Build a time-limited signed URL for trainee delivery (2hr default).

    Does not expose the raw storage path without a valid signature.
    """
    ttl = expires_in or SIGNED_URL_EXPIRY_SECONDS
    expires_at = int((datetime.now(timezone.utc) + timedelta(seconds=ttl)).timestamp())
    payload = f"{storage_path}:{expires_at}"
    signature = hmac.new(
        _SIGNING_SECRET.encode(),
        payload.encode(),
        hashlib.sha256,
    ).hexdigest()
    base = os.getenv("CONTENT_PUBLIC_BASE_URL", "http://localhost:8000/api/content/files")
    return f"{base}?path={storage_path}&expires={expires_at}&sig={signature}"


def resolve_signed_url(path: str, expires: int, sig: str) -> Path | None:
    """Validate signature and return filesystem path for streaming (internal use)."""
    payload = f"{path}:{expires}"
    expected = hmac.new(
        _SIGNING_SECRET.encode(),
        payload.encode(),
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(expected, sig):
        return None
    if expires < int(datetime.now(timezone.utc).timestamp()):
        return None
    full = (_STORAGE_ROOT.parent / path).resolve()
    if full.is_file():
        return full
    candidate = (_STORAGE_ROOT / Path(path).name).resolve()
    return candidate if candidate.is_file() else None
