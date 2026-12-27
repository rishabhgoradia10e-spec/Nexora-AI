# SQLAlchemy ORM Models Registry
# Export all domain models here so that Alembic and metadata reflection can discover them.
from backend.app.models.application import Application
from backend.app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin
from backend.app.models.career_tools import (
    CoverLetter,
    InterviewPrepSession,
    NotificationRead,
)
from backend.app.models.job import Job, SavedJob
from backend.app.models.profile import UserProfile, UserSettings
from backend.app.models.resume import JobMatchResult, Resume, ResumeAnalysis
from backend.app.models.user import User

__all__ = [
    "Base",
    "TimestampMixin",
    "UUIDPrimaryKeyMixin",
    "User",
    "UserProfile",
    "UserSettings",
    "Job",
    "SavedJob",
    "Resume",
    "ResumeAnalysis",
    "JobMatchResult",
    "Application",
    "CoverLetter",
    "InterviewPrepSession",
    "NotificationRead",
]
