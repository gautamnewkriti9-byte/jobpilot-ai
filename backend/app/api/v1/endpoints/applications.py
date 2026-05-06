from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.job import Application, Job, JobMatch
import uuid

router = APIRouter()

class AppCreate(BaseModel):
    job_id: str
    status: str = "SAVED"
    notes: Optional[str] = None

class AppUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None

def app_dict(a, job=None):
    d = {"id": a.id, "user_id": a.user_id, "job_id": a.job_id, "status": a.status, "applied_at": a.applied_at.isoformat() if a.applied_at else None, "notes": a.notes, "auto_fill_status": a.auto_fill_status, "created_at": a.created_at.isoformat() if a.created_at else None, "updated_at": a.updated_at.isoformat() if a.updated_at else None}
    if job:
        d["job"] = {"id": job.id, "title": job.title, "company": job.company, "location": job.location, "location_type": job.location_type, "source": job.source, "source_url": job.source_url, "salary_min": job.salary_min, "salary_max": job.salary_max, "currency": job.currency, "skills": job.skills or []}
    return d

@router.get("")
async def list_apps(status: Optional[str] = None, page: int = 1, limit: int = 50, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    stmt = select(Application).where(Application.user_id == current_user.id).order_by(desc(Application.updated_at))
    if status:
        stmt = stmt.where(Application.status == status)
    count_r = await db.execute(select(func.count()).select_from(stmt.subquery()))
    total = count_r.scalar() or 0
    result = await db.execute(stmt.offset((page-1)*limit).limit(limit))
    apps = result.scalars().all()
    job_ids = [a.job_id for a in apps]
    jobs_r = await db.execute(select(Job).where(Job.id.in_(job_ids)))
    jobs_by_id = {j.id: j for j in jobs_r.scalars().all()}
    matches_r = await db.execute(select(JobMatch).where(JobMatch.job_id.in_(job_ids), JobMatch.user_id == current_user.id))
    scores = {m.job_id: m.overall_score for m in matches_r.scalars().all()}
    data = []
    for a in apps:
        job = jobs_by_id.get(a.job_id)
        d = app_dict(a, job)
        if job and scores.get(job.id):
            d["job"]["match_score"] = round(scores[job.id], 1)
        data.append(d)
    return {"success": True, "data": {"data": data, "total": total, "page": page, "limit": limit}}

@router.post("")
async def create_app(data: AppCreate, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(Application).where(Application.job_id == data.job_id, Application.user_id == current_user.id))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Application already exists")
    app = Application(id=str(uuid.uuid4()), user_id=current_user.id, job_id=data.job_id, status=data.status, notes=data.notes, applied_at=datetime.now(timezone.utc) if data.status == "APPLIED" else None)
    db.add(app)
    await db.commit()
    return {"success": True, "data": app_dict(app)}

@router.patch("/{app_id}/status")
async def update_status(app_id: str, data: AppUpdate, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Application).where(Application.id == app_id, Application.user_id == current_user.id))
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Not found")
    if data.status:
        app.status = data.status
        if data.status == "APPLIED" and not app.applied_at:
            app.applied_at = datetime.now(timezone.utc)
    await db.commit()
    return {"success": True, "data": {"id": app.id, "status": app.status}}

@router.patch("/{app_id}")
async def update_app(app_id: str, data: AppUpdate, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Application).where(Application.id == app_id, Application.user_id == current_user.id))
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Not found")
    if data.status:
        app.status = data.status
    if data.notes is not None:
        app.notes = data.notes
    await db.commit()
    return {"success": True, "data": app_dict(app)}

@router.delete("/{app_id}")
async def delete_app(app_id: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Application).where(Application.id == app_id, Application.user_id == current_user.id))
    app = result.scalar_one_or_none()
    if app:
        await db.delete(app)
        await db.commit()
    return {"success": True, "message": "Deleted"}

@router.post("/{app_id}/autofill")
async def autofill(app_id: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Application).where(Application.id == app_id, Application.user_id == current_user.id))
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Not found")
    app.auto_fill_status = "PENDING"
    await db.commit()
    return {"success": True, "data": {"auto_fill_status": "PENDING"}, "message": "Auto-fill queued!"}
