from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.app.models.profile import UserProfile, UserSettings
from backend.app.models.user import User
from backend.app.schemas.profile import (
    UserProfileResponse,
    UserProfileUpdate,
    UserSettingsResponse,
    UserSettingsUpdate,
)


def _get_or_create_profile(db: Session, user: User) -> UserProfile:
    profile = db.scalar(select(UserProfile).where(UserProfile.user_id == user.id))
    if profile is None:
        profile = UserProfile(
            user_id=user.id,
            headline="",
            location="",
            bio="",
            open_to_work=True,
            skills=[],
            experience=[],
            education=[],
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def _to_profile_response(user: User, profile: UserProfile) -> UserProfileResponse:
    return UserProfileResponse(
        id=profile.id,
        user_id=user.id,
        full_name=user.full_name,
        email=user.email,
        headline=profile.headline,
        location=profile.location,
        bio=profile.bio,
        avatar_url=profile.avatar_url,
        open_to_work=profile.open_to_work,
        skills=profile.skills or [],
        experience=profile.experience or [],
        education=profile.education or [],
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


def get_user_profile(db: Session, user: User) -> UserProfileResponse:
    """Return the authenticated user's persisted profile, initializing defaults if needed."""
    profile = _get_or_create_profile(db, user)
    return _to_profile_response(user, profile)


def update_user_profile(
    db: Session, user: User, payload: UserProfileUpdate
) -> UserProfileResponse:
    """Update and persist the authenticated user's profile fields in PostgreSQL."""
    profile = _get_or_create_profile(db, user)

    if payload.full_name is not None:
        user.full_name = payload.full_name
    if payload.headline is not None:
        profile.headline = payload.headline
    if payload.location is not None:
        profile.location = payload.location
    if payload.bio is not None:
        profile.bio = payload.bio
    if payload.avatar_url is not None:
        profile.avatar_url = payload.avatar_url or None
    if payload.open_to_work is not None:
        profile.open_to_work = payload.open_to_work
    if payload.skills is not None:
        profile.skills = [item.model_dump() for item in payload.skills]
    if payload.experience is not None:
        profile.experience = [item.model_dump() for item in payload.experience]
    if payload.education is not None:
        profile.education = [item.model_dump() for item in payload.education]

    db.add(user)
    db.add(profile)
    db.commit()
    db.refresh(user)
    db.refresh(profile)
    return _to_profile_response(user, profile)


def _get_or_create_settings(db: Session, user: User) -> UserSettings:
    settings = db.scalar(select(UserSettings).where(UserSettings.user_id == user.id))
    if settings is None:
        settings = UserSettings(
            user_id=user.id,
            min_salary="",
            target_seniority="Senior Full-Stack Engineer",
            remote_only=True,
            email_alerts=True,
            interview_reminders=True,
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


def get_user_settings(db: Session, user: User) -> UserSettingsResponse:
    """Return the authenticated user's persisted settings, initializing defaults if needed."""
    settings = _get_or_create_settings(db, user)
    return UserSettingsResponse.model_validate(settings)


def update_user_settings(
    db: Session, user: User, payload: UserSettingsUpdate
) -> UserSettingsResponse:
    """Update and persist the authenticated user's settings in PostgreSQL."""
    settings = _get_or_create_settings(db, user)

    if payload.min_salary is not None:
        settings.min_salary = payload.min_salary
    if payload.target_seniority is not None:
        settings.target_seniority = payload.target_seniority
    if payload.remote_only is not None:
        settings.remote_only = payload.remote_only
    if payload.email_alerts is not None:
        settings.email_alerts = payload.email_alerts
    if payload.interview_reminders is not None:
        settings.interview_reminders = payload.interview_reminders

    db.add(settings)
    db.commit()
    db.refresh(settings)
    return UserSettingsResponse.model_validate(settings)
