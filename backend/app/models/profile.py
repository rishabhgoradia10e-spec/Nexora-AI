from typing import Any

from sqlalchemy import Boolean, ForeignKey, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class UserProfile(Base, TimestampMixin, UUIDPrimaryKeyMixin):
    """User-owned candidate profile persisted in PostgreSQL."""

    __tablename__ = "user_profiles"

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    headline: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    location: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    bio: Mapped[str] = mapped_column(Text, nullable=False, default="")
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    open_to_work: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    skills: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    experience: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    education: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)

    def __repr__(self) -> str:
        return f"<UserProfile id={self.id} user_id={self.user_id}>"


class UserSettings(Base, TimestampMixin, UUIDPrimaryKeyMixin):
    """User-owned platform and notification preferences persisted in PostgreSQL."""

    __tablename__ = "user_settings"

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    min_salary: Mapped[str] = mapped_column(String(64), nullable=False, default="")
    target_seniority: Mapped[str] = mapped_column(
        String(120),
        nullable=False,
        default="Senior Full-Stack Engineer",
    )
    remote_only: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    email_alerts: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    interview_reminders: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    def __repr__(self) -> str:
        return f"<UserSettings id={self.id} user_id={self.user_id}>"
