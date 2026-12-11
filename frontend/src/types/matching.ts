export interface ResumeRecord {
  id: string
  file_name: string
  file_type: string
  file_size: number
  extracted_skills: string[]
  custom_skills: string[]
  experience_years: number | null
  detected_level: string
  text_preview: string
  created_at: string
  updated_at: string
}

export interface JobMatchItem {
  job_id: string
  title: string
  company: string
  location: string
  employment_type: string
  workplace_type: string
  experience_level: string
  salary_range: string | null
  apply_url: string | null
  is_saved: boolean
  overall_score: number
  skills_score: number
  experience_score: number
  matched_skills: string[]
  missing_skills: string[]
  extracted_job_skills: string[]
  experience_alignment: string
  reasons: string[]
}

export interface JobMatchesResponse {
  has_resume: boolean
  resume: ResumeRecord | null
  items: JobMatchItem[]
  total: number
}
