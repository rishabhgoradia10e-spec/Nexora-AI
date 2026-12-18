from typing import Optional

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from backend.app.ai.matcher import (
    canonicalize_skill,
    extract_experience_profile,
    extract_skills_from_text,
    extract_text_from_upload,
    score_resume_against_job,
)
from backend.app.models.job import Job, SavedJob
from backend.app.models.resume import JobMatchResult, Resume
from backend.app.schemas.job import ExperienceLevel
from backend.app.schemas.matching import (
    JobMatchesResponse,
    JobMatchItem,
    ResumeResponse,
    ResumeSkillsUpdate,
)


def to_resume_response(resume: Resume) -> ResumeResponse:
    preview = resume.extracted_text[:400].strip()
    if len(resume.extracted_text) > 400:
        preview += "..."
    return ResumeResponse(
        id=resume.id,
        file_name=resume.file_name,
        file_type=resume.file_type,
        file_size=resume.file_size,
        extracted_skills=resume.extracted_skills or [],
        custom_skills=resume.custom_skills or [],
        experience_years=resume.experience_years,
        detected_level=resume.detected_level,
        text_preview=preview,
        created_at=resume.created_at,
        updated_at=resume.updated_at,
    )


def get_user_resume(db: Session, user_id: str) -> Resume | None:
    return db.scalar(select(Resume).where(Resume.user_id == user_id))


def save_uploaded_resume(
    db: Session,
    user_id: str,
    filename: str,
    content: bytes,
    content_type: Optional[str] = None,
) -> Resume:
    """Parse PDF/DOCX/TXT, extract skills & experience, persist Resume + file bytes, and recompute matches."""
    text, file_type = extract_text_from_upload(filename, content, content_type=content_type)
    skills = extract_skills_from_text(text)
    years, level = extract_experience_profile(text)

    resume = get_user_resume(db, user_id)
    if resume:
        resume.file_name = filename
        resume.file_type = file_type
        resume.file_size = len(content)
        resume.file_content = content
        resume.extracted_text = text
        resume.extracted_skills = skills
        resume.custom_skills = list(skills)
        resume.experience_years = years
        resume.detected_level = level
    else:
        resume = Resume(
            user_id=user_id,
            file_name=filename,
            file_type=file_type,
            file_size=len(content),
            file_content=content,
            extracted_text=text,
            extracted_skills=skills,
            custom_skills=list(skills),
            experience_years=years,
            detected_level=level,
        )
        db.add(resume)

    db.commit()
    db.refresh(resume)
    recompute_matches_for_user(db, resume)
    return resume


def update_user_resume_skills(
    db: Session, user_id: str, payload: ResumeSkillsUpdate
) -> Resume | None:
    """Update user-corrected skills (and optional years) and recompute matches."""
    resume = get_user_resume(db, user_id)
    if not resume:
        return None

    normalized: list[str] = []
    seen: set[str] = set()
    for raw in payload.skills:
        canon = canonicalize_skill(raw)
        if canon and canon.lower() not in seen:
            seen.add(canon.lower())
            normalized.append(canon)

    resume.custom_skills = normalized
    if payload.experience_years is not None:
        resume.experience_years = payload.experience_years
        if payload.experience_years < 2:
            resume.detected_level = "Entry"
        elif payload.experience_years < 5:
            resume.detected_level = "Mid"
        elif payload.experience_years < 8:
            resume.detected_level = "Senior"
        else:
            resume.detected_level = "Lead"

    db.commit()
    db.refresh(resume)
    recompute_matches_for_user(db, resume)
    return resume


def recompute_matches_for_user(db: Session, resume: Resume) -> list[JobMatchResult]:
    """Compute and persist explainable JobMatchResult records for all jobs in PostgreSQL."""
    db.execute(delete(JobMatchResult).where(JobMatchResult.user_id == resume.user_id))
    jobs = list(db.scalars(select(Job)))
    results: list[JobMatchResult] = []
    active_skills = resume.custom_skills if resume.custom_skills is not None else resume.extracted_skills

    for job in jobs:
        scored = score_resume_against_job(
            resume_skills=active_skills,
            resume_years=resume.experience_years,
            resume_level=resume.detected_level,
            job_requirements=job.requirements or [],
            job_title=job.title,
            job_description=job.description,
            job_experience_level=job.experience_level,
        )
        record = JobMatchResult(
            user_id=resume.user_id,
            job_id=job.id,
            resume_id=resume.id,
            overall_score=scored.overall_score,
            skills_score=scored.skills_score,
            experience_score=scored.experience_score,
            matched_skills=scored.matched_skills,
            missing_skills=scored.missing_skills,
            extracted_job_skills=scored.extracted_job_skills,
            experience_alignment=scored.experience_alignment,
            reasons=scored.reasons,
        )
        db.add(record)
        results.append(record)

    db.commit()
    return results


def get_ranked_matches_for_user(
    db: Session,
    user_id: str,
    min_score: int = 0,
    experience_level: Optional[ExperienceLevel] = None,
) -> JobMatchesResponse:
    """Ensure matches are up to date for all current jobs and return ranked, filtered results."""
    resume = get_user_resume(db, user_id)
    if not resume:
        return JobMatchesResponse(has_resume=False, resume=None, items=[], total=0)

    # Recompute so newly added jobs in PostgreSQL are always scored
    recompute_matches_for_user(db, resume)

    stmt = (
        select(JobMatchResult, Job)
        .join(Job, Job.id == JobMatchResult.job_id)
        .where(
            JobMatchResult.user_id == user_id,
            JobMatchResult.overall_score >= min_score,
        )
    )
    if experience_level:
        stmt = stmt.where(Job.experience_level == experience_level)

    rows = db.execute(
        stmt.order_by(JobMatchResult.overall_score.desc(), Job.created_at.desc())
    ).all()

    saved_ids = set(
        db.scalars(select(SavedJob.job_id).where(SavedJob.user_id == user_id))
    )

    items = [
        JobMatchItem(
            job_id=job.id,
            title=job.title,
            company=job.company,
            location=job.location,
            employment_type=job.employment_type,
            workplace_type=job.workplace_type,
            experience_level=job.experience_level,
            salary_range=job.salary_range,
            apply_url=job.apply_url,
            is_saved=job.id in saved_ids,
            overall_score=match.overall_score,
            skills_score=match.skills_score,
            experience_score=match.experience_score,
            matched_skills=match.matched_skills or [],
            missing_skills=match.missing_skills or [],
            extracted_job_skills=match.extracted_job_skills or [],
            experience_alignment=match.experience_alignment,
            reasons=match.reasons or [],
        )
        for match, job in rows
    ]

    return JobMatchesResponse(
        has_resume=True,
        resume=to_resume_response(resume),
        items=items,
        total=len(items),
    )
