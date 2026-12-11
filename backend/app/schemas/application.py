from datetime import date, datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator

ApplicationStatus = Literal[
    "Wishlist",
    "Applied",
    "Assessment",
    "Interview",
    "Offer",
    "Rejected",
]

APPLICATION_STATUSES: tuple[ApplicationStatus, ...] = (
    "Wishlist",
    "Applied",
    "Assessment",
    "Interview",
    "Offer",
    "Rejected",
)


def _clean_optional_url(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    cleaned = v.strip()
    if not cleaned:
        return None
    if not (cleaned.startswith("http://") or cleaned.startswith("https://")):
        raise ValueError("Job URL must start with http:// or https://")
    return cleaned


class ApplicationCreate(BaseModel):
    """Payload for creating a manual or job-linked application."""

    job_id: Optional[str] = Field(default=None, max_length=36)
    job_title: Optional[str] = Field(default=None, min_length=2, max_length=255)
    company: Optional[str] = Field(default=None, min_length=2, max_length=255)
    location: Optional[str] = Field(default="Remote", max_length=255)
    application_date: Optional[date] = None
    status: ApplicationStatus = "Applied"
    job_url: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=5000)
    follow_up_date: Optional[date] = None
    interview_date: Optional[date] = None

    @field_validator("job_title", "company", "location")
    @classmethod
    def strip_text(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        return cleaned or None

    @field_validator("job_url")
    @classmethod
    def validate_url(cls, v: Optional[str]) -> Optional[str]:
        return _clean_optional_url(v)

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        return cleaned or None


class ApplicationUpdate(BaseModel):
    """Payload for editing an existing application."""

    job_title: Optional[str] = Field(default=None, min_length=2, max_length=255)
    company: Optional[str] = Field(default=None, min_length=2, max_length=255)
    location: Optional[str] = Field(default=None, min_length=1, max_length=255)
    application_date: Optional[date] = None
    status: Optional[ApplicationStatus] = None
    job_url: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=5000)
    follow_up_date: Optional[date] = None
    interview_date: Optional[date] = None

    @field_validator("job_title", "company", "location")
    @classmethod
    def strip_text(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("job_url")
    @classmethod
    def validate_url(cls, v: Optional[str]) -> Optional[str]:
        return _clean_optional_url(v)


class ApplicationStatusUpdate(BaseModel):
    """Payload for updating only an application's Kanban status."""

    status: ApplicationStatus


class ApplicationResponse(BaseModel):
    """Public representation of a user's job application."""

    id: str
    user_id: str
    job_id: Optional[str] = None
    job_title: str
    company: str
    location: str
    application_date: Optional[date] = None
    status: ApplicationStatus
    job_url: Optional[str] = None
    notes: Optional[str] = None
    follow_up_date: Optional[date] = None
    interview_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ApplicationsListResponse(BaseModel):
    """List of applications with per-status counts for the authenticated user."""

    items: list[ApplicationResponse]
    total: int
    counts_by_status: dict[str, int]
