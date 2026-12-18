from sqlalchemy import Float, ForeignKey, Integer, JSON, LargeBinary, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from backend.app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Resume(Base, TimestampMixin, UUIDPrimaryKeyMixin):
    """Stores an authenticated user's uploaded resume file, text, and extracted skills."""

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
    file_content: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    extracted_text: Mapped[str] = mapped_column(Text, nullable=False)
    extracted_skills: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    custom_skills: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    experience_years: Mapped[float | None] = mapped_column(Float, nullable=True)
    detected_level: Mapped[str] = mapped_column(String(50), nullable=False, default="Mid")

    def __repr__(self) -> str:
        return f"<Resume id={self.id} user_id={self.user_id} file_name={self.file_name!r}>"


class ResumeAnalysis(Base, TimestampMixin, UUIDPrimaryKeyMixin):
    """Persisted ATS compatibility analysis for an authenticated user's resume."""

    __tablename__ = "resume_analyses"

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    resume_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("resumes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    overall_score: Mapped[int] = mapped_column(Integer, nullable=False)
    keyword_score: Mapped[int] = mapped_column(Integer, nullable=False)
    impact_score: Mapped[int] = mapped_column(Integer, nullable=False)
    structure_score: Mapped[int] = mapped_column(Integer, nullable=False)
    readability_score: Mapped[int] = mapped_column(Integer, nullable=False)
    word_count: Mapped[int] = mapped_column(Integer, nullable=False)
    readability_grade: Mapped[str] = mapped_column(String(80), nullable=False)
    matched_keywords: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    detected_sections: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    missing_sections: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    quantified_bullets_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_bullets_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    suggestions: Mapped[list[dict[str, str]]] = mapped_column(JSON, nullable=False, default=list)

    def __repr__(self) -> str:
        return f"<ResumeAnalysis id={self.id} user_id={self.user_id} score={self.overall_score}>"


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
