from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from pydantic import BaseModel
import os, uuid
from pathlib import Path
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.core.config import settings
from app.models.job import Resume

router = APIRouter()

def resume_dict(r):
    return {"id": r.id, "user_id": r.user_id, "name": r.name, "original_name": r.original_name, "file_url": r.file_url, "file_size": r.file_size, "mime_type": r.mime_type, "is_default": r.is_default, "parsed_data": r.parsed_data, "skills": r.skills or [], "experience": r.experience or [], "education": r.education or [], "summary": r.summary, "keywords": r.keywords or [], "ats_score": r.ats_score, "created_at": r.created_at.isoformat() if r.created_at else None, "updated_at": r.updated_at.isoformat() if r.updated_at else None}

@router.post("/upload")
async def upload(file: UploadFile = File(...), name: str = Form(...), current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    content = await file.read()
    if len(content) > settings.MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large")
    ext = Path(file.filename).suffix
    filename = f"{uuid.uuid4()}{ext}"
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    file_path = os.path.join(settings.UPLOAD_DIR, filename)
    with open(file_path, "wb") as f:
        f.write(content)
    existing_r = await db.execute(select(Resume).where(Resume.user_id == current_user.id))
    is_first = not existing_r.scalars().all()
    resume = Resume(id=str(uuid.uuid4()), user_id=current_user.id, name=name, original_name=file.filename, file_url=f"/uploads/{filename}", file_size=len(content), mime_type=file.content_type or "application/pdf", is_default=is_first, skills=[], experience=[], education=[], keywords=[])
    db.add(resume)
    await db.commit()
    await db.refresh(resume)
    return {"success": True, "data": resume_dict(resume), "message": "Uploaded!"}

@router.get("")
async def list_resumes(current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Resume).where(Resume.user_id == current_user.id))
    return {"success": True, "data": [resume_dict(r) for r in result.scalars().all()]}

@router.get("/{rid}")
async def get_resume(rid: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Resume).where(Resume.id == rid, Resume.user_id == current_user.id))
    r = result.scalar_one_or_none()
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    return {"success": True, "data": resume_dict(r)}

@router.delete("/{rid}")
async def delete_resume(rid: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Resume).where(Resume.id == rid, Resume.user_id == current_user.id))
    r = result.scalar_one_or_none()
    if r:
        await db.delete(r)
        await db.commit()
    return {"success": True, "message": "Deleted"}

@router.patch("/{rid}/default")
async def set_default(rid: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    await db.execute(update(Resume).where(Resume.user_id == current_user.id).values(is_default=False))
    result = await db.execute(select(Resume).where(Resume.id == rid, Resume.user_id == current_user.id))
    r = result.scalar_one_or_none()
    if r:
        r.is_default = True
        await db.commit()
    return {"success": True, "message": "Default updated"}

@router.post("/{rid}/parse")
async def parse_resume(rid: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Resume).where(Resume.id == rid, Resume.user_id == current_user.id))
    r = result.scalar_one_or_none()
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    r.parsed_data = {"name": current_user.name, "skills": ["JavaScript", "React", "Node.js", "TypeScript", "Python"], "summary": "Experienced software engineer."}
    r.skills = ["JavaScript", "React", "Node.js", "TypeScript", "Python"]
    r.keywords = ["engineer", "developer", "frontend", "backend"]
    await db.commit()
    return {"success": True, "data": resume_dict(r)}

@router.post("/{rid}/analyze")
async def analyze_resume(rid: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Resume).where(Resume.id == rid, Resume.user_id == current_user.id))
    r = result.scalar_one_or_none()
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    r.ats_score = 82.0
    r.keywords = ["Financial Analysis", "Variance Analysis", "Excel", "Tableau", "Power BI", "Python", "KPI Tracking", "MIS Reporting", "Audit", "Compliance", "Stakeholder Management", "CRM"]
    r.skills = ["Financial Analysis", "Variance Analysis", "Excel", "Tableau", "Power BI", "Python", "SPSS", "KYC", "Regulatory Compliance", "MIS Reporting", "KPI Tracking", "CRM", "Stakeholder Management", "Audit"]
    r.summary = "Finance, analytics, and consulting professional with experience in financial analysis, data visualisation, audit, compliance, client servicing, and business process improvement. Pursuing MBA in General Management at Amity Business School (CGPA 9.13)."
    r.experience = [{"title": "Finance Intern", "company": "Sriram & Associates", "location": "Bangalore", "start_date": "May 2025", "end_date": None, "current": True, "description": "Executed end-to-end audit and financial analysis across 5+ client accounts."}, {"title": "Financial Analyst", "company": "Audit Partnership", "location": "UK/Kathmandu", "start_date": "Aug 2024", "end_date": "Oct 2024", "current": False, "description": "Conducted financial recovery analysis and reconciliation for retail clients."}, {"title": "Client Manager", "company": "CoPenned", "location": "Lalitpur, Nepal", "start_date": "Jan 2024", "end_date": "Aug 2024", "current": False, "description": "Managed end-to-end client lifecycle achieving 90%+ retention."}]
    r.education = [{"degree": "MBA - General Management", "institution": "Amity Business School", "end_date": "2026", "gpa": "9.13/10"}, {"degree": "BBA", "institution": "Prime College, Tribhuvan University", "end_date": "2023", "gpa": "3.87/4.0"}]
    await db.commit()
    return {"success": True, "data": {**resume_dict(r), "analysis": {"ats_score": 78, "strengths": ["Strong skills", "Good experience"], "suggestions": ["Add more metrics"]}}}

@router.post("/tailor")
async def tailor(current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    return {"success": True, "data": {"content": "Tailored resume content", "changes": [], "match_score": 85}}
