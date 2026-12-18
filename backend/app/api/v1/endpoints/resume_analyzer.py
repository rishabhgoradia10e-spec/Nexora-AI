from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy.orm import Session

from backend.app.api.deps import get_current_user
from backend.app.database.session import get_db
from backend.app.models.user import User
from backend.app.schemas.resume_analyzer import ResumeAnalysisResponse
from backend.app.services.resume_analyzer import (
    export_ats_report_pdf_for_user,
    get_current_resume_analysis,
    reanalyze_current_resume,
    upload_and_analyze_resume,
)

router = APIRouter(prefix="/resume-analyzer", tags=["Resume Analyzer"])


@router.post(
    "/upload",
    response_model=ResumeAnalysisResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_resume_for_analysis(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeAnalysisResponse:
    """Upload PDF/DOCX/TXT resume (max 10 MB), persist in PostgreSQL, and return ATS analysis."""
    content = await file.read()
    try:
        return upload_and_analyze_resume(
            db=db,
            user_id=current_user.id,
            filename=file.filename or "resume",
            content=content,
            content_type=file.content_type,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc


@router.get("/current", response_model=ResumeAnalysisResponse)
def get_current_analysis(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeAnalysisResponse:
    """Retrieve the authenticated user's persisted resume and ATS analysis."""
    result = get_current_resume_analysis(db, current_user.id)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume uploaded yet.",
        )
    return result


@router.post("/reanalyze", response_model=ResumeAnalysisResponse)
def rerun_analysis(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeAnalysisResponse:
    """Re-run ATS compatibility scoring on the authenticated user's stored resume."""
    result = reanalyze_current_resume(db, current_user.id)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Upload a resume before running analysis.",
        )
    return result


@router.get("/export-pdf")
def export_ats_pdf(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Download a PDF summary of the authenticated user's ATS resume analysis."""
    pdf_bytes = export_ats_report_pdf_for_user(db, current_user.id)
    if not pdf_bytes:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Upload a resume before exporting an ATS report.",
        )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="nexora-ats-report.pdf"'},
    )
