from typing import Optional
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.app.ai.resume_analyzer import analyze_resume_ats, build_ats_report_pdf
from backend.app.models.resume import Resume, ResumeAnalysis
from backend.app.schemas.resume_analyzer import ATSSuggestionItem, ResumeAnalysisResponse
from backend.app.services.matching import get_user_resume, save_uploaded_resume


def _to_response(resume: Resume, analysis: ResumeAnalysis) -> ResumeAnalysisResponse:
    preview = resume.extracted_text[:500].strip()
    if len(resume.extracted_text) > 500:
        preview += "..."
    return ResumeAnalysisResponse(
        resume_id=resume.id,
        file_name=resume.file_name,
        file_type=resume.file_type,
        file_size=resume.file_size,
        detected_level=resume.detected_level,
        experience_years=resume.experience_years,
        overall_score=analysis.overall_score,
        keyword_score=analysis.keyword_score,
        impact_score=analysis.impact_score,
        structure_score=analysis.structure_score,
        readability_score=analysis.readability_score,
        word_count=analysis.word_count,
        readability_grade=analysis.readability_grade,
        matched_keywords=analysis.matched_keywords or [],
        detected_sections=analysis.detected_sections or [],
        missing_sections=analysis.missing_sections or [],
        quantified_bullets_count=analysis.quantified_bullets_count,
        total_bullets_count=analysis.total_bullets_count,
        suggestions=[ATSSuggestionItem(**s) for s in (analysis.suggestions or [])],
        text_preview=preview,
        updated_at=analysis.updated_at,
    )


def run_and_persist_ats_analysis(db: Session, resume: Resume) -> ResumeAnalysis:
    """Compute ATS metrics from persisted resume text/skills and upsert ResumeAnalysis."""
    active_skills = resume.custom_skills or resume.extracted_skills or []
    metrics = analyze_resume_ats(resume.extracted_text, active_skills)

    analysis = db.scalar(
        select(ResumeAnalysis).where(ResumeAnalysis.user_id == resume.user_id)
    )
    if analysis:
        analysis.resume_id = resume.id
        analysis.overall_score = metrics.overall_score
        analysis.keyword_score = metrics.keyword_score
        analysis.impact_score = metrics.impact_score
        analysis.structure_score = metrics.structure_score
        analysis.readability_score = metrics.readability_score
        analysis.word_count = metrics.word_count
        analysis.readability_grade = metrics.readability_grade
        analysis.matched_keywords = metrics.matched_keywords
        analysis.detected_sections = metrics.detected_sections
        analysis.missing_sections = metrics.missing_sections
        analysis.quantified_bullets_count = metrics.quantified_bullets_count
        analysis.total_bullets_count = metrics.total_bullets_count
        analysis.suggestions = metrics.suggestions
    else:
        analysis = ResumeAnalysis(
            user_id=resume.user_id,
            resume_id=resume.id,
            overall_score=metrics.overall_score,
            keyword_score=metrics.keyword_score,
            impact_score=metrics.impact_score,
            structure_score=metrics.structure_score,
            readability_score=metrics.readability_score,
            word_count=metrics.word_count,
            readability_grade=metrics.readability_grade,
            matched_keywords=metrics.matched_keywords,
            detected_sections=metrics.detected_sections,
            missing_sections=metrics.missing_sections,
            quantified_bullets_count=metrics.quantified_bullets_count,
            total_bullets_count=metrics.total_bullets_count,
            suggestions=metrics.suggestions,
        )
        db.add(analysis)

    db.commit()
    db.refresh(analysis)
    return analysis


def upload_and_analyze_resume(
    db: Session,
    user_id: str,
    filename: str,
    content: bytes,
    content_type: Optional[str] = None,
) -> ResumeAnalysisResponse:
    """Upload resume to PostgreSQL via matching service and persist ATS analysis."""
    resume = save_uploaded_resume(
        db=db,
        user_id=user_id,
        filename=filename,
        content=content,
        content_type=content_type,
    )
    analysis = run_and_persist_ats_analysis(db, resume)
    return _to_response(resume, analysis)


def get_current_resume_analysis(
    db: Session, user_id: str
) -> ResumeAnalysisResponse | None:
    """Retrieve the authenticated user's persisted resume and ATS analysis."""
    resume = get_user_resume(db, user_id)
    if not resume:
        return None
    analysis = db.scalar(
        select(ResumeAnalysis).where(ResumeAnalysis.user_id == user_id)
    )
    if not analysis:
        analysis = run_and_persist_ats_analysis(db, resume)
    return _to_response(resume, analysis)


def reanalyze_current_resume(
    db: Session, user_id: str
) -> ResumeAnalysisResponse | None:
    """Re-run ATS analysis on the authenticated user's stored resume."""
    resume = get_user_resume(db, user_id)
    if not resume:
        return None
    analysis = run_and_persist_ats_analysis(db, resume)
    return _to_response(resume, analysis)


def export_ats_report_pdf_for_user(db: Session, user_id: str) -> bytes | None:
    """Build a downloadable PDF ATS report for the authenticated user."""
    current = get_current_resume_analysis(db, user_id)
    if not current:
        return None
    return build_ats_report_pdf(
        file_name=current.file_name,
        overall_score=current.overall_score,
        keyword_score=current.keyword_score,
        impact_score=current.impact_score,
        structure_score=current.structure_score,
        readability_score=current.readability_score,
        word_count=current.word_count,
        readability_grade=current.readability_grade,
        matched_keywords=current.matched_keywords,
        missing_sections=current.missing_sections,
        suggestions=[s.model_dump() for s in current.suggestions],
    )
