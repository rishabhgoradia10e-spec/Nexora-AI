export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Internship'
export type WorkplaceType = 'Remote' | 'Hybrid' | 'On-site'
export type ExperienceLevel = 'Entry' | 'Mid' | 'Senior' | 'Lead'

export interface JobRecord {
  id: string
  title: string
  company: string
  location: string
  employment_type: EmploymentType | string
  workplace_type: WorkplaceType | string
  experience_level: ExperienceLevel | string
  salary_range: string | null
  description: string
  requirements: string[]
  apply_url: string | null
  source: string
  is_saved: boolean
  created_at: string
  updated_at: string
}

export interface CreateJobPayload {
  title: string
  company: string
  location: string
  employment_type: EmploymentType
  workplace_type: WorkplaceType
  experience_level: ExperienceLevel
  salary_range?: string
  description: string
  requirements: string[]
  apply_url?: string
}

export interface PaginatedJobsResponse {
  items: JobRecord[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface JobProviderStatus {
  name: string
  configured: boolean
  description: string
}

export interface JobSyncRequest {
  query?: string
  location?: string
  limit?: number
  provider?: string
}

export interface JobSyncProviderError {
  provider: string
  error: string
}

export interface JobSyncResponse {
  fetched_count: number
  imported_count: number
  skipped_duplicates: number
  providers_used: string[]
  errors: JobSyncProviderError[]
  jobs: JobRecord[]
}

export interface JobMatchBreakdown {
  overallScore: number
  skillsMatch: number
  experienceMatch: number
  salaryMatch: number
  matchingKeywords: string[]
  missingKeywords: string[]
}

export interface JobListing {
  id: string
  title: string
  company: string
  logoUrl?: string
  location: string
  workplaceType: 'Remote' | 'Hybrid' | 'On-site'
  employmentType: 'Full-time' | 'Contract' | 'Part-time'
  salaryRange: string
  postedDate: string
  description: string
  requirements: string[]
  matchScore: number
  matchBreakdown?: JobMatchBreakdown
  bookmarked?: boolean
  applied?: boolean
}
