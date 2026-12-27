from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.ai.llm_provider import AIProviderError, get_configured_llm_provider
from backend.app.api.deps import get_current_user
from backend.app.database.session import get_db
from backend.app.models.user import User
from backend.app.schemas.career_tools import (
    AIProviderStatusResponse,
    CareerAnalyticsResponse,
    CoverLetterGenerateRequest,
    CoverLetterResponse,
    CoverLetterUpdateRequest,
    InterviewPrepGenerateRequest,
    InterviewPrepSessionResponse,
    NotificationsResponse,
    SkillGapResponse,
)
from backend.app.services.career_tools import (
    AIConfigurationError,
    ResourceNotFoundError,
    delete_cover_letter_for_user,
    delete_interview_prep_for_user,
    generate_cover_letter_for_user,
    generate_interview_prep_for_user,
    get_career_analytics_for_user,
    get_notifications_for_user,
    get_skill_gaps_for_user,
    list_cover_letters_for_user,
    list_interview_prep_for_user,
    mark_all_notifications_read_for_user,
    mark_notification_read_for_user,
    update_cover_letter_for_user,
)

router = APIRouter(prefix="/career-tools", tags=["Advanced Career Tools"])


@router.get("/ai-status", response_model=AIProviderStatusResponse)
def get_ai_status(_: User = Depends(get_current_user)) -> AIProviderStatusResponse:
    """Report whether an external LLM API key is configured for generative tools."""
    provider, name = get_configured_llm_provider()
    if provider and name:
        return AIProviderStatusResponse(
            ai_configured=True,
            provider=name,
            message=f"AI generation active via {name}.",
        )
    return AIProviderStatusResponse(
        ai_configured=False,
        provider=None,
        message="AI generation is unavailable because no AI provider API key is configured.",
    )


@router.get("/cover-letters", response_model=list[CoverLetterResponse])
def list_cover_letters(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CoverLetterResponse]:
    items = list_cover_letters_for_user(db, current_user.id)
    return [CoverLetterResponse.model_validate(item) for item in items]


@router.post(
    "/cover-letters/generate",
    response_model=CoverLetterResponse,
    status_code=status.HTTP_201_CREATED,
)
async def generate_cover_letter(
    payload: CoverLetterGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CoverLetterResponse:
    try:
        record = await generate_cover_letter_for_user(
            db=db, user_id=current_user.id, job_id=payload.job_id
        )
    except AIConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    except AIProviderError as exc:
        headers = (
            {"Retry-After": str(exc.retry_after_seconds)}
            if exc.retry_after_seconds
            else None
        )
        raise HTTPException(
            status_code=exc.status_code, detail=str(exc), headers=headers
        ) from exc
    except ResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc

    return CoverLetterResponse.model_validate(record)


@router.put("/cover-letters/{cover_letter_id}", response_model=CoverLetterResponse)
def update_cover_letter(
    cover_letter_id: str,
    payload: CoverLetterUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CoverLetterResponse:
    record = update_cover_letter_for_user(
        db=db,
        user_id=current_user.id,
        cover_letter_id=cover_letter_id,
        content=payload.content,
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Cover letter not found."
        )
    return CoverLetterResponse.model_validate(record)


@router.delete("/cover-letters/{cover_letter_id}")
def delete_cover_letter(
    cover_letter_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    if not delete_cover_letter_for_user(db, current_user.id, cover_letter_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Cover letter not found."
        )
    return {"message": "Cover letter deleted"}


@router.get("/interviews", response_model=list[InterviewPrepSessionResponse])
def list_interview_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[InterviewPrepSessionResponse]:
    items = list_interview_prep_for_user(db, current_user.id)
    return [InterviewPrepSessionResponse.model_validate(item) for item in items]


@router.post(
    "/interviews/generate",
    response_model=InterviewPrepSessionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def generate_interview_session(
    payload: InterviewPrepGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewPrepSessionResponse:
    try:
        session = await generate_interview_prep_for_user(
            db=db, user_id=current_user.id, job_id=payload.job_id
        )
    except AIConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    except AIProviderError as exc:
        headers = (
            {"Retry-After": str(exc.retry_after_seconds)}
            if exc.retry_after_seconds
            else None
        )
        raise HTTPException(
            status_code=exc.status_code, detail=str(exc), headers=headers
        ) from exc
    except ResourceNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc

    return InterviewPrepSessionResponse.model_validate(session)


@router.delete("/interviews/{session_id}")
def delete_interview_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    if not delete_interview_prep_for_user(db, current_user.id, session_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview preparation session not found.",
        )
    return {"message": "Interview preparation session deleted"}


@router.get("/analytics", response_model=CareerAnalyticsResponse)
def get_career_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CareerAnalyticsResponse:
    return get_career_analytics_for_user(db, current_user.id)


@router.get("/skill-gaps", response_model=SkillGapResponse)
def get_skill_gaps(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SkillGapResponse:
    return get_skill_gaps_for_user(db, current_user.id)


@router.get("/notifications", response_model=NotificationsResponse)
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NotificationsResponse:
    return get_notifications_for_user(db, current_user.id)


@router.post("/notifications/{notification_key:path}/read")
def mark_notification_read(
    notification_key: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    mark_notification_read_for_user(db, current_user.id, notification_key)
    return {"message": "Notification marked as read"}


@router.post("/notifications/read-all")
def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    mark_all_notifications_read_for_user(db, current_user.id)
    return {"message": "All notifications marked as read"}
