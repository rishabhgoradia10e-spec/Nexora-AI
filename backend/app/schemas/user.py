import re
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, computed_field, field_validator

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")
CURRENT_LEGAL_VERSION = "2026-12-28"


def _validate_email(value: str) -> str:
    cleaned = value.strip().lower()
    if not EMAIL_REGEX.match(cleaned):
        raise ValueError("Please provide a valid email address.")
    return cleaned


class UserRegister(BaseModel):
    """Schema for registering a new user account."""

    full_name: str = Field(..., min_length=2, max_length=255)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    accept_terms: bool = Field(default=True)
    acknowledge_privacy: bool = Field(default=True)
    legal_version: Optional[str] = Field(default=CURRENT_LEGAL_VERSION, max_length=32)

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        return _validate_email(v)

    @field_validator("accept_terms")
    @classmethod
    def validate_accept_terms(cls, v: bool) -> bool:
        if not v:
            raise ValueError("You must accept the Terms & Conditions to register.")
        return v

    @field_validator("acknowledge_privacy")
    @classmethod
    def validate_acknowledge_privacy(cls, v: bool) -> bool:
        if not v:
            raise ValueError("You must acknowledge the Privacy Policy to register.")
        return v


class AcceptLegalRequest(BaseModel):
    """Schema for existing users to accept updated Terms & Conditions and acknowledge Privacy Policy."""

    accept_terms: bool
    acknowledge_privacy: bool

    @field_validator("accept_terms")
    @classmethod
    def validate_accept_terms(cls, v: bool) -> bool:
        if not v:
            raise ValueError("You must accept the updated Terms & Conditions.")
        return v

    @field_validator("acknowledge_privacy")
    @classmethod
    def validate_acknowledge_privacy(cls, v: bool) -> bool:
        if not v:
            raise ValueError("You must acknowledge the updated Privacy Policy.")
        return v


class UserLogin(BaseModel):
    """Schema for user login with email and password."""

    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        return _validate_email(v)


class UserResponse(BaseModel):
    """Public user schema returned by auth endpoints (never exposes password hash)."""

    id: str
    full_name: str
    email: str
    is_active: bool
    terms_accepted_at: Optional[datetime] = None
    # Records timestamp of Privacy Policy acknowledgement (column name preserved for migration compatibility)
    privacy_accepted_at: Optional[datetime] = None
    legal_version: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    @computed_field
    @property
    def requires_legal_reacceptance(self) -> bool:
        return self.legal_version != CURRENT_LEGAL_VERSION or self.terms_accepted_at is None

    model_config = ConfigDict(from_attributes=True)
