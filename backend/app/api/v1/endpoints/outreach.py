from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
from app.core.database import get_db
from app.core.security import get_current_active_user
from app.models.job import OutreachMessage
import uuid

router = APIRouter()

class GenerateRequest(BaseModel):
    recipient_name: str
    recipient_title: Optional[str] = None
    company: str
    platform: str = "LinkedIn"
    job_title: Optional[str] = None
    tone: str = "professional"

def msg_dict(m):
    return {"id": m.id, "recipient_name": m.recipient_name, "recipient_title": m.recipient_title, "company": m.company, "platform": m.platform, "subject": m.subject, "content": m.content, "tone": m.tone, "is_sent": m.is_sent, "sent_at": m.sent_at.isoformat() if m.sent_at else None, "created_at": m.created_at.isoformat() if m.created_at else None}

@router.post("/generate")
async def generate(data: GenerateRequest, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    role = f" for the {data.job_title} role" if data.job_title else ""
    if data.platform == "Email":
        subject = f"Exploring {data.job_title or 'Engineering'} opportunities at {data.company}"
        content = f"""Hi {data.recipient_name},

I came across your profile while researching {data.company} and was impressed by the impact your team is making.

I am a software engineer with strong experience in full-stack development{role}. My background in building scalable systems feels well-aligned with what {data.company} is doing.

Would you be open to a quick 15-minute call to share insights about the team? I would love to learn from your experience.

Thanks for your time,
{current_user.name or "Candidate"}"""
    else:
        subject = None
        content = f"Hi {data.recipient_name} — I admire the work {data.company} is doing and my background{role} feels like a strong fit. Would love to connect and learn more about your team! — {current_user.name or 'Candidate'}"
    msg = OutreachMessage(id=str(uuid.uuid4()), user_id=current_user.id, recipient_name=data.recipient_name, recipient_title=data.recipient_title, company=data.company, platform=data.platform, subject=subject, content=content, tone=data.tone)
    db.add(msg)
    await db.commit()
    await db.refresh(msg)
    return {"success": True, "data": msg_dict(msg)}

@router.get("")
async def list_msgs(current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(OutreachMessage).where(OutreachMessage.user_id == current_user.id).order_by(desc(OutreachMessage.created_at)))
    return {"success": True, "data": {"data": [msg_dict(m) for m in result.scalars().all()]}}

@router.patch("/{mid}/sent")
async def mark_sent(mid: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(OutreachMessage).where(OutreachMessage.id == mid, OutreachMessage.user_id == current_user.id))
    msg = result.scalar_one_or_none()
    if not msg:
        raise HTTPException(status_code=404, detail="Not found")
    msg.is_sent = True
    msg.sent_at = datetime.now(timezone.utc)
    await db.commit()
    return {"success": True, "data": msg_dict(msg)}

@router.delete("/{mid}")
async def delete(mid: str, current_user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(OutreachMessage).where(OutreachMessage.id == mid, OutreachMessage.user_id == current_user.id))
    msg = result.scalar_one_or_none()
    if msg:
        await db.delete(msg)
        await db.commit()
    return {"success": True, "message": "Deleted"}
