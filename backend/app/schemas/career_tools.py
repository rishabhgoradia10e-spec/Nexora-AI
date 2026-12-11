from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


class AIProviderStatusResponse(BaseModel):
    ai_configured: bool
    provider: Optional[str] = None
    message: str


class CoverLetterGenerateRequest(BaseModel):
    job_id: str = Field(..., min_length=1, max_length=36)


class CoverLetterUpdateRequest(BaseModel):
    content: str = Field(..., min_length=10, max_length=15000)


class CoverLetterResponse(BaseModel):
    id: str
    job_id: Optional[str] = None
    job_title: str
    company: str
    content: str
    provider: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class InterviewPrepGenerateRequest(BaseModel):
    job_id: str = Field(..., min_length=1, max_length=36)


class InterviewQuestionItem(BaseModel):
    question: str
    suggested_answer: str


class InterviewPrepSessionResponse(BaseModel):
    id: str
    job_id: Optional[str] = None
    job_title: str
    company: str
    technical_questions: list[InterviewQuestionItem]
    hr_questions: list[InterviewQuestionItem]
    preparation_tips: list[str]
    provider: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StatusDistributionItem(BaseModel):
    status: str
    count: int
    percentage: float


class ActivityPoint(BaseModel):
    date: str
    count: int


class CareerAnalyticsResponse(BaseModel):
    total_applications: int
    submitted_applications: int
    interview_count: int
    offer_count: int
    interview_conversion_rate: float
    offer_conversion_rate: float
    total_saved_jobs: int
    average_match_score: Optional[float] = None
    status_distribution: list[StatusDistributionItem]
    activity_over_time: list[ActivityPoint]


class SkillGapItem(BaseModel):
    skill: str
    demand_count: int
    demand_share_pct: float
    resource_title: Optional[str] = None
    resource_url: Optional[str] = None


class SkillGapResponse(BaseModel):
    has_resume: bool
    total_jobs_analyzed: int
    items: list[SkillGapItem]


NotificationType = Literal["interview_upcoming", "followup_due", "followup_overdue"]


class NotificationItem(BaseModel):
    key: str
    type: NotificationType
    title: str
    description: str
    due_date: str
    application_id: str
    is_read: bool


class NotificationsResponse(BaseModel):
    unread_count: int
    items: list[NotificationItem]
