from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ResumeResponse(BaseModel):
    """Public representation of a user's uploaded resume and extracted skills."""

    id: str
    file_name: str
    file_type: str
    file_size: int
    extracted_skills: list[str]
    custom_skills: list[str]
    experience_years: Optional[float] = None
    detected_level: str
    text_preview: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ResumeSkillsUpdate(BaseModel):
    """Payload for updating/correcting extracted resume skills."""

    skills: list[str] = Field(..., max_length=100)
    experience_years: Optional[float] = Field(default=None, ge=0, le=50)

    @field_validator("skills")
    @classmethod
    def clean_skills(cls, v: list[str]) -> list[str]:
        cleaned: list[str] = []
        seen: set[str] = set()
        for item in v:
            s = item.strip()
            if s and s.lower() not in seen:
                seen.add(s.lower())
                cleaned.append(s)
        return cleaned


class JobMatchItem(BaseModel):
    """Explainable match result combining PostgreSQL job details and score breakdown."""

    job_id: str
    title: str
    company: str
    location: str
    employment_type: str
    workplace_type: str
    experience_level: str
    salary_range: Optional[str] = None
    apply_url: Optional[str] = None
    is_saved: bool = False
    overall_score: int
    skills_score: int
    experience_score: int
    matched_skills: list[str]
    missing_skills: list[str]
    extracted_job_skills: list[str]
    experience_alignment: str
    reasons: list[str]


class JobMatchesResponse(BaseModel):
    """Ranked list of job matches for the authenticated user."""

    has_resume: bool
    resume: Optional[ResumeResponse] = None
    items: list[JobMatchItem]
    total: int
