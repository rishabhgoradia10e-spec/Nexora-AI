from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SkillItemSchema(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    category: Literal["technical", "soft", "domain"] = "technical"
    level: Literal["Expert", "Advanced", "Intermediate"] = "Intermediate"
    endorsedByAI: bool = False

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Skill name cannot be empty.")
        return cleaned


class WorkExperienceSchema(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    company: str = Field(min_length=1, max_length=255)
    role: str = Field(min_length=1, max_length=255)
    location: str = Field(default="", max_length=255)
    startDate: str = Field(min_length=1, max_length=50)
    endDate: str = Field(default="Present", max_length=50)
    current: bool = False
    description: list[str] = Field(default_factory=list)

    @field_validator("company", "role", "startDate")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty.")
        return cleaned

    @field_validator("location", "endDate")
    @classmethod
    def strip_optional_text(cls, value: str) -> str:
        return value.strip()

    @field_validator("description")
    @classmethod
    def clean_bullets(cls, bullets: list[str]) -> list[str]:
        return [b.strip() for b in bullets if isinstance(b, str) and b.strip()]


class EducationSchema(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    institution: str = Field(min_length=1, max_length=255)
    degree: str = Field(min_length=1, max_length=255)
    field: str = Field(default="", max_length=255)
    graduationYear: str = Field(default="", max_length=20)

    @field_validator("institution", "degree")
    @classmethod
    def strip_required_edu(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty.")
        return cleaned

    @field_validator("field", "graduationYear")
    @classmethod
    def strip_optional_edu(cls, value: str) -> str:
        return value.strip()


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    headline: Optional[str] = Field(default=None, max_length=255)
    location: Optional[str] = Field(default=None, max_length=255)
    bio: Optional[str] = Field(default=None, max_length=5000)
    avatar_url: Optional[str] = Field(default=None, max_length=3_000_000)
    open_to_work: Optional[bool] = None
    skills: Optional[list[SkillItemSchema]] = None
    experience: Optional[list[WorkExperienceSchema]] = None
    education: Optional[list[EducationSchema]] = None

    @field_validator("avatar_url")
    @classmethod
    def validate_avatar_url(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return ""
        allowed_prefixes = (
            "data:image/png;base64,",
            "data:image/jpeg;base64,",
            "data:image/jpg;base64,",
            "data:image/webp;base64,",
            "data:image/gif;base64,",
        )
        if not cleaned.startswith(allowed_prefixes):
            raise ValueError(
                "Profile photo must be a PNG, JPEG, WEBP, or GIF image."
            )
        return cleaned

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned

    @field_validator("headline", "location", "bio")
    @classmethod
    def strip_text_fields(cls, value: Optional[str]) -> Optional[str]:
        return value.strip() if value is not None else None


class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    full_name: str
    email: str
    headline: str
    location: str
    bio: str
    avatar_url: Optional[str] = None
    open_to_work: bool
    skills: list[SkillItemSchema]
    experience: list[WorkExperienceSchema]
    education: list[EducationSchema]
    created_at: datetime
    updated_at: datetime


class UserSettingsUpdate(BaseModel):
    min_salary: Optional[str] = Field(default=None, max_length=64)
    target_seniority: Optional[str] = Field(default=None, min_length=1, max_length=120)
    remote_only: Optional[bool] = None
    email_alerts: Optional[bool] = None
    interview_reminders: Optional[bool] = None

    @field_validator("min_salary")
    @classmethod
    def strip_min_salary(cls, value: Optional[str]) -> Optional[str]:
        return value.strip() if value is not None else None

    @field_validator("target_seniority")
    @classmethod
    def validate_seniority(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Target seniority cannot be empty.")
        return cleaned


class UserSettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    min_salary: str
    target_seniority: str
    remote_only: bool
    email_alerts: bool
    interview_reminders: bool
    created_at: datetime
    updated_at: datetime
