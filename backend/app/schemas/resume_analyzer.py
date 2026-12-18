from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class ATSSuggestionItem(BaseModel):
    category: str
    priority: str
    title: str
    detail: str


class ResumeAnalysisResponse(BaseModel):
    """Combined persisted resume metadata and real ATS compatibility analysis."""

    resume_id: str
    file_name: str
    file_type: str
    file_size: int
    detected_level: str
    experience_years: Optional[float] = None
    overall_score: int
    keyword_score: int
    impact_score: int
    structure_score: int
    readability_score: int
    word_count: int
    readability_grade: str
    matched_keywords: list[str]
    detected_sections: list[str]
    missing_sections: list[str]
    quantified_bullets_count: int
    total_bullets_count: int
    suggestions: list[ATSSuggestionItem]
    text_preview: str
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
