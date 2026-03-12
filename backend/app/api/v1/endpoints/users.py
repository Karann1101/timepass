from uuid import UUID
from fastapi import APIRouter, Depends, Query, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.dependencies import get_db, get_current_user, get_current_admin
from app.schemas.user import (
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    ChangePassword, MessageResponse,
)
from app.services.user_service import UserService
from app.models.user import User, UserRole

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=UserListResponse)
async def list_users(
    role:  UserRole | None = Query(None),
    skip:  int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    _:     User = Depends(get_current_admin),
    db:    AsyncSession = Depends(get_db),
):
    users, total = await UserService.get_all(db, role=role, skip=skip, limit=limit)
    return {"users": users, "total": total}


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    data: UserCreate,
    _:    User = Depends(get_current_admin),
    db:   AsyncSession = Depends(get_db),
):
    return await UserService.create(data, db)


@router.get("/me", response_model=UserResponse)
async def get_my_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id:      UUID,
    current_user: User = Depends(get_current_user),
    db:           AsyncSession = Depends(get_db),
):
    if current_user.role != UserRole.admin and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    return await UserService.get_by_id(user_id, db)


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id:      UUID,
    data:         UserUpdate,
    current_user: User = Depends(get_current_user),
    db:           AsyncSession = Depends(get_db),
):
    if current_user.role != UserRole.admin and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    return await UserService.update(user_id, data, db)


@router.delete("/{user_id}", response_model=MessageResponse)
async def deactivate_user(
    user_id: UUID,
    _:       User = Depends(get_current_admin),
    db:      AsyncSession = Depends(get_db),
):
    await UserService.deactivate(user_id, db)
    return {"message": "User deactivated successfully"}


@router.post("/me/change-password", response_model=MessageResponse)
async def change_password(
    data:         ChangePassword,
    current_user: User = Depends(get_current_user),
    db:           AsyncSession = Depends(get_db),
):
    await UserService.change_password(
        current_user, data.current_password, data.new_password, db
    )
    return {"message": "Password changed successfully"}