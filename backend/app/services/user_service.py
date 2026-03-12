from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from fastapi import HTTPException, status
from app.models.user import User, UserRole
from app.schemas.user import UserCreate, UserUpdate
from app.core.security import hash_password, verify_password


class UserService:

    @staticmethod
    async def get_all(db: AsyncSession, role: UserRole | None = None,
                      skip: int = 0, limit: int = 50):
        query = select(User)
        if role:
            query = query.where(User.role == role)
        query = query.offset(skip).limit(limit).order_by(User.created_at.desc())
        users = (await db.execute(query)).scalars().all()
        cq    = select(func.count(User.id))
        if role:
            cq = cq.where(User.role == role)
        total = (await db.execute(cq)).scalar()
        return users, total

    @staticmethod
    async def get_by_id(user_id: UUID, db: AsyncSession) -> User:
        user = (await db.execute(
            select(User).where(User.id == user_id)
        )).scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                                detail="User not found")
        return user

    @staticmethod
    async def create(data: UserCreate, db: AsyncSession) -> User:
        if (await db.execute(
            select(User).where(User.email == data.email)
        )).scalar_one_or_none():
            raise HTTPException(status_code=400, detail="Email already registered")
        user = User(
            email=data.email,
            password_hash=hash_password(data.password),
            first_name=data.first_name,
            last_name=data.last_name,
            role=data.role,
            department=data.department,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        return user

    @staticmethod
    async def update(user_id: UUID, data: UserUpdate, db: AsyncSession) -> User:
        user = await UserService.get_by_id(user_id, db)
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(user, field, value)
        await db.commit()
        await db.refresh(user)
        return user

    @staticmethod
    async def deactivate(user_id: UUID, db: AsyncSession) -> User:
        user = await UserService.get_by_id(user_id, db)
        user.is_active = False
        await db.commit()
        await db.refresh(user)
        return user

    @staticmethod
    async def change_password(
        user: User, current: str, new_pw: str, db: AsyncSession
    ) -> None:
        if not verify_password(current, user.password_hash):
            raise HTTPException(status_code=400,
                                detail="Current password is incorrect")
        user.password_hash = hash_password(new_pw)
        await db.commit()