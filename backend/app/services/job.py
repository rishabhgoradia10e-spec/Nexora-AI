import hashlib
import re
from typing import Optional


from sqlalchemy import Text, and_, cast, func, or_, select
from sqlalchemy.orm import Session

from backend.app.integrations.jobs.base import ExternalJobDTO
from backend.app.models.job import Job, SavedJob
from backend.app.schemas.job import (
    EmploymentType,
    ExperienceLevel,
    JobCreate,
    JobResponse,
    WorkplaceType,
)


def _normalize_part(value: str) -> str:
    return re.sub(r"\s+", " ", value.strip().lower())


def compute_job_fingerprint(
    title: str,
    company: str,
    location: str,
    employment_type: str,
    workplace_type: str,
) -> str:
    """Compute a deterministic SHA-256 fingerprint for duplicate job detection."""
    raw = "|".join(
        [
            _normalize_part(title),
            _normalize_part(company),
            _normalize_part(location),
            _normalize_part(employment_type),
            _normalize_part(workplace_type),
        ]
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def to_job_response(job: Job, is_saved: bool) -> JobResponse:
    return JobResponse(
        id=job.id,
        title=job.title,
        company=job.company,
        location=job.location,
        employment_type=job.employment_type,
        workplace_type=job.workplace_type,
        experience_level=job.experience_level,
        salary_range=job.salary_range,
        description=job.description,
        requirements=job.requirements or [],
        apply_url=job.apply_url,
        source=job.source,
        is_saved=is_saved,
        created_at=job.created_at,
        updated_at=job.updated_at,
    )


def get_job_by_fingerprint(db: Session, fingerprint: str) -> Job | None:
    return db.scalar(select(Job).where(Job.fingerprint == fingerprint))


def create_job(db: Session, user_id: str, payload: JobCreate) -> Job:
    """Create a manual job listing in PostgreSQL."""
    fingerprint = compute_job_fingerprint(
        title=payload.title,
        company=payload.company,
        location=payload.location,
        employment_type=payload.employment_type,
        workplace_type=payload.workplace_type,
    )
    job = Job(
        created_by_user_id=user_id,
        title=payload.title,
        company=payload.company,
        location=payload.location,
        employment_type=payload.employment_type,
        workplace_type=payload.workplace_type,
        experience_level=payload.experience_level,
        salary_range=payload.salary_range,
        description=payload.description,
        requirements=payload.requirements,
        apply_url=payload.apply_url,
        source="manual",
        fingerprint=fingerprint,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


def list_jobs(
    db: Session,
    user_id: str,
    q: Optional[str] = None,
    location: Optional[str] = None,
    employment_type: Optional[EmploymentType] = None,
    workplace_type: Optional[WorkplaceType] = None,
    experience_level: Optional[ExperienceLevel] = None,
    saved_only: bool = False,
    page: int = 1,
    page_size: int = 10,
) -> tuple[list[JobResponse], int]:
    """Query jobs with search, multi-filter, saved-only isolation, and pagination."""
    conditions = []

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        conditions.append(
            or_(
                Job.title.ilike(pattern),
                Job.company.ilike(pattern),
                Job.location.ilike(pattern),
                cast(Job.requirements, Text).ilike(pattern),
            )
        )

    if location and location.strip():
        conditions.append(Job.location.ilike(f"%{location.strip()}%"))

    if employment_type:
        conditions.append(Job.employment_type == employment_type)

    if workplace_type:
        conditions.append(Job.workplace_type == workplace_type)

    if experience_level:
        conditions.append(Job.experience_level == experience_level)

    if saved_only:
        base_stmt = (
            select(Job)
            .join(SavedJob, and_(SavedJob.job_id == Job.id, SavedJob.user_id == user_id))
        )
        count_stmt = (
            select(func.count(Job.id))
            .join(SavedJob, and_(SavedJob.job_id == Job.id, SavedJob.user_id == user_id))
        )
    else:
        base_stmt = select(Job)
        count_stmt = select(func.count(Job.id))

    if conditions:
        base_stmt = base_stmt.where(*conditions)
        count_stmt = count_stmt.where(*conditions)

    total = db.scalar(count_stmt) or 0
    offset = (page - 1) * page_size
    jobs = list(
        db.scalars(
            base_stmt.order_by(Job.created_at.desc()).offset(offset).limit(page_size)
        )
    )

    if saved_only:
        saved_ids = {job.id for job in jobs}
    elif jobs:
        job_ids = [job.id for job in jobs]
        saved_ids = set(
            db.scalars(
                select(SavedJob.job_id).where(
                    SavedJob.user_id == user_id,
                    SavedJob.job_id.in_(job_ids),
                )
            )
        )
    else:
        saved_ids = set()

    items = [to_job_response(job, job.id in saved_ids) for job in jobs]
    return items, total


def get_job_detail(db: Session, user_id: str, job_id: str) -> JobResponse | None:
    """Retrieve a single job by ID with user-specific saved status."""
    job = db.scalar(select(Job).where(Job.id == job_id))
    if not job:
        return None
    is_saved = (
        db.scalar(
            select(SavedJob.id).where(
                SavedJob.user_id == user_id,
                SavedJob.job_id == job_id,
            )
        )
        is not None
    )
    return to_job_response(job, is_saved)


def save_job_for_user(db: Session, user_id: str, job_id: str) -> bool:
    """Bookmark a job for the authenticated user. Returns False if job does not exist."""
    job = db.scalar(select(Job).where(Job.id == job_id))
    if not job:
        return False

    existing = db.scalar(
        select(SavedJob).where(SavedJob.user_id == user_id, SavedJob.job_id == job_id)
    )
    if not existing:
        db.add(SavedJob(user_id=user_id, job_id=job_id))
        db.commit()
    return True


def unsave_job_for_user(db: Session, user_id: str, job_id: str) -> bool:
    """Remove a saved job for the authenticated user. Returns False if job does not exist."""
    job = db.scalar(select(Job).where(Job.id == job_id))
    if not job:
        return False

    existing = db.scalar(
        select(SavedJob).where(SavedJob.user_id == user_id, SavedJob.job_id == job_id)
    )
    if existing:
        db.delete(existing)
        db.commit()
    return True


def import_external_jobs(
    db: Session,
    user_id: str,
    external_jobs: list[ExternalJobDTO],
) -> tuple[list[Job], int]:
    """Persist normalized external jobs into PostgreSQL while skipping fingerprint duplicates."""
    if not external_jobs:
        return [], 0

    candidates: list[tuple[ExternalJobDTO, str]] = []
    seen_in_batch: set[str] = set()
    skipped_duplicates = 0

    for dto in external_jobs:
        fp = compute_job_fingerprint(
            title=dto.title,
            company=dto.company,
            location=dto.location,
            employment_type=dto.employment_type,
            workplace_type=dto.workplace_type,
        )
        if fp in seen_in_batch:
            skipped_duplicates += 1
            continue
        seen_in_batch.add(fp)
        candidates.append((dto, fp))

    fingerprints = [fp for _, fp in candidates]
    existing_fingerprints = set(
        db.scalars(select(Job.fingerprint).where(Job.fingerprint.in_(fingerprints)))
    )

    created_jobs: list[Job] = []
    for dto, fp in candidates:
        if fp in existing_fingerprints:
            skipped_duplicates += 1
            continue

        job = Job(
            created_by_user_id=user_id,
            title=dto.title,
            company=dto.company,
            location=dto.location,
            employment_type=dto.employment_type,
            workplace_type=dto.workplace_type,
            experience_level=dto.experience_level,
            salary_range=dto.salary_range,
            description=dto.description,
            requirements=dto.requirements,
            apply_url=dto.apply_url,
            source=dto.source,
            external_id=dto.external_id or None,
            fingerprint=fp,
        )
        db.add(job)
        created_jobs.append(job)

    if created_jobs:
        db.commit()
        for job in created_jobs:
            db.refresh(job)

    return created_jobs, skipped_duplicates
