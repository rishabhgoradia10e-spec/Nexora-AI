from datetime import date
from typing import Literal, Optional

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from backend.app.models.application import Application
from backend.app.models.job import Job
from backend.app.schemas.application import (
    APPLICATION_STATUSES,
    ApplicationCreate,
    ApplicationStatus,
    ApplicationUpdate,
)

SortField = Literal["updated_at", "application_date", "follow_up_date", "interview_date", "company"]
SortOrder = Literal["asc", "desc"]


class DuplicateApplicationError(Exception):
    """Raised when a user tries to create a duplicate application for the same job."""


class JobNotFoundError(Exception):
    """Raised when a referenced job_id does not exist."""


class ValidationApplicationError(Exception):
    """Raised when required fields are missing for a manual application."""


def list_applications_for_user(
    db: Session,
    user_id: str,
    q: Optional[str] = None,
    status_filter: Optional[ApplicationStatus] = None,
    sort_by: SortField = "updated_at",
    sort_order: SortOrder = "desc",
) -> tuple[list[Application], dict[str, int]]:
    """List applications owned by user_id with search, status filter, and sorting."""
    stmt = select(Application).where(Application.user_id == user_id)

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Application.job_title.ilike(pattern),
                Application.company.ilike(pattern),
                Application.location.ilike(pattern),
                Application.notes.ilike(pattern),
            )
        )

    if status_filter:
        stmt = stmt.where(Application.status == status_filter)

    sort_col_map = {
        "updated_at": Application.updated_at,
        "application_date": Application.application_date,
        "follow_up_date": Application.follow_up_date,
        "interview_date": Application.interview_date,
        "company": Application.company,
    }
    col = sort_col_map[sort_by]
    order_expr = col.asc().nullslast() if sort_order == "asc" else col.desc().nullslast()
    items = list(db.scalars(stmt.order_by(order_expr, Application.created_at.desc())))

    # Compute counts across all applications belonging to this user
    counts = {s: 0 for s in APPLICATION_STATUSES}
    rows = db.execute(
        select(Application.status, func.count(Application.id))
        .where(Application.user_id == user_id)
        .group_by(Application.status)
    ).all()
    for st, cnt in rows:
        counts[st] = cnt

    return items, counts


def get_user_application(
    db: Session, user_id: str, application_id: str
) -> Application | None:
    """Fetch a single application only if owned by user_id."""
    return db.scalar(
        select(Application).where(
            Application.id == application_id,
            Application.user_id == user_id,
        )
    )


def create_application_for_user(
    db: Session, user_id: str, payload: ApplicationCreate
) -> Application:
    """Create a manual or job-linked application, preventing duplicates per user."""
    job_title = payload.job_title
    company = payload.company
    location = payload.location or "Remote"
    job_url = payload.job_url

    if payload.job_id:
        job = db.scalar(select(Job).where(Job.id == payload.job_id))
        if not job:
            raise JobNotFoundError("Referenced job listing was not found.")

        existing_by_job = db.scalar(
            select(Application).where(
                Application.user_id == user_id,
                Application.job_id == payload.job_id,
            )
        )
        if existing_by_job:
            raise DuplicateApplicationError(
                "You already have an application for this job in your pipeline."
            )

        job_title = job_title or job.title
        company = company or job.company
        location = payload.location if payload.location and payload.location != "Remote" else job.location
        job_url = job_url or job.apply_url

    if not job_title or not company:
        raise ValidationApplicationError(
            "Job title and company are required for manual applications."
        )

    existing_manual = db.scalar(
        select(Application).where(
            Application.user_id == user_id,
            func.lower(Application.job_title) == job_title.lower(),
            func.lower(Application.company) == company.lower(),
        )
    )
    if existing_manual:
        raise DuplicateApplicationError(
            f"An application for '{job_title}' at '{company}' already exists."
        )

    app_date = payload.application_date
    if app_date is None and payload.status != "Wishlist":
        app_date = date.today()

    record = Application(
        user_id=user_id,
        job_id=payload.job_id,
        job_title=job_title,
        company=company,
        location=location,
        application_date=app_date,
        status=payload.status,
        job_url=job_url,
        notes=payload.notes,
        follow_up_date=payload.follow_up_date,
        interview_date=payload.interview_date,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def update_application_for_user(
    db: Session,
    user_id: str,
    application_id: str,
    payload: ApplicationUpdate,
) -> Application | None:
    """Update application fields if owned by user_id."""
    record = get_user_application(db, user_id, application_id)
    if not record:
        return None

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(record, field, value)

    if record.status != "Wishlist" and record.application_date is None:
        record.application_date = date.today()

    db.commit()
    db.refresh(record)
    return record


def update_application_status_for_user(
    db: Session,
    user_id: str,
    application_id: str,
    new_status: ApplicationStatus,
) -> Application | None:
    """Update only the application status if owned by user_id."""
    record = get_user_application(db, user_id, application_id)
    if not record:
        return None

    record.status = new_status
    if new_status != "Wishlist" and record.application_date is None:
        record.application_date = date.today()

    db.commit()
    db.refresh(record)
    return record


def delete_application_for_user(
    db: Session, user_id: str, application_id: str
) -> bool:
    """Delete an application if owned by user_id."""
    record = get_user_application(db, user_id, application_id)
    if not record:
        return False

    db.delete(record)
    db.commit()
    return True
