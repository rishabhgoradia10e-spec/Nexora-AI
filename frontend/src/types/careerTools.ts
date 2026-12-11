export interface AIProviderStatus {
  ai_configured: boolean
  provider: string | null
  message: string
}

export interface CoverLetterRecord {
  id: string
  job_id: string | null
  job_title: string
  company: string
  content: string
  provider: string
  created_at: string
  updated_at: string
}

export interface InterviewQuestionItem {
  question: string
  suggested_answer: string
}

export interface InterviewPrepSession {
  id: string
  job_id: string | null
  job_title: string
  company: string
  technical_questions: InterviewQuestionItem[]
  hr_questions: InterviewQuestionItem[]
  preparation_tips: string[]
  provider: string
  created_at: string
  updated_at: string
}

export interface StatusDistributionItem {
  status: string
  count: number
  percentage: number
}

export interface ActivityPoint {
  date: string
  count: number
}

export interface CareerAnalyticsData {
  total_applications: number
  submitted_applications: number
  interview_count: number
  offer_count: number
  interview_conversion_rate: number
  offer_conversion_rate: number
  total_saved_jobs: number
  average_match_score: number | null
  status_distribution: StatusDistributionItem[]
  activity_over_time: ActivityPoint[]
}

export interface SkillGapItem {
  skill: string
  demand_count: number
  demand_share_pct: number
  resource_title: string | null
  resource_url: string | null
}

export interface SkillGapData {
  has_resume: boolean
  total_jobs_analyzed: number
  items: SkillGapItem[]
}

export interface NotificationItem {
  key: string
  type: 'interview_upcoming' | 'followup_due' | 'followup_overdue'
  title: string
  description: string
  due_date: string
  application_id: string
  is_read: boolean
}

export interface NotificationsData {
  unread_count: number
  items: NotificationItem[]
}
