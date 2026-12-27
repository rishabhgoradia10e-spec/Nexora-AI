from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.api.deps import get_current_user
from backend.app.database.session import get_db
from backend.app.models.user import User
from backend.app.schemas.profile import (
    UserProfileResponse,
    UserProfileUpdate,
    UserSettingsResponse,
    UserSettingsUpdate,
)
from backend.app.services.profile import (
    get_user_profile,
    get_user_settings,
    update_user_profile,
    update_user_settings,
)

profile_router = APIRouter(prefix="/profile", tags=["Profile"])
settings_router = APIRouter(prefix="/settings", tags=["Settings"])


@profile_router.get("", response_model=UserProfileResponse)
def read_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserProfileResponse:
    """Fetch the authenticated user's persisted profile."""
    return get_user_profile(db=db, user=current_user)


@profile_router.put("", response_model=UserProfileResponse)
def save_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserProfileResponse:
    """Update and persist the authenticated user's profile."""
    return update_user_profile(db=db, user=current_user, payload=payload)


@settings_router.get("", response_model=UserSettingsResponse)
def read_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserSettingsResponse:
    """Fetch the authenticated user's persisted preferences."""
    return get_user_settings(db=db, user=current_user)


@settings_router.put("", response_model=UserSettingsResponse)
def save_settings(
    payload: UserSettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserSettingsResponse:
    """Update and persist the authenticated user's preferences."""
    return update_user_settings(db=db, user=current_user, payload=payload)
