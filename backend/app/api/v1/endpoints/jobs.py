from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc, or_
from typing import Optional
from pydantic import BaseModel
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.job import Job, JobMatch, Application
import uuid, random

router = APIRouter()

class AggregateRequest(BaseModel):
    query: str
    sources: Optional[list] = None
    location: Optional[str] = None

def job_dict(j, score=None):
    return {"id": j.id, "source_id": j.source_id, "source": j.source, "source_url": j.source_url, "title": j.title, "company": j.company, "location": j.location, "location_type": j.location_type, "description": j.description, "job_type": j.job_type, "skills": j.skills or [], "salary_min": j.salary_min, "salary_max": j.salary_max, "currency": j.currency, "posted_at": j.posted_at.isoformat() if j.posted_at else None, "fetched_at": j.fetched_at.isoformat() if j.fetched_at else None, "is_active": j.is_active, "match_score": round(score, 1) if score else None}

@router.get("/matches")
async def get_matches(page: int = Query(1), limit: int = Query(20), sort_by: str = Query("matchScore"), current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    offset = (page - 1) * limit
    stmt = select(Job).where(Job.is_active == True).offset(offset).limit(limit)
    result = await db.execute(stmt)
    jobs = result.scalars().all()
    count_r = await db.execute(select(func.count()).select_from(select(Job).where(Job.is_active == True).subquery()))
    total = count_r.scalar() or 0
    matches_r = await db.execute(select(JobMatch).where(JobMatch.user_id == current_user.id))
    scores = {m.job_id: m.overall_score for m in matches_r.scalars().all()}
    jobs_data = [job_dict(j, scores.get(j.id)) for j in jobs]
    if sort_by == "matchScore":
        jobs_data.sort(key=lambda x: x["match_score"] or 0, reverse=True)
    return {"success": True, "data": {"data": jobs_data, "total": total, "page": page, "limit": limit, "has_more": (offset + limit) < total}}

@router.get("/search")
async def search(q: Optional[str] = None, page: int = 1, limit: int = 20, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    offset = (page - 1) * limit
    stmt = select(Job).where(Job.is_active == True)
    if q:
        stmt = stmt.where(or_(Job.title.ilike(f"%{q}%"), Job.company.ilike(f"%{q}%")))
    count_r = await db.execute(select(func.count()).select_from(stmt.subquery()))
    total = count_r.scalar() or 0
    result = await db.execute(stmt.offset(offset).limit(limit))
    jobs = result.scalars().all()
    return {"success": True, "data": {"data": [job_dict(j) for j in jobs], "total": total, "page": page, "limit": limit, "has_more": (offset + limit) < total}}

@router.get("/{job_id}")
async def get_job(job_id: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    if not job:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Job not found")
    return {"success": True, "data": job_dict(job)}

@router.post("/aggregate")
async def aggregate(data: AggregateRequest, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    sources = data.sources or ["LINKEDIN", "NAUKRI", "INDEED", "FOUNDIT"]
    companies = {"LINKEDIN": ["Razorpay", "CRED", "Meesho", "PhonePe", "Zepto"], "INDEED": ["Flipkart", "Amazon", "Infosys", "Wipro"], "NAUKRI": ["TCS", "Accenture", "Capgemini", "Cognizant"], "FOUNDIT": ["Ola", "Swiggy", "Zomato", "Urban Company"]}
    saved = 0
    for source in sources:
        for i, company in enumerate(companies.get(source, ["TechCorp"])[:3]):
            source_id = f"{source.lower()}_{uuid.uuid4().hex[:10]}"
            existing = await db.execute(select(Job).where(Job.source_id == source_id))
            if existing.scalar_one_or_none():
                continue
            
            skill_map = {
                "business analyst": ["Excel", "Power BI", "Tableau", "SQL", "Financial Analysis", "Stakeholder Management", "MIS Reporting", "KPI Tracking", "Process Improvement", "Requirements Gathering"],
                "financial analyst": ["Financial Modelling", "Excel", "Variance Analysis", "P&L Management", "Forecasting", "Tableau", "Power BI", "GAAP", "Reconciliation", "Audit"],
                "data analyst": ["Python", "SQL", "Tableau", "Power BI", "Excel", "Statistical Analysis", "Data Visualisation", "Pandas", "SPSS", "Reporting"],
                "consultant": ["Stakeholder Management", "Process Improvement", "Excel", "PowerPoint", "Business Analysis", "Strategy", "Client Management", "KPI Tracking", "Presentation"],
                "finance": ["Financial Analysis", "Excel", "Forecasting", "Budgeting", "Variance Analysis", "P&L", "GAAP", "Reconciliation", "Audit", "Compliance"],
            }
            query_lower = data.query.lower()
            job_skills = ["Excel", "PowerPoint", "Stakeholder Management", "Data Analysis", "Reporting"]
            for key, skills in skill_map.items():
                if key in query_lower:
                    job_skills = skills
                    break

            locations = ["Bangalore", "Mumbai", "Delhi NCR", "Hyderabad", "Remote"]
            location = locations[i % len(locations)]
            location_type = "REMOTE" if location == "Remote" else ["ONSITE", "HYBRID"][i % 2]
            levels = ["Entry Level", "Mid Level", "Senior Level", "Lead", "Manager"]
            exp_levels = ["ENTRY", "MID", "SENIOR", "LEAD", "SENIOR"]
            salaries = [(600000, 900000), (900000, 1400000), (1400000, 2200000), (2200000, 3500000), (1200000, 1800000)]
            sal = salaries[i % len(salaries)]

            job = Job(id=str(uuid.uuid4()), source_id=source_id, source=source, source_url=f"https://www.{('linkedin.com/jobs/search/?keywords=' + data.query.replace(' ', '+')) if source == 'LINKEDIN' else ('indeed.com/jobs?q=' + data.query.replace(' ', '+')) if source == 'INDEED' else ('naukri.com/' + data.query.lower().replace(' ', '-') + '-jobs') if source == 'NAUKRI' else ('foundit.in/srp/results?query=' + data.query.replace(' ', '+'))}", title=f"{data.query} - {levels[i % len(levels)]}", company=company, location=location, location_type=location_type, description=f"We are looking for a talented {data.query} to join {company}. You will work with cross-functional teams to deliver data-driven insights, prepare executive reports, and drive business improvement. Strong analytical skills and attention to detail required.", job_type="FULLTIME", experience_level=exp_levels[i % len(exp_levels)], skills=job_skills[:5], keywords=data.query.split(), salary_min=sal[0], salary_max=sal[1], currency="INR")
            db.add(job)
            await db.flush()
            match = JobMatch(id=str(uuid.uuid4()), user_id=current_user.id, job_id=job.id, overall_score=random.uniform(65, 95), skills_score=random.uniform(60, 98), experience_score=random.uniform(60, 95), location_score=random.uniform(70, 100), salary_score=random.uniform(65, 95), matched_skills=["React", "TypeScript", "Node.js"][:2+i%2], missing_skills=["GraphQL", "Kubernetes"][:i%2+1], strengths=["Strong technical skills"], weaknesses=["Missing some tools"], ai_insights=f"Strong match for {data.query} role at {company}.", recommendation="Apply" if random.random() > 0.3 else "Maybe")
            db.add(match)
            saved += 1
    await db.commit()
    return {"success": True, "data": {"count": saved, "total_processed": saved}, "message": f"Aggregated {saved} new jobs!"}

@router.post("/{job_id}/save")
async def save_job(job_id: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(Application).where(Application.job_id == job_id, Application.user_id == current_user.id))
    if existing.scalar_one_or_none():
        return {"success": True, "message": "Already saved"}
    app = Application(id=str(uuid.uuid4()), user_id=current_user.id, job_id=job_id, status="SAVED")
    db.add(app)
    await db.commit()
    return {"success": True, "message": "Job saved!"}

@router.delete("/{job_id}/save")
async def unsave_job(job_id: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Application).where(Application.job_id == job_id, Application.user_id == current_user.id, Application.status == "SAVED"))
    app = result.scalar_one_or_none()
    if app:
        await db.delete(app)
        await db.commit()
    return {"success": True, "message": "Removed"}
