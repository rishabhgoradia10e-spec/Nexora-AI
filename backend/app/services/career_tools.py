import asyncio
from collections import Counter
from datetime import date, timedelta
import json
import re
import time
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.app.ai.llm_provider import (
    AIProviderError,
    generate_with_fallback,
    get_configured_llm_provider,
    get_configured_llm_providers,
)
from backend.app.models.application import Application
from backend.app.models.career_tools import (
    CoverLetter,
    InterviewPrepSession,
    NotificationRead,
)
from backend.app.models.job import Job, SavedJob
from backend.app.models.resume import JobMatchResult, Resume
from backend.app.schemas.application import APPLICATION_STATUSES
from backend.app.schemas.career_tools import (
    ActivityPoint,
    CareerAnalyticsResponse,
    NotificationItem,
    NotificationsResponse,
    SkillGapItem,
    SkillGapResponse,
    StatusDistributionItem,
)
from backend.app.services.matching import get_user_resume, recompute_matches_for_user

# Verified official documentation references (never fabricated)
OFFICIAL_SKILL_RESOURCES: dict[str, tuple[str, str]] = {
    "python": ("Python Official Documentation", "https://docs.python.org/3/"),
    "typescript": ("TypeScript Handbook", "https://www.typescriptlang.org/docs/"),
    "javascript": ("MDN JavaScript Guide", "https://developer.mozilla.org/en-US/docs/Web/JavaScript"),
    "fastapi": ("FastAPI Documentation", "https://fastapi.tiangolo.com/"),
    "django": ("Django Documentation", "https://docs.djangoproject.com/"),
    "flask": ("Flask Documentation", "https://flask.palletsprojects.com/"),
    "react": ("React Official Docs", "https://react.dev/"),
    "next.js": ("Next.js Documentation", "https://nextjs.org/docs"),
    "node.js": ("Node.js Documentation", "https://nodejs.org/en/docs"),
    "postgresql": ("PostgreSQL Documentation", "https://www.postgresql.org/docs/"),
    "sqlalchemy": ("SQLAlchemy Documentation", "https://docs.sqlalchemy.org/"),
    "alembic": ("Alembic Documentation", "https://alembic.sqlalchemy.org/"),
    "docker": ("Docker Documentation", "https://docs.docker.com/"),
    "kubernetes": ("Kubernetes Documentation", "https://kubernetes.io/docs/"),
    "aws": ("AWS Documentation", "https://docs.aws.amazon.com/"),
    "gcp": ("Google Cloud Documentation", "https://cloud.google.com/docs"),
    "azure": ("Microsoft Azure Documentation", "https://learn.microsoft.com/en-us/azure/"),
    "terraform": ("Terraform Documentation", "https://developer.hashicorp.com/terraform/docs"),
    "git": ("Git Documentation", "https://git-scm.com/doc"),
    "redis": ("Redis Documentation", "https://redis.io/docs/"),
    "graphql": ("GraphQL Documentation", "https://graphql.org/learn/"),
    "pytorch": ("PyTorch Documentation", "https://pytorch.org/docs/stable/index.html"),
    "tensorflow": ("TensorFlow Documentation", "https://www.tensorflow.org/api_docs"),
    "scikit-learn": ("scikit-learn User Guide", "https://scikit-learn.org/stable/user_guide.html"),
    "pandas": ("pandas Documentation", "https://pandas.pydata.org/docs/"),
    "tailwind css": ("Tailwind CSS Documentation", "https://tailwindcss.com/docs"),
    "pytest": ("pytest Documentation", "https://docs.pytest.org/"),
    "playwright": ("Playwright Documentation", "https://playwright.dev/docs/intro"),
}


class AIConfigurationError(Exception):
    """Raised when generative AI is requested without a configured API key."""


class ResourceNotFoundError(Exception):
    """Raised when a requested job, resume, or user-owned record does not exist."""


_USER_GENERATION_LOCKS: dict[str, asyncio.Lock] = {}
_USER_COOLDOWN_UNTIL: dict[str, tuple[float, str]] = {}


def _get_user_lock(user_id: str) -> asyncio.Lock:
    lock = _USER_GENERATION_LOCKS.get(user_id)
    if lock is None:
        lock = asyncio.Lock()
        _USER_GENERATION_LOCKS[user_id] = lock
    return lock


def _check_user_cooldown(user_id: str) -> None:
    entry = _USER_COOLDOWN_UNTIL.get(user_id)
    if not entry:
        return
    until, reason = entry
    remaining = int(until - time.monotonic())
    if remaining > 0:
        raise AIProviderError(
            f"{reason} Please wait {remaining}s before trying again.",
            status_code=429,
            retry_after_seconds=remaining,
        )
    _USER_COOLDOWN_UNTIL.pop(user_id, None)


