from sqlalchemy import ForeignKey, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class CoverLetter(Base, TimestampMixin, UUIDPrimaryKeyMixin):
    """User-owned job-specific cover letter stored in PostgreSQL."""

    __tablename__ = "cover_letters"

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    job_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("jobs.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    job_title: Mapped[str] = mapped_column(String(255), nullable=False)
    company: Mapped[str] = mapped_column(String(255), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    provider: Mapped[str] = mapped_column(String(50), nullable=False, default="manual")

    def __repr__(self) -> str:
        return f"<CoverLetter id={self.id} user_id={self.user_id} company={self.company!r}>"


class InterviewPrepSession(Base, TimestampMixin, UUIDPrimaryKeyMixin):
    """User-owned saved interview preparation session."""

    __tablename__ = "interview_prep_sessions"

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    job_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("jobs.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    job_title: Mapped[str] = mapped_column(String(255), nullable=False)
    company: Mapped[str] = mapped_column(String(255), nullable=False)
    technical_questions: Mapped[list[dict[str, str]]] = mapped_column(
        JSON, nullable=False, default=list
    )
    hr_questions: Mapped[list[dict[str, str]]] = mapped_column(
        JSON, nullable=False, default=list
    )
    preparation_tips: Mapped[list[str]] = mapped_column(
        JSON, nullable=False, default=list
    )
    provider: Mapped[str] = mapped_column(String(50), nullable=False, default="manual")

    def __repr__(self) -> str:
        return f"<InterviewPrepSession id={self.id} user_id={self.user_id} job_title={self.job_title!r}>"


class NotificationRead(Base, TimestampMixin, UUIDPrimaryKeyMixin):
    """Tracks which reminder notifications a user has marked as read."""

    __tablename__ = "notification_reads"
    __table_args__ = (
        UniqueConstraint("user_id", "notification_key", name="uq_notification_reads_user_key"),
    )

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    notification_key: Mapped[str] = mapped_column(
        String(120), nullable=False, index=True
    )

    def __repr__(self) -> str:
        return f"<NotificationRead user_id={self.user_id} key={self.notification_key!r}>"
