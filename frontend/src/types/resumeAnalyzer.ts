export interface ATSSuggestionItem {
  category: string
  priority: string
  title: string
  detail: string
}

export interface ResumeAnalysisData {
  resume_id: string
  file_name: string
  file_type: string
  file_size: number
  detected_level: string
  experience_years: number | null
  overall_score: number
  keyword_score: number
  impact_score: number
  structure_score: number
  readability_score: number
  word_count: number
  readability_grade: string
  matched_keywords: string[]
  detected_sections: string[]
  missing_sections: string[]
  quantified_bullets_count: number
  total_bullets_count: number
  suggestions: ATSSuggestionItem[]
  text_preview: string
  updated_at: string
}
