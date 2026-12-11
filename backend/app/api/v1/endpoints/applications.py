from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.app.api.deps import get_current_user
from backend.app.database.session import get_db
from backend.app.models.user import User
from backend.app.schemas.application import (
    ApplicationCreate,
    ApplicationResponse,
    ApplicationsListResponse,
    ApplicationStatus,
    ApplicationStatusUpdate,
    ApplicationUpdate,
)
from backend.app.services.application import (
    DuplicateApplicationError,
    JobNotFoundError,
    SortField,
    SortOrder,
    ValidationApplicationError,
    create_application_for_user,
    delete_application_for_user,
    get_user_application,
    list_applications_for_user,
    update_application_for_user,
    update_application_status_for_user,
)

router = APIRouter(prefix="/applications", tags=["Applications"])


@router.get("", response_model=ApplicationsListResponse)
def list_applications(
    q: Optional[str] = Query(default=None, max_length=120),
    status_filter: Optional[ApplicationStatus] = Query(default=None, alias="status"),
    sort_by: SortField = Query(default="updated_at"),
    sort_order: SortOrder = Query(default="desc"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationsListResponse:
    """List applications for the currently authenticated user."""
    items, counts = list_applications_for_user(
        db=db,
        user_id=current_user.id,
        q=q,
        status_filter=status_filter,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    return ApplicationsListResponse(
        items=[ApplicationResponse.model_validate(item) for item in items],
        total=sum(counts.values()),
        counts_by_status=counts,
    )


@router.post("", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
def create_application(
    payload: ApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    """Create a manual or job-linked application for the authenticated user."""
    try:
        record = create_application_for_user(db=db, user_id=current_user.id, payload=payload)
    except JobNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except DuplicateApplicationError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except ValidationApplicationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(exc)
        ) from exc

    return ApplicationResponse.model_validate(record)


@router.get("/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    """Get details of an application owned by the authenticated user."""
    record = get_user_application(db=db, user_id=current_user.id, application_id=application_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found.",
        )
    return ApplicationResponse.model_validate(record)


@router.put("/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    payload: ApplicationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    """Edit application details for an application owned by the authenticated user."""
    record = update_application_for_user(
        db=db, user_id=current_user.id, application_id=application_id, payload=payload
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found.",
        )
    return ApplicationResponse.model_validate(record)


@router.patch("/{application_id}/status", response_model=ApplicationResponse)
def update_application_status(
    application_id: str,
    payload: ApplicationStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationResponse:
    """Update only the Kanban status of an application owned by the authenticated user."""
    record = update_application_status_for_user(
        db=db,
        user_id=current_user.id,
        application_id=application_id,
        new_status=payload.status,
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found.",
        )
    return ApplicationResponse.model_validate(record)


@router.delete("/{application_id}")
def delete_application(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Delete an application owned by the authenticated user."""
    deleted = delete_application_for_user(
        db=db, user_id=current_user.id, application_id=application_id
    )
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found.",
        )
    return {"message": "Application deleted successfully"}
