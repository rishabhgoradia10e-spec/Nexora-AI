import math
from typing import Optional

from fastapi import APIRouter, Body, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.app.api.deps import get_current_user
from backend.app.database.session import get_db
from backend.app.integrations.jobs import job_provider_registry
from backend.app.models.user import User
from backend.app.schemas.job import (
    EmploymentType,
    ExperienceLevel,
    JobCreate,
    JobProviderStatus,
    JobResponse,
    JobSyncProviderError,
    JobSyncRequest,
    JobSyncResponse,
    PaginatedJobsResponse,
    SaveJobResponse,
    WorkplaceType,
)
from backend.app.services.job import (
    compute_job_fingerprint,
    create_job,
    get_job_by_fingerprint,
    get_job_detail,
    import_external_jobs,
    list_jobs,
    save_job_for_user,
    to_job_response,
    unsave_job_for_user,
)

router = APIRouter(prefix="/jobs", tags=["Job Discovery"])


def _build_paginated(
    items: list[JobResponse], total: int, page: int, page_size: int
) -> PaginatedJobsResponse:
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
    return PaginatedJobsResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("", response_model=PaginatedJobsResponse)
def discover_jobs(
    q: Optional[str] = Query(default=None, max_length=120),
    location: Optional[str] = Query(default=None, max_length=120),
    employment_type: Optional[EmploymentType] = Query(default=None),
    workplace_type: Optional[WorkplaceType] = Query(default=None),
    experience_level: Optional[ExperienceLevel] = Query(default=None),
    saved_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaginatedJobsResponse:
    """List jobs from PostgreSQL with search, filters, pagination, and user bookmark state."""
    items, total = list_jobs(
        db=db,
        user_id=current_user.id,
        q=q,
        location=location,
        employment_type=employment_type,
        workplace_type=workplace_type,
        experience_level=experience_level,
        saved_only=saved_only,
        page=page,
        page_size=page_size,
    )
    return _build_paginated(items, total, page, page_size)


@router.post("", response_model=JobResponse, status_code=status.HTTP_201_CREATED)
def create_manual_job(
    payload: JobCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JobResponse:
    """Create a manual job listing after checking for duplicates."""
    fingerprint = compute_job_fingerprint(
        title=payload.title,
        company=payload.company,
        location=payload.location,
        employment_type=payload.employment_type,
        workplace_type=payload.workplace_type,
    )
    if get_job_by_fingerprint(db, fingerprint):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A duplicate job listing with this title, company, location, and type already exists.",
        )

    job = create_job(db=db, user_id=current_user.id, payload=payload)
    return to_job_response(job, is_saved=False)


@router.get("/saved", response_model=PaginatedJobsResponse)
def list_saved_jobs(
    q: Optional[str] = Query(default=None, max_length=120),
    location: Optional[str] = Query(default=None, max_length=120),
    employment_type: Optional[EmploymentType] = Query(default=None),
    workplace_type: Optional[WorkplaceType] = Query(default=None),
    experience_level: Optional[ExperienceLevel] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaginatedJobsResponse:
    """List jobs saved/bookmarked by the currently authenticated user."""
    items, total = list_jobs(
        db=db,
        user_id=current_user.id,
        q=q,
        location=location,
        employment_type=employment_type,
        workplace_type=workplace_type,
        experience_level=experience_level,
        saved_only=True,
        page=page,
        page_size=page_size,
    )
    return _build_paginated(items, total, page, page_size)


@router.get("/providers", response_model=list[JobProviderStatus])
def list_job_providers(
    _: User = Depends(get_current_user),
) -> list[JobProviderStatus]:
    """Return status of registered external job-provider adapters."""
    return [JobProviderStatus(**status_item) for status_item in job_provider_registry.list_statuses()]


@router.post("/sync", response_model=JobSyncResponse)
async def sync_external_jobs(
    payload: JobSyncRequest = Body(default_factory=JobSyncRequest),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JobSyncResponse:
    """Fetch jobs from configured public job providers and store unique listings in PostgreSQL."""
    try:
        external_jobs, providers_used, raw_errors = await job_provider_registry.fetch_from_providers(
            query=payload.query,
            location=payload.location,
            limit=payload.limit,
            provider_name=payload.provider,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    if not providers_used and raw_errors:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="External job providers failed to respond. Please try again later.",
        )

    created_jobs, skipped_duplicates = import_external_jobs(
        db=db,
        user_id=current_user.id,
        external_jobs=external_jobs,
    )
    return JobSyncResponse(
        fetched_count=len(external_jobs),
        imported_count=len(created_jobs),
        skipped_duplicates=skipped_duplicates,
        providers_used=providers_used,
        errors=[JobSyncProviderError(**item) for item in raw_errors],
        jobs=[to_job_response(job, is_saved=False) for job in created_jobs],
    )


@router.get("/{job_id}", response_model=JobResponse)
def read_job_detail(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JobResponse:
    """Retrieve detailed information for a single job listing."""
    job = get_job_detail(db=db, user_id=current_user.id, job_id=job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job listing not found.",
        )
    return job


@router.post("/{job_id}/save", response_model=SaveJobResponse)
def save_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SaveJobResponse:
    """Bookmark a job for the currently authenticated user."""
    found = save_job_for_user(db=db, user_id=current_user.id, job_id=job_id)
    if not found:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job listing not found.",
        )
    return SaveJobResponse(job_id=job_id, is_saved=True)


@router.delete("/{job_id}/save", response_model=SaveJobResponse)
def unsave_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SaveJobResponse:
    """Remove a saved job bookmark for the currently authenticated user."""
    found = unsave_job_for_user(db=db, user_id=current_user.id, job_id=job_id)
    if not found:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job listing not found.",
        )
    return SaveJobResponse(job_id=job_id, is_saved=False)
