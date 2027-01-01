import { HealthResponse } from '../types/health'
import {
  CreateJobPayload,
  EmploymentType,
  ExperienceLevel,
  JobProviderStatus,
  JobRecord,
  JobSyncRequest,
  JobSyncResponse,
  PaginatedJobsResponse,
  WorkplaceType,
} from '../types/job'
import { JobMatchesResponse, ResumeRecord } from '../types/matching'
import {
  ApplicationRecord,
  ApplicationsListResponse,
  ApplicationSortField,
  ApplicationStatus,
  CreateApplicationPayload,
  UpdateApplicationPayload,
} from '../types/application'
import {
  AIProviderStatus,
  CareerAnalyticsData,
  CoverLetterRecord,
  InterviewPrepSession,
  NotificationsData,
  SkillGapData,
} from '../types/careerTools'
import { ResumeAnalysisData } from '../types/resumeAnalyzer'
import { Education, SkillItem, UserProfile, UserSettings, WorkExperience } from '../types/user'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

export interface AuthUserResponse {
  id: string
  full_name: string
  email: string
  is_active: boolean
  terms_accepted_at?: string | null
  privacy_accepted_at?: string | null
  legal_version?: string | null
  requires_legal_reacceptance?: boolean
  created_at: string
  updated_at: string
}

export interface JobQueryParams {
  q?: string
  location?: string
  employment_type?: EmploymentType | ''
  workplace_type?: WorkplaceType | ''
  experience_level?: ExperienceLevel | ''
  saved_only?: boolean
  page?: number
  page_size?: number
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json()
    if (typeof data?.detail === 'string') {
      return data.detail
    }
    if (Array.isArray(data?.detail) && data.detail.length > 0 && typeof data.detail[0]?.msg === 'string') {
      return data.detail[0].msg
    }
    if (Array.isArray(data?.error?.details) && data.error.details.length > 0) {
      const first = data.error.details[0]
      if (typeof first?.msg === 'string') {
        return first.msg
      }
    }
    if (typeof data?.error?.message === 'string') {
      return data.error.message
    }
    if (typeof data?.message === 'string') {
      return data.message
    }
  } catch {
    // Ignore non-JSON error bodies
  }
  return fallback
}