def _record_user_cooldown(user_id: str, exc: AIProviderError) -> None:
    if exc.status_code != 429:
        return
    wait_seconds = min(max(exc.retry_after_seconds or 30, 15), 120)
    reason = "AI provider quota or rate limit reached."
    _USER_COOLDOWN_UNTIL[user_id] = (time.monotonic() + wait_seconds, reason)


def _resolve_providers():
    primary, primary_name = get_configured_llm_provider()
    if not primary or not primary_name:
        raise AIConfigurationError(
            "AI generation is unavailable because no AI provider API key is configured."
        )
    fallbacks = [
        (prov, name)
        for prov, name in get_configured_llm_providers()
        if name != primary_name
    ]
    return [(primary, primary_name), *fallbacks]


def _compact_text(raw: str, limit: int) -> str:
    return re.sub(r"\s+", " ", raw or "").strip()[:limit]


def _parse_json_object(raw_text: str) -> dict[str, Any]:
    cleaned = raw_text.strip()
    match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", cleaned, flags=re.DOTALL)
    if match:
        cleaned = match.group(1)
    return json.loads(cleaned)


async def generate_cover_letter_for_user(
    db: Session, user_id: str, job_id: str
) -> CoverLetter:
    providers = _resolve_providers()
    _check_user_cooldown(user_id)

    resume = get_user_resume(db, user_id)
    if not resume:
        raise ResourceNotFoundError("Please upload your resume in AI Job Matching first.")

    job = db.scalar(select(Job).where(Job.id == job_id))
    if not job:
        raise ResourceNotFoundError("Selected job listing was not found.")

    skills = resume.custom_skills or resume.extracted_skills or []
    system_instruction = (
        "You are a precise career writing assistant. Write a concise, professional cover letter "
        "using ONLY facts, skills, and experience explicitly present in the candidate's resume. "
        "Do NOT invent qualifications, employers, metrics, or years of experience."
    )
    prompt = (
        f"Candidate Skills: {', '.join(skills[:15])}\n"
        f"Candidate Experience Level: {resume.detected_level}"
        + (f" ({resume.experience_years} years)" if resume.experience_years is not None else "")
        + f"\nCandidate Resume Text:\n{_compact_text(resume.extracted_text, 1800)}\n\n"
        f"Target Role: {job.title}\n"
        f"Company: {job.company}\n"
        f"Location: {job.location}\n"
        f"Job Requirements: {', '.join((job.requirements or [])[:12])}\n"
        f"Job Description:\n{_compact_text(job.description, 1200)}\n\n"
        "Write a concise 3-paragraph cover letter grounded strictly in the resume above."
    )

    async with _get_user_lock(user_id):
        _check_user_cooldown(user_id)
        try:
            content, provider_name = await generate_with_fallback(
                providers=providers,
                prompt=prompt,
                system_instruction=system_instruction,
                temperature=0.3,
                max_tokens=700,
            )
        except AIProviderError as exc:
            _record_user_cooldown(user_id, exc)
            raise

    record = CoverLetter(
        user_id=user_id,
        job_id=job.id,
        job_title=job.title,
        company=job.company,
        content=content,
        provider=provider_name,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def list_cover_letters_for_user(db: Session, user_id: str) -> list[CoverLetter]:
    return list(
        db.scalars(
            select(CoverLetter)
            .where(CoverLetter.user_id == user_id)
            .order_by(CoverLetter.updated_at.desc())
        )
    )


def update_cover_letter_for_user(
    db: Session, user_id: str, cover_letter_id: str, content: str
) -> CoverLetter | None:
    record = db.scalar(
        select(CoverLetter).where(
            CoverLetter.id == cover_letter_id,
            CoverLetter.user_id == user_id,
        )
    )
    if not record:
        return None
    record.content = content.strip()
    db.commit()
    db.refresh(record)
    return record


def delete_cover_letter_for_user(
    db: Session, user_id: str, cover_letter_id: str
) -> bool:
    record = db.scalar(
        select(CoverLetter).where(
            CoverLetter.id == cover_letter_id,
            CoverLetter.user_id == user_id,
        )
    )
    if not record:
        return False
    db.delete(record)
    db.commit()
    return True


async def generate_interview_prep_for_user(
    db: Session, user_id: str, job_id: str
) -> InterviewPrepSession:
    providers = _resolve_providers()
    _check_user_cooldown(user_id)

    resume = get_user_resume(db, user_id)
    if not resume:
        raise ResourceNotFoundError("Please upload your resume in AI Job Matching first.")

    job = db.scalar(select(Job).where(Job.id == job_id))
    if not job:
        raise ResourceNotFoundError("Selected job listing was not found.")

    skills = resume.custom_skills or resume.extracted_skills or []
    system_instruction = (
        "You are a technical and HR interview coach. Return valid JSON ONLY with keys: "
        '"technical_questions" (list of {"question": str, "suggested_answer": str}), '
        '"hr_questions" (list of {"question": str, "suggested_answer": str}), and '
        '"preparation_tips" (list of str). Base suggested answers strictly on the resume provided '
        "and do not invent experience."
    )
    prompt = (
        f"Candidate Skills: {', '.join(skills[:15])}\n"
        f"Resume Text:\n{_compact_text(resume.extracted_text, 1400)}\n\n"
        f"Target Role: {job.title} at {job.company}\n"
        f"Experience Level: {job.experience_level}\n"
        f"Requirements: {', '.join((job.requirements or [])[:12])}\n"
        f"Job Description:\n{_compact_text(job.description, 1000)}\n\n"
        "Generate 3 technical questions, 2 HR/behavioral questions (each with a concise 2-sentence suggested answer), and 3 brief preparation tips in JSON."
    )

    async with _get_user_lock(user_id):
        _check_user_cooldown(user_id)
        try:
            raw, provider_name = await generate_with_fallback(
                providers=providers,
                prompt=prompt,
                system_instruction=system_instruction,
                temperature=0.3,
                max_tokens=800,
                response_mime_type="application/json",
            )
        except AIProviderError as exc:
            _record_user_cooldown(user_id, exc)
            raise

    try:
        parsed = _parse_json_object(raw)
    except (json.JSONDecodeError, ValueError, TypeError) as exc:
        raise AIProviderError(
            "AI provider returned an invalid structured response. Please retry.",
            status_code=502,
        ) from exc

    session = InterviewPrepSession(
        user_id=user_id,
        job_id=job.id,
        job_title=job.title,
        company=job.company,
        technical_questions=parsed.get("technical_questions", []),
        hr_questions=parsed.get("hr_questions", []),
        preparation_tips=parsed.get("preparation_tips", []),
        provider=provider_name,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def list_interview_prep_for_user(
    db: Session, user_id: str
) -> list[InterviewPrepSession]:
    return list(
        db.scalars(
            select(InterviewPrepSession)
            .where(InterviewPrepSession.user_id == user_id)
            .order_by(InterviewPrepSession.updated_at.desc())
        )
    )


def delete_interview_prep_for_user(
    db: Session, user_id: str, session_id: str
) -> bool:
    record = db.scalar(
        select(InterviewPrepSession).where(
            InterviewPrepSession.id == session_id,
            InterviewPrepSession.user_id == user_id,
        )
    )
    if not record:
        return False
    db.delete(record)
    db.commit()
    return True


def get_career_analytics_for_user(
    db: Session, user_id: str
) -> CareerAnalyticsResponse:
    """Calculate real career analytics from PostgreSQL applications, saved jobs, and match results."""
    apps = list(
        db.scalars(select(Application).where(Application.user_id == user_id))
    )
    total_apps = len(apps)
    counts = {st: 0 for st in APPLICATION_STATUSES}
    activity_counter: Counter[str] = Counter()

    for app in apps:
        if app.status in counts:
            counts[app.status] += 1
        act_date = app.application_date or app.created_at.date()
        activity_counter[act_date.isoformat()] += 1

    submitted_apps = sum(
        counts[st] for st in ("Applied", "Assessment", "Interview", "Offer", "Rejected")
    )
    interview_reached = counts["Interview"] + counts["Offer"]
    offer_count = counts["Offer"]

    interview_rate = (
        round((interview_reached / submitted_apps) * 100, 1) if submitted_apps > 0 else 0.0
    )
    offer_rate = (
        round((offer_count / submitted_apps) * 100, 1) if submitted_apps > 0 else 0.0
    )

    status_distribution = [
        StatusDistributionItem(
            status=st,
            count=counts[st],
            percentage=round((counts[st] / total_apps) * 100, 1) if total_apps > 0 else 0.0,
        )
        for st in APPLICATION_STATUSES
    ]

    activity_over_time = [
        ActivityPoint(date=d, count=activity_counter[d])
        for d in sorted(activity_counter.keys())
    ]

    total_saved = db.scalar(
        select(func.count(SavedJob.id)).where(SavedJob.user_id == user_id)
    ) or 0

    avg_score = db.scalar(
        select(func.avg(JobMatchResult.overall_score)).where(
            JobMatchResult.user_id == user_id
        )
    )

    return CareerAnalyticsResponse(
        total_applications=total_apps,
        submitted_applications=submitted_apps,
        interview_count=counts["Interview"],
        offer_count=offer_count,
        interview_conversion_rate=interview_rate,
        offer_conversion_rate=offer_rate,
        total_saved_jobs=total_saved,
        average_match_score=round(float(avg_score), 1) if avg_score is not None else None,
        status_distribution=status_distribution,
        activity_over_time=activity_over_time,
    )


def get_skill_gaps_for_user(db: Session, user_id: str) -> SkillGapResponse:
    """Identify and prioritize missing skills across Phase 5 match results."""
    resume = get_user_resume(db, user_id)
    if not resume:
        return SkillGapResponse(has_resume=False, total_jobs_analyzed=0, items=[])

    recompute_matches_for_user(db, resume)
    results = list(
        db.scalars(
            select(JobMatchResult).where(JobMatchResult.user_id == user_id)
        )
    )
    total_jobs = len(results)
    counter: Counter[str] = Counter()
    display_name: dict[str, str] = {}

    for match in results:
        for skill in match.missing_skills or []:
            key = skill.strip().lower()
            if key:
                counter[key] += 1
                display_name.setdefault(key, skill.strip())

    items: list[SkillGapItem] = []
    for key, count in counter.most_common():
        resource = OFFICIAL_SKILL_RESOURCES.get(key)
        items.append(
            SkillGapItem(
                skill=display_name[key],
                demand_count=count,
                demand_share_pct=round((count / total_jobs) * 100, 1) if total_jobs > 0 else 0.0,
                resource_title=resource[0] if resource else None,
                resource_url=resource[1] if resource else None,
            )
        )

    return SkillGapResponse(
        has_resume=True,
        total_jobs_analyzed=total_jobs,
        items=items,
    )


def get_notifications_for_user(
    db: Session, user_id: str, today: date | None = None
) -> NotificationsResponse:
    """Build real interview and follow-up reminders from PostgreSQL applications."""
    ref_date = today or date.today()
    apps = list(
        db.scalars(select(Application).where(Application.user_id == user_id))
    )
    read_keys = set(
        db.scalars(
            select(NotificationRead.notification_key).where(
                NotificationRead.user_id == user_id
            )
        )
    )

    items: list[NotificationItem] = []
    for app in apps:
        if app.status in ("Offer", "Rejected"):
            continue

        if app.interview_date is not None:
            delta = (app.interview_date - ref_date).days
            if 0 <= delta <= 7:
                key = f"interview:{app.id}:{app.interview_date.isoformat()}"
                when = "Today" if delta == 0 else f"In {delta} day(s)"
                items.append(
                    NotificationItem(
                        key=key,
                        type="interview_upcoming",
                        title=f"Upcoming Interview: {app.company}",
                        description=f"{app.job_title} interview scheduled for {app.interview_date.isoformat()} ({when}).",
                        due_date=app.interview_date.isoformat(),
                        application_id=app.id,
                        is_read=key in read_keys,
                    )
                )

        if app.follow_up_date is not None:
            delta = (app.follow_up_date - ref_date).days
            if delta < 0:
                key = f"followup_overdue:{app.id}:{app.follow_up_date.isoformat()}"
                items.append(
                    NotificationItem(
                        key=key,
                        type="followup_overdue",
                        title=f"Overdue Follow-up: {app.company}",
                        description=f"{app.job_title} follow-up was due on {app.follow_up_date.isoformat()} ({abs(delta)} day(s) ago).",
                        due_date=app.follow_up_date.isoformat(),
                        application_id=app.id,
                        is_read=key in read_keys,
                    )
                )
            elif 0 <= delta <= 3:
                key = f"followup_due:{app.id}:{app.follow_up_date.isoformat()}"
                when = "Today" if delta == 0 else f"In {delta} day(s)"
                items.append(
                    NotificationItem(
                        key=key,
                        type="followup_due",
                        title=f"Follow-up Reminder: {app.company}",
                        description=f"Follow up on {app.job_title} on {app.follow_up_date.isoformat()} ({when}).",
                        due_date=app.follow_up_date.isoformat(),
                        application_id=app.id,
                        is_read=key in read_keys,
                    )
                )

    items.sort(key=lambda x: (x.is_read, x.due_date))
    unread_count = sum(1 for i in items if not i.is_read)
    return NotificationsResponse(unread_count=unread_count, items=items)


def mark_notification_read_for_user(
    db: Session, user_id: str, notification_key: str
) -> None:
    existing = db.scalar(
        select(NotificationRead).where(
            NotificationRead.user_id == user_id,
            NotificationRead.notification_key == notification_key,
        )
    )
    if not existing:
        db.add(NotificationRead(user_id=user_id, notification_key=notification_key))
        db.commit()


def mark_all_notifications_read_for_user(db: Session, user_id: str) -> None:
    current = get_notifications_for_user(db, user_id)
    for item in current.items:
        if not item.is_read:
            db.add(NotificationRead(user_id=user_id, notification_key=item.key))
    db.commit()
