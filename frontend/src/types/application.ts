export type ApplicationStatus =
  | 'Wishlist'
  | 'Applied'
  | 'Assessment'
  | 'Interview'
  | 'Offer'
  | 'Rejected'

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Wishlist',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
]

export type ApplicationSortField =
  | 'updated_at'
  | 'application_date'
  | 'follow_up_date'
  | 'interview_date'
  | 'company'

export interface ApplicationRecord {
  id: string
  user_id: string
  job_id: string | null
  job_title: string
  company: string
  location: string
  application_date: string | null
  status: ApplicationStatus
  job_url: string | null
  notes: string | null
  follow_up_date: string | null
  interview_date: string | null
  created_at: string
  updated_at: string
}

export interface CreateApplicationPayload {
  job_id?: string | null
  job_title?: string
  company?: string
  location?: string
  application_date?: string | null
  status?: ApplicationStatus
  job_url?: string | null
  notes?: string | null
  follow_up_date?: string | null
  interview_date?: string | null
}

export interface UpdateApplicationPayload {
  job_title?: string
  company?: string
  location?: string
  application_date?: string | null
  status?: ApplicationStatus
  job_url?: string | null
  notes?: string | null
  follow_up_date?: string | null
  interview_date?: string | null
}

export interface ApplicationsListResponse {
  items: ApplicationRecord[]
  total: number
  counts_by_status: Record<ApplicationStatus, number>
}

// Legacy types retained for mockData.ts compatibility
export type ApplicationStage = 'saved' | 'applied' | 'screening' | 'interview' | 'offer' | 'rejected'

export interface JobApplication {
  id: string
  jobTitle: string
  company: string
  location: string
  stage: ApplicationStage
  appliedDate: string
  lastUpdated: string
  salary: string
  matchScore: number
  nextStep?: string
  nextDate?: string
  notes?: string
}
