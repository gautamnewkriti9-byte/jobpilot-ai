from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from pydantic import BaseModel
from typing import Optional
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.job import CoverLetter, Job, Resume
import uuid

router = APIRouter()

class GenerateRequest(BaseModel):
    job_id: Optional[str] = None
    tone: str = "professional"
    job_description: Optional[str] = None
    custom_instructions: Optional[str] = None

class UpdateRequest(BaseModel):
    content: str

def letter_dict(l):
    return {"id": l.id, "user_id": l.user_id, "job_id": l.job_id, "title": l.title, "content": l.content, "tone": l.tone, "version": l.version, "is_favorite": l.is_favorite, "created_at": l.created_at.isoformat() if l.created_at else None}

@router.post("/generate")
async def generate(data: GenerateRequest, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    job_title, company, job_desc = "Business Analyst", "your company", data.job_description or ""
    
    if data.job_id:
        job_r = await db.execute(select(Job).where(Job.id == data.job_id))
        job = job_r.scalar_one_or_none()
        if job:
            job_title, company, job_desc = job.title, job.company, job.description

    resume_r = await db.execute(select(Resume).where(Resume.user_id == current_user.id, Resume.is_default == True))
    resume = resume_r.scalar_one_or_none()
    
    if not resume:
        resume_r2 = await db.execute(select(Resume).where(Resume.user_id == current_user.id))
        resume = resume_r2.scalar_one_or_none()

    skills = resume.skills if resume else []
    summary = resume.summary if resume else ""
    experience = resume.experience if resume else []

    try:
        from app.services.ai_service import generate_cover_letter
        result = await generate_cover_letter(
            user_name=current_user.name or "Candidate",
            job_title=job_title,
            company=company,
            job_description=job_desc,
            resume_summary=summary,
            skills=skills,
            experience=experience,
            tone=data.tone,
            custom_instructions=data.custom_instructions,
        )
        content = result["content"]
    except Exception as e:
        content = f"""Dear Hiring Manager,

I am excited to apply for the {job_title} position at {company}. As a finance and analytics professional with expertise in {", ".join(skills[:3]) if skills else "financial analysis, data visualization, and stakeholder management"}, I am confident I would add immediate value to your team.

{summary[:300] if summary else "My background spans financial analysis, audit, compliance, MIS reporting, and client servicing across multiple industries."}

I am particularly drawn to {company} because of the opportunity to apply my analytical skills and drive data-driven decision making. I hold an MBA in General Management from Amity Business School (CGPA 9.13) and have hands-on experience delivering insights to senior stakeholders.

I would welcome the opportunity to discuss how I can contribute to {company}'s continued success.

Best regards,
{current_user.name or "Candidate"}"""

    existing_r = await db.execute(select(CoverLetter).where(CoverLetter.user_id == current_user.id, CoverLetter.job_id == data.job_id))
    version = len(existing_r.scalars().all()) + 1
    title = f"Cover Letter — {job_title} @ {company} v{version}"

    letter = CoverLetter(id=str(uuid.uuid4()), user_id=current_user.id, job_id=data.job_id, title=title, content=content, tone=data.tone, version=version)
    db.add(letter)
    await db.commit()
    await db.refresh(letter)
    return {"success": True, "data": letter_dict(letter)}

@router.get("")
async def list_letters(current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CoverLetter).where(CoverLetter.user_id == current_user.id).order_by(desc(CoverLetter.created_at)))
    return {"success": True, "data": {"data": [letter_dict(l) for l in result.scalars().all()]}}

@router.patch("/{lid}")
async def update(lid: str, data: UpdateRequest, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CoverLetter).where(CoverLetter.id == lid, CoverLetter.user_id == current_user.id))
    letter = result.scalar_one_or_none()
    if not letter:
        raise HTTPException(status_code=404, detail="Not found")
    letter.content = data.content
    await db.commit()
    return {"success": True, "data": letter_dict(letter)}

@router.patch("/{lid}/favorite")
async def toggle_fav(lid: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CoverLetter).where(CoverLetter.id == lid, CoverLetter.user_id == current_user.id))
    letter = result.scalar_one_or_none()
    if not letter:
        raise HTTPException(status_code=404, detail="Not found")
    letter.is_favorite = not letter.is_favorite
    await db.commit()
    return {"success": True, "data": {"is_favorite": letter.is_favorite}}

@router.delete("/{lid}")
async def delete(lid: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CoverLetter).where(CoverLetter.id == lid, CoverLetter.user_id == current_user.id))
    letter = result.scalar_one_or_none()
    if letter:
        await db.delete(letter)
        await db.commit()
    return {"success": True, "message": "Deleted"}
