import json
import logging
from typing import List, Dict, Optional
from openai import AsyncOpenAI
from app.core.config import settings

logger = logging.getLogger(__name__)
client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY, base_url="https://api.groq.com/openai/v1")

async def generate_cover_letter(user_name, job_title, company, job_description, resume_summary, skills, experience, tone="professional", custom_instructions=None):
    try:
        prompt = f"""Write a compelling {tone} cover letter for {user_name} applying for {job_title} at {company}.

Candidate skills: {", ".join(skills[:10])}
Summary: {resume_summary[:300]}
Job description: {job_description[:800]}
{"Instructions: " + custom_instructions if custom_instructions else ""}

Write 3-4 paragraphs, 250-300 words. Be specific and professional. No placeholders.
Return ONLY JSON: {{"content": "full cover letter text"}}"""

        resp = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7,
            max_tokens=800,
        )
        text = resp.choices[0].message.content.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text)
    except Exception as e:
        logger.error(f"Cover letter error: {e}")
        return {"content": f"""Dear Hiring Manager,

I am excited to apply for the {job_title} position at {company}. With my background in {", ".join(skills[:3])}, I am confident I can make an immediate contribution to your team.

My experience includes financial analysis, stakeholder management, and data-driven decision making. I have consistently delivered results through strong analytical skills and attention to detail.

I would welcome the opportunity to discuss how my skills align with your needs.

Best regards,
{user_name}"""}

async def generate_outreach_message(sender_name, recipient_name, recipient_title, company, platform, job_title, tone, skills, summary):
    try:
        prompt = f"""Write a {tone} {platform} outreach message from {sender_name} to {recipient_name} ({recipient_title}) at {company}.
{"Target role: " + job_title if job_title else ""}
Sender skills: {", ".join(skills[:8])}
Keep it concise and professional. {"Under 300 chars for LinkedIn." if platform == "LinkedIn" else "150-200 words for email."}
Return ONLY JSON: {{"content": "message text", "subject": "email subject or null"}}"""

        resp = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7,
            max_tokens=400,
        )
        text = resp.choices[0].message.content.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text)
    except Exception as e:
        logger.error(f"Outreach error: {e}")
        role = f" for the {job_title} role" if job_title else ""
        if platform == "Email":
            return {"subject": f"Exploring opportunities at {company}", "content": f"Hi {recipient_name},\n\nI came across {company} and was impressed by your work. As a finance and analytics professional{role}, I believe my skills in {', '.join(skills[:3])} would be a great fit.\n\nWould you be open to a quick 15-minute call?\n\nBest,\n{sender_name}"}
        return {"subject": None, "content": f"Hi {recipient_name}, I admire {company}'s work and my background in {', '.join(skills[:2])}{role} feels well-aligned. Would love to connect! — {sender_name}"}