function buildJobQueryString(params: JobQueryParams): string {
  const search = new URLSearchParams()
  if (params.q?.trim()) search.set('q', params.q.trim())
  if (params.location?.trim()) search.set('location', params.location.trim())
  if (params.employment_type) search.set('employment_type', params.employment_type)
  if (params.workplace_type) search.set('workplace_type', params.workplace_type)
  if (params.experience_level) search.set('experience_level', params.experience_level)
  if (params.saved_only) search.set('saved_only', 'true')
  if (params.page) search.set('page', String(params.page))
  if (params.page_size) search.set('page_size', String(params.page_size))
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export class ApiService {
  /**
   * Fetch backend system health check with bounded cold-start retries (up to 5 retries
   * on 502/503/504 or network errors while Render wakes from sleep).
   */
  static async checkHealth(options?: {
    onRetry?: (retryAttempt: number, maxRetries: number) => void
    signal?: AbortSignal
  }): Promise<HealthResponse> {
    const url = `${API_BASE_URL}/health`
    const maxRetries = 5
    const retryableStatuses = new Set([502, 503, 504])

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (options?.signal?.aborted) {
        throw new DOMException('Health check aborted', 'AbortError')
      }

      const attemptController = new AbortController()
      const timeoutId = setTimeout(() => attemptController.abort(), 15000)
      const onOuterAbort = () => attemptController.abort()
      options?.signal?.addEventListener('abort', onOuterAbort, { once: true })

      try {
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            Accept: 'application/json',
          },
          credentials: 'include',
          signal: attemptController.signal,
        })

        if (response.ok) {
          return response.json()
        }

        if (!retryableStatuses.has(response.status) || attempt === maxRetries) {
          throw new Error(`Health check request failed with HTTP status ${response.status}`)
        }
      } catch (err) {
        if (options?.signal?.aborted) {
          throw err
        }
        const isRetryableNetworkOrTimeout =
          err instanceof TypeError ||
          (err instanceof DOMException && err.name === 'AbortError') ||
          (err instanceof Error &&
            (err.message.includes('HTTP status 502') ||
              err.message.includes('HTTP status 503') ||
              err.message.includes('HTTP status 504')))
        if (!isRetryableNetworkOrTimeout || attempt === maxRetries) {
          throw err instanceof Error
            ? err
            : new Error('Unable to connect to Nexora backend.')
        }
      } finally {
        clearTimeout(timeoutId)
        options?.signal?.removeEventListener('abort', onOuterAbort)
      }

      const retryNumber = attempt + 1
      options?.onRetry?.(retryNumber, maxRetries)
      const delayMs = Math.min(2000 + attempt * 1500, 8000)
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, delayMs)
        options?.signal?.addEventListener(
          'abort',
          () => {
            clearTimeout(timer)
            reject(new DOMException('Health check aborted', 'AbortError'))
          },
          { once: true }
        )
      })
    }

    throw new Error('Unable to connect to Nexora backend.')
  }

  static async register(
    fullName: string,
    email: string,
    password: string,
    acceptTerms = true,
    acknowledgePrivacy = true
  ): Promise<AuthUserResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        full_name: fullName,
        email,
        password,
        accept_terms: acceptTerms,
        acknowledge_privacy: acknowledgePrivacy,
        legal_version: '2026-12-28',
      }),
    })

    if (!response.ok) {
      const message = await parseErrorMessage(response, 'Registration failed. Please try again.')
      throw new Error(message)
    }

    return response.json()
  }

  static async login(email: string, password: string): Promise<AuthUserResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    })

    if (!response.ok) {
      const message = await parseErrorMessage(response, 'Invalid email or password.')
      throw new Error(message)
    }

    return response.json()
  }

  static async logout(): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
      },
      credentials: 'include',
    })

    if (!response.ok) {
      const message = await parseErrorMessage(response, 'Logout failed.')
      throw new Error(message)
    }
  }

  static async getCurrentUser(): Promise<AuthUserResponse | null> {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
      credentials: 'include',
    })

    if (response.status === 401) {
      return null
    }

    if (!response.ok) {
      const message = await parseErrorMessage(response, 'Failed to verify session.')
      throw new Error(message)
    }

    return response.json()
  }

  static async acceptLegalUpdates(): Promise<AuthUserResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/accept-legal`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        accept_terms: true,
        acknowledge_privacy: true,
      }),
    })

    if (!response.ok) {
      const message = await parseErrorMessage(
        response,
        'Failed to record legal acceptance.'
      )
      throw new Error(message)
    }

    return response.json()
  }

  static async getJobs(params: JobQueryParams = {}): Promise<PaginatedJobsResponse> {
    const qs = buildJobQueryString(params)
    const response = await fetch(`${API_BASE_URL}/jobs${qs}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to load job listings.'))
    }
    return response.json()
  }

  static async getSavedJobs(params: JobQueryParams = {}): Promise<PaginatedJobsResponse> {
    const qs = buildJobQueryString(params)
    const response = await fetch(`${API_BASE_URL}/jobs/saved${qs}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to load saved jobs.'))
    }
    return response.json()
  }

  static async getJobDetail(jobId: string): Promise<JobRecord> {
    const response = await fetch(`${API_BASE_URL}/jobs/${jobId}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to load job details.'))
    }
    return response.json()
  }

  static async createJob(payload: CreateJobPayload): Promise<JobRecord> {
    const response = await fetch(`${API_BASE_URL}/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to create job listing.'))
    }
    return response.json()
  }

  static async syncJobs(payload: JobSyncRequest = {}): Promise<JobSyncResponse> {
    const response = await fetch(`${API_BASE_URL}/jobs/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to sync external jobs.'))
    }
    return response.json()
  }

  static async saveJob(jobId: string): Promise<{ job_id: string; is_saved: boolean }> {
    const response = await fetch(`${API_BASE_URL}/jobs/${jobId}/save`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to save job.'))
    }
    return response.json()
  }

  static async unsaveJob(jobId: string): Promise<{ job_id: string; is_saved: boolean }> {
    const response = await fetch(`${API_BASE_URL}/jobs/${jobId}/save`, {
      method: 'DELETE',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to remove saved job.'))
    }
    return response.json()
  }

  static async getJobProviders(): Promise<JobProviderStatus[]> {
    const response = await fetch(`${API_BASE_URL}/jobs/providers`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })

    if (!response.ok) {
      return []
    }
    return response.json()
  }

  static async uploadResume(file: File): Promise<ResumeRecord> {
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch(`${API_BASE_URL}/matching/resume`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to upload and parse resume.'))
    }
    return response.json()
  }

  static async updateResumeSkills(
    skills: string[],
    experienceYears?: number | null
  ): Promise<ResumeRecord> {
    const response = await fetch(`${API_BASE_URL}/matching/resume/skills`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        skills,
        experience_years: experienceYears ?? null,
      }),
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to update skills.'))
    }
    return response.json()
  }

  static async getMatchedJobs(params: {
    min_score?: number
    experience_level?: ExperienceLevel | ''
  } = {}): Promise<JobMatchesResponse> {
    const search = new URLSearchParams()
    if (params.min_score && params.min_score > 0) {
      search.set('min_score', String(params.min_score))
    }
    if (params.experience_level) {
      search.set('experience_level', params.experience_level)
    }
    const qs = search.toString() ? `?${search.toString()}` : ''
    const response = await fetch(`${API_BASE_URL}/matching/jobs${qs}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to load AI job matches.'))
    }
    return response.json()
  }

  static async getApplications(params: {
    q?: string
    status?: ApplicationStatus | ''
    sort_by?: ApplicationSortField
    sort_order?: 'asc' | 'desc'
  } = {}): Promise<ApplicationsListResponse> {
    const search = new URLSearchParams()
    if (params.q?.trim()) search.set('q', params.q.trim())
    if (params.status) search.set('status', params.status)
    if (params.sort_by) search.set('sort_by', params.sort_by)
    if (params.sort_order) search.set('sort_order', params.sort_order)
    const qs = search.toString() ? `?${search.toString()}` : ''

    const response = await fetch(`${API_BASE_URL}/applications${qs}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to load applications.'))
    }
    return response.json()
  }

  static async createApplication(
    payload: CreateApplicationPayload
  ): Promise<ApplicationRecord> {
    const response = await fetch(`${API_BASE_URL}/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to create application.'))
    }
    return response.json()
  }

  static async updateApplication(
    applicationId: string,
    payload: UpdateApplicationPayload
  ): Promise<ApplicationRecord> {
    const response = await fetch(`${API_BASE_URL}/applications/${applicationId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to update application.'))
    }
    return response.json()
  }

  static async updateApplicationStatus(
    applicationId: string,
    status: ApplicationStatus
  ): Promise<ApplicationRecord> {
    const response = await fetch(`${API_BASE_URL}/applications/${applicationId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ status }),
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to update status.'))
    }
    return response.json()
  }

  static async deleteApplication(applicationId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/applications/${applicationId}`, {
      method: 'DELETE',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })

    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to delete application.'))
    }
  }

  static async getAIStatus(): Promise<AIProviderStatus> {
    const response = await fetch(`${API_BASE_URL}/career-tools/ai-status`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to check AI provider status.'))
    }
    return response.json()
  }

  static async listCoverLetters(): Promise<CoverLetterRecord[]> {
    const response = await fetch(`${API_BASE_URL}/career-tools/cover-letters`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to load cover letters.'))
    }
    return response.json()
  }

  private static async postAiGeneration<T>(
    path: string,
    payload: Record<string, unknown>,
    fallbackError: string
  ): Promise<T> {
    const controller = new AbortController()
    // Wait longer than 3 backend attempts x 60s + 2s + 4s backoff (~186s)
    const timeoutId = setTimeout(() => controller.abort(), 200000)
    try {
      const response = await fetch(`${API_BASE_URL}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
        signal: controller.signal,
      })
      if (!response.ok) {
        const message = await parseErrorMessage(response, fallbackError)
        const retryAfter = response.headers.get('Retry-After')
        if (response.status === 429) {
          return Promise.reject(
            new Error(
              retryAfter && !message.includes(retryAfter)
                ? `${message} (Retry in ${retryAfter}s)`
                : message || 'AI limit reached. Please wait a moment and try again.'
            )
          )
        }
        if (response.status === 504 || response.status === 408) {
          throw new Error(message || 'AI request timed out. Please try again.')
        }
        if ([500, 502, 503].includes(response.status)) {
          throw new Error(message || 'AI service is temporarily busy. Please try again in a moment.')
        }
        throw new Error(message)
      }
      return response.json()
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('AI request timed out waiting for the server. Please try again.')
      }
      if (err instanceof TypeError) {
        throw new Error(
          'AI service is temporarily unreachable or waking up. Please wait a few seconds and try again.'
        )
      }
      throw err
    } finally {
      clearTimeout(timeoutId)
    }
  }

  static async generateCoverLetter(jobId: string): Promise<CoverLetterRecord> {
    return ApiService.postAiGeneration<CoverLetterRecord>(
      '/career-tools/cover-letters/generate',
      { job_id: jobId },
      'Failed to generate cover letter.'
    )
  }

  static async updateCoverLetter(id: string, content: string): Promise<CoverLetterRecord> {
    const response = await fetch(`${API_BASE_URL}/career-tools/cover-letters/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ content }),
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to update cover letter.'))
    }
    return response.json()
  }

  static async deleteCoverLetter(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/career-tools/cover-letters/${id}`, {
      method: 'DELETE',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to delete cover letter.'))
    }
  }

  static async listInterviewSessions(): Promise<InterviewPrepSession[]> {
    const response = await fetch(`${API_BASE_URL}/career-tools/interviews`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to load interview sessions.'))
    }
    return response.json()
  }

  static async generateInterviewSession(jobId: string): Promise<InterviewPrepSession> {
    return ApiService.postAiGeneration<InterviewPrepSession>(
      '/career-tools/interviews/generate',
      { job_id: jobId },
      'Failed to generate interview prep.'
    )
  }

  static async deleteInterviewSession(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/career-tools/interviews/${id}`, {
      method: 'DELETE',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to delete interview session.'))
    }
  }

  static async getCareerAnalytics(): Promise<CareerAnalyticsData> {
    const response = await fetch(`${API_BASE_URL}/career-tools/analytics`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to load career analytics.'))
    }
    return response.json()
  }

  static async getSkillGaps(): Promise<SkillGapData> {
    const response = await fetch(`${API_BASE_URL}/career-tools/skill-gaps`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to load skill gap analysis.'))
    }
    return response.json()
  }

  static async getNotifications(): Promise<NotificationsData> {
    const response = await fetch(`${API_BASE_URL}/career-tools/notifications`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to load notifications.'))
    }
    return response.json()
  }

  static async markNotificationRead(key: string): Promise<void> {
    const response = await fetch(
      `${API_BASE_URL}/career-tools/notifications/${encodeURIComponent(key)}/read`,
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        credentials: 'include',
      }
    )
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to mark notification read.'))
    }
  }

  static async markAllNotificationsRead(): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/career-tools/notifications/read-all`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to mark notifications read.'))
    }
  }

  static uploadResumeForAnalysis(
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<ResumeAnalysisData> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', `${API_BASE_URL}/resume-analyzer/upload`)
      xhr.withCredentials = true

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)))
        }
      }

      xhr.onload = () => {
        try {
          const parsed = JSON.parse(xhr.responseText || '{}')
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(parsed as ResumeAnalysisData)
            return
          }
          const detail =
            typeof parsed?.detail === 'string'
              ? parsed.detail
              : typeof parsed?.error?.message === 'string'
                ? parsed.error.message
                : 'Failed to upload and analyze resume.'
          reject(new Error(detail))
        } catch {
          reject(new Error(`Upload failed with HTTP status ${xhr.status}.`))
        }
      }

      xhr.onerror = () => {
        reject(new Error('Network error while uploading resume.'))
      }

      const formData = new FormData()
      formData.append('file', file)
      xhr.send(formData)
    })
  }

  static async getCurrentResumeAnalysis(): Promise<ResumeAnalysisData | null> {
    const response = await fetch(`${API_BASE_URL}/resume-analyzer/current`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (response.status === 404) {
      return null
    }
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to load resume analysis.'))
    }
    return response.json()
  }

  static async reanalyzeResume(): Promise<ResumeAnalysisData> {
    const response = await fetch(`${API_BASE_URL}/resume-analyzer/reanalyze`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to re-run resume analysis.'))
    }
    return response.json()
  }

  static async exportAtsPdf(): Promise<Blob> {
    const response = await fetch(`${API_BASE_URL}/resume-analyzer/export-pdf`, {
      method: 'GET',
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to export ATS PDF report.'))
    }
    return response.blob()
  }

  static async getProfile(): Promise<UserProfile> {
    let lastError: Error | null = null
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(`${API_BASE_URL}/profile`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          credentials: 'include',
        })
        if (response.ok) {
          const data = await response.json()
          return {
            id: data.user_id,
            name: data.full_name,
            email: data.email,
            headline: data.headline ?? '',
            location: data.location ?? '',
            bio: data.bio ?? '',
            avatarUrl: data.avatar_url || undefined,
            openToWork: Boolean(data.open_to_work),
            skills: Array.isArray(data.skills) ? data.skills : [],
            experience: Array.isArray(data.experience) ? data.experience : [],
            education: Array.isArray(data.education) ? data.education : [],
          }
        }
        const message = await parseErrorMessage(response, 'Failed to load profile.')
        lastError = new Error(message)
        if (![502, 503, 504].includes(response.status) || attempt === 1) {
          throw lastError
        }
      } catch (err) {
        lastError = err instanceof Error ? err : new Error('Failed to load profile.')
        if (!(err instanceof TypeError) || attempt === 1) {
          throw lastError
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 600))
    }
    throw lastError || new Error('Failed to load profile.')
  }

  static async updateProfile(payload: {
    name?: string
    headline?: string
    location?: string
    bio?: string
    avatarUrl?: string
    openToWork?: boolean
    skills?: SkillItem[]
    experience?: WorkExperience[]
    education?: Education[]
  }): Promise<UserProfile> {
    const body: Record<string, unknown> = {}
    if (payload.name !== undefined) body.full_name = payload.name
    if (payload.headline !== undefined) body.headline = payload.headline
    if (payload.location !== undefined) body.location = payload.location
    if (payload.bio !== undefined) body.bio = payload.bio
    if (payload.avatarUrl !== undefined) body.avatar_url = payload.avatarUrl
    if (payload.openToWork !== undefined) body.open_to_work = payload.openToWork
    if (payload.skills !== undefined) body.skills = payload.skills
    if (payload.experience !== undefined) body.experience = payload.experience
    if (payload.education !== undefined) body.education = payload.education

    const response = await fetch(`${API_BASE_URL}/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      cache: 'no-store',
      credentials: 'include',
      body: JSON.stringify(body),
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to update profile.'))
    }
    const data = await response.json()
    return {
      id: data.user_id,
      name: data.full_name,
      email: data.email,
      headline: data.headline ?? '',
      location: data.location ?? '',
      bio: data.bio ?? '',
      avatarUrl: data.avatar_url || undefined,
      openToWork: Boolean(data.open_to_work),
      skills: Array.isArray(data.skills) ? data.skills : [],
      experience: Array.isArray(data.experience) ? data.experience : [],
      education: Array.isArray(data.education) ? data.education : [],
    }
  }

  static async getSettings(): Promise<UserSettings> {
    const response = await fetch(`${API_BASE_URL}/settings`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to load settings.'))
    }
    const data = await response.json()
    return {
      minSalary: data.min_salary ?? '',
      targetSeniority: data.target_seniority ?? 'Senior Full-Stack Engineer',
      remoteOnly: Boolean(data.remote_only),
      emailAlerts: Boolean(data.email_alerts),
      interviewReminders: Boolean(data.interview_reminders),
    }
  }

  static async updateSettings(payload: UserSettings): Promise<UserSettings> {
    const response = await fetch(`${API_BASE_URL}/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        min_salary: payload.minSalary,
        target_seniority: payload.targetSeniority,
        remote_only: payload.remoteOnly,
        email_alerts: payload.emailAlerts,
        interview_reminders: payload.interviewReminders,
      }),
    })
    if (!response.ok) {
      throw new Error(await parseErrorMessage(response, 'Failed to save settings.'))
    }
    const data = await response.json()
    return {
      minSalary: data.min_salary ?? '',
      targetSeniority: data.target_seniority ?? 'Senior Full-Stack Engineer',
      remoteOnly: Boolean(data.remote_only),
      emailAlerts: Boolean(data.email_alerts),
      interviewReminders: Boolean(data.interview_reminders),
    }
  }
}
