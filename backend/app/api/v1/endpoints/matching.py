from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from backend.app.api.deps import get_current_user
from backend.app.database.session import get_db
from backend.app.models.user import User
from backend.app.schemas.job import ExperienceLevel
from backend.app.schemas.matching import (
    JobMatchesResponse,
    ResumeResponse,
    ResumeSkillsUpdate,
)
from backend.app.services.matching import (
    get_ranked_matches_for_user,
    get_user_resume,
    save_uploaded_resume,
    to_resume_response,
    update_user_resume_skills,
)

router = APIRouter(prefix="/matching", tags=["AI Job Matching"])


@router.post("/resume", response_model=ResumeResponse, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeResponse:
    """Upload a PDF or DOCX resume, extract text & skills, and compute job matches."""
    content = await file.read()
    try:
        resume = save_uploaded_resume(
            db=db,
            user_id=current_user.id,
            filename=file.filename or "resume",
            content=content,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    return to_resume_response(resume)


@router.get("/resume", response_model=ResumeResponse)
def read_my_resume(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeResponse:
    """Retrieve the authenticated user's uploaded resume and extracted skills."""
    resume = get_user_resume(db, current_user.id)
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume uploaded yet.",
        )
    return to_resume_response(resume)


@router.put("/resume/skills", response_model=ResumeResponse)
def update_my_resume_skills(
    payload: ResumeSkillsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeResponse:
    """Allow the authenticated user to correct or add skills and recompute matches."""
    resume = update_user_resume_skills(db, current_user.id, payload)
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Upload a resume before editing skills.",
        )
    return to_resume_response(resume)


@router.get("/jobs", response_model=JobMatchesResponse)
def list_matched_jobs(
    min_score: int = Query(default=0, ge=0, le=100),
    experience_level: Optional[ExperienceLevel] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JobMatchesResponse:
    """Return ranked, explainable job matches for the authenticated user."""
    return get_ranked_matches_for_user(
        db=db,
        user_id=current_user.id,
        min_score=min_score,
        experience_level=experience_level,
    )
