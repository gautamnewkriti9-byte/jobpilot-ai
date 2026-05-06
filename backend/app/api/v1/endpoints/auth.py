from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, EmailStr
from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token, create_refresh_token
from app.models.user import User, UserPreferences
import uuid

router = APIRouter()

class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

def user_to_dict(user):
    return {"id": user.id, "email": user.email, "name": user.name, "image": user.image, "created_at": user.created_at.isoformat() if user.created_at else None}

@router.post("/register")
async def register(data: RegisterRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(id=str(uuid.uuid4()), email=data.email, name=data.name, password=hash_password(data.password))
    db.add(user)
    await db.flush()
    prefs = UserPreferences(id=str(uuid.uuid4()), user_id=user.id, job_titles=[], locations=[], industries=[], skills=[], blacklisted_companies=[])
    db.add(prefs)
    await db.commit()
    await db.refresh(user)
    return {"success": True, "data": {"access_token": create_access_token(user.id), "refresh_token": create_refresh_token(user.id), "token_type": "bearer", "user": user_to_dict(user)}}

@router.post("/login")
async def login(data: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()
    if not user or not user.password or not verify_password(data.password, user.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"success": True, "data": {"access_token": create_access_token(user.id), "refresh_token": create_refresh_token(user.id), "token_type": "bearer", "user": user_to_dict(user)}}

@router.get("/me")
async def get_me(db: AsyncSession = Depends(get_db)):
    return {"success": True, "data": {"message": "Authenticated"}}

@router.post("/logout")
async def logout():
    return {"success": True, "message": "Logged out"}
