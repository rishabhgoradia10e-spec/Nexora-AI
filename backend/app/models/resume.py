from sqlalchemy import Float, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Resume(Base, TimestampMixin, UUIDPrimaryKeyMixin):
    """Stores an authenticated user's uploaded resume text and extracted skills."""

    __tablename__ = "resumes"

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_type: Mapped[str] = mapped_column(String(20), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    extracted_text: Mapped[str] = mapped_column(Text, nullable=False)
    extracted_skills: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    custom_skills: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    experience_years: Mapped[float | None] = mapped_column(Float, nullable=True)
    detected_level: Mapped[str] = mapped_column(String(50), nullable=False, default="Mid")

    def __repr__(self) -> str:
        return f"<Resume id={self.id} user_id={self.user_id} file_name={self.file_name!r}>"


class JobMatchResult(Base, TimestampMixin, UUIDPrimaryKeyMixin):
    """Persisted explainable AI match score for a (user, job) pair."""

    __tablename__ = "job_match_results"
    __table_args__ = (
        UniqueConstraint("user_id", "job_id", name="uq_job_match_user_job"),
    )

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    job_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("jobs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    resume_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("resumes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    overall_score: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    skills_score: Mapped[int] = mapped_column(Integer, nullable=False)
    experience_score: Mapped[int] = mapped_column(Integer, nullable=False)
    matched_skills: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    missing_skills: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    extracted_job_skills: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    experience_alignment: Mapped[str] = mapped_column(String(255), nullable=False)
    reasons: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)

    def __repr__(self) -> str:
        return f"<JobMatchResult user_id={self.user_id} job_id={self.job_id} score={self.overall_score}>"
