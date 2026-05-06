from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.user import UserPreferences
import uuid

router = APIRouter()

class PrefsUpdate(BaseModel):
    job_titles: Optional[List[str]] = None
    locations: Optional[List[str]] = None
    remote_preference: Optional[str] = None
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    experience_level: Optional[str] = None
    skills: Optional[List[str]] = None
    auto_apply: Optional[bool] = None
    email_notifications: Optional[bool] = None

def prefs_dict(p):
    return {"id": p.id, "job_titles": p.job_titles or [], "locations": p.locations or [], "remote_preference": p.remote_preference, "salary_min": p.salary_min, "salary_max": p.salary_max, "currency": p.currency, "experience_level": p.experience_level, "industries": p.industries or [], "skills": p.skills or [], "auto_apply": p.auto_apply, "email_notifications": p.email_notifications}

@router.get("")
async def get_prefs(current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(UserPreferences).where(UserPreferences.user_id == current_user.id))
    prefs = result.scalar_one_or_none()
    if not prefs:
        prefs = UserPreferences(id=str(uuid.uuid4()), user_id=current_user.id, job_titles=[], locations=[], industries=[], skills=[], blacklisted_companies=[])
        db.add(prefs)
        await db.commit()
        await db.refresh(prefs)
    return {"success": True, "data": prefs_dict(prefs)}

@router.patch("")
async def update_prefs(data: PrefsUpdate, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(UserPreferences).where(UserPreferences.user_id == current_user.id))
    prefs = result.scalar_one_or_none()
    if not prefs:
        prefs = UserPreferences(id=str(uuid.uuid4()), user_id=current_user.id)
        db.add(prefs)
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(prefs, field, value)
    await db.commit()
    await db.refresh(prefs)
    return {"success": True, "data": prefs_dict(prefs), "message": "Saved!"}
