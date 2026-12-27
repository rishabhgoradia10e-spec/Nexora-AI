from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator

EmploymentType = Literal["Full-time", "Part-time", "Contract", "Internship"]
WorkplaceType = Literal["Remote", "Hybrid", "On-site"]
ExperienceLevel = Literal["Entry", "Mid", "Senior", "Lead"]


class JobCreate(BaseModel):
    """Schema for manually creating a new job listing."""

    title: str = Field(..., min_length=2, max_length=255)
    company: str = Field(..., min_length=2, max_length=255)
    location: str = Field(..., min_length=2, max_length=255)
    employment_type: EmploymentType
    workplace_type: WorkplaceType
    experience_level: ExperienceLevel
    salary_range: Optional[str] = Field(default=None, max_length=120)
    description: str = Field(..., min_length=10, max_length=10000)
    requirements: list[str] = Field(default_factory=list, max_length=30)
    apply_url: Optional[str] = Field(default=None, max_length=500)

    @field_validator("title", "company", "location", "description")
    @classmethod
    def strip_required_text(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("salary_range")
    @classmethod
    def clean_salary_range(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        return cleaned or None

    @field_validator("requirements")
    @classmethod
    def clean_requirements(cls, v: list[str]) -> list[str]:
        return [item.strip() for item in v if isinstance(item, str) and item.strip()]

    @field_validator("apply_url")
    @classmethod
    def validate_apply_url(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            return None
        if not (cleaned.startswith("http://") or cleaned.startswith("https://")):
            raise ValueError("Apply URL must start with http:// or https://")
        return cleaned


class JobResponse(BaseModel):
    """Public job listing representation including per-user bookmark status."""

    id: str
    title: str
    company: str
    location: str
    employment_type: str
    workplace_type: str
    experience_level: str
    salary_range: Optional[str] = None
    description: str
    requirements: list[str]
    apply_url: Optional[str] = None
    source: str
    is_saved: bool = False
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaginatedJobsResponse(BaseModel):
    """Paginated response wrapper for job discovery and saved jobs."""

    items: list[JobResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class SaveJobResponse(BaseModel):
    """Response returned when saving or unsaving a job."""

    job_id: str
    is_saved: bool


class JobProviderStatus(BaseModel):
    """Status of a registered external job-provider adapter."""

    name: str
    configured: bool
    description: str


class JobSyncRequest(BaseModel):
    """Optional parameters for syncing external job boards into PostgreSQL."""

    query: Optional[str] = Field(default=None, max_length=120)
    location: Optional[str] = Field(default=None, max_length=120)
    limit: int = Field(default=15, ge=1, le=50)
    provider: Optional[str] = Field(default=None, max_length=50)


class JobSyncProviderError(BaseModel):
    """Non-fatal error reported by a single external job provider during sync."""

    provider: str
    error: str


class JobSyncResponse(BaseModel):
    """Summary of an external job sync operation."""

    fetched_count: int
    imported_count: int
    skipped_duplicates: int
    providers_used: list[str]
    errors: list[JobSyncProviderError]
    jobs: list[JobResponse]
