from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from datetime import datetime, timedelta, timezone
from collections import defaultdict
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.job import Application, Job, JobMatch

router = APIRouter()

@router.get("/dashboard")
async def dashboard(current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    total_r = await db.execute(select(func.count(Application.id)).where(Application.user_id == current_user.id))
    total = total_r.scalar() or 0
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    week_r = await db.execute(select(func.count(Application.id)).where(Application.user_id == current_user.id, Application.created_at >= week_ago))
    this_week = week_r.scalar() or 0
    status_r = await db.execute(select(Application.status, func.count(Application.id).label("cnt")).where(Application.user_id == current_user.id).group_by(Application.status))
    status_map = {r.status: r.cnt for r in status_r.all()}
    applied = status_map.get("APPLIED", 0)
    responded = sum(status_map.get(s, 0) for s in ["SCREENING", "INTERVIEW", "TECHNICAL", "OFFER"])
    interviews = sum(status_map.get(s, 0) for s in ["INTERVIEW", "TECHNICAL"])
    offers = status_map.get("OFFER", 0)
    avg_r = await db.execute(select(func.avg(JobMatch.overall_score)).where(JobMatch.user_id == current_user.id))
    avg_score = avg_r.scalar()
    by_status = [{"status": s, "count": c, "percentage": round(c/max(total,1)*100,1)} for s,c in status_map.items()]
    return {"success": True, "data": {"total_applications": total, "applications_this_week": this_week, "response_rate": round(responded/max(applied,1)*100,1), "interview_rate": round(interviews/max(applied,1)*100,1), "offer_rate": round(offers/max(applied,1)*100,1), "saved_jobs": status_map.get("SAVED", 0), "active_searches": 0, "avg_match_score": round(float(avg_score),1) if avg_score else 0, "applications_by_status": by_status, "applications_by_source": [], "weekly_applications": [], "top_skills_matched": []}}
