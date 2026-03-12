from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional
from datetime import datetime
from uuid import UUID
from app.models.user import UserRole


class UserBase(BaseModel):
    email:      EmailStr
    first_name: str
    last_name:  str
    department: Optional[str] = None


class UserRegister(UserBase):
    password: str
    role:     UserRole = UserRole.trainee

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserCreate(UserBase):
    password: str
    role:     UserRole = UserRole.trainee


class UserUpdate(BaseModel):
    first_name: Optional[str]  = None
    last_name:  Optional[str]  = None
    department: Optional[str]  = None
    is_active:  Optional[bool] = None


class ChangePassword(BaseModel):
    current_password: str
    new_password:     str

    @field_validator("new_password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserResponse(UserBase):
    id:         UUID
    role:       UserRole
    is_active:  bool
    avatar_url: Optional[str] = None
    full_name:  str
    created_at: datetime

    model_config = {"from_attributes": True}


class UserListResponse(BaseModel):
    users: list[UserResponse]
    total: int


class LoginRequest(BaseModel):
    email:    EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token:  str
    refresh_token: str
    token_type:    str = "bearer"
    user:          UserResponse


class RefreshRequest(BaseModel):
    refresh_token: str


class AccessTokenResponse(BaseModel):
    access_token: str
    token_type:   str = "bearer"


class MessageResponse(BaseModel):
    message: str