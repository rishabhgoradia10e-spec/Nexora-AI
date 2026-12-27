import React, { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Search,
  MapPin,
  Briefcase,
  Bookmark,
  Plus,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Layers,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { Input } from '../../components/common/Input'
import { Modal } from '../../components/common/Modal'
import { ApiService } from '../../services/api'
import {
  CreateJobPayload,
  EmploymentType,
  ExperienceLevel,
  JobProviderStatus,
  JobRecord,
  WorkplaceType,
} from '../../types/job'

const EMPLOYMENT_TYPES: EmploymentType[] = ['Full-time', 'Part-time', 'Contract', 'Internship']
const WORKPLACE_TYPES: WorkplaceType[] = ['Remote', 'Hybrid', 'On-site']
const EXPERIENCE_LEVELS: ExperienceLevel[] = ['Entry', 'Mid', 'Senior', 'Lead']

interface JobFormState {
  title: string
  company: string
  location: string
  employment_type: EmploymentType
  workplace_type: WorkplaceType
  experience_level: ExperienceLevel
  salary_range: string
  requirementsText: string
  apply_url: string
  description: string
}

const INITIAL_FORM_STATE: JobFormState = {
  title: '',
  company: '',
  location: '',
  employment_type: 'Full-time',
  workplace_type: 'Remote',
  experience_level: 'Mid',
  salary_range: '',
  requirementsText: '',
  apply_url: '',
  description: '',
}

export const FindJobsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialTab = searchParams.get('tab') === 'saved' ? 'saved' : 'all'
  const [activeTab, setActiveTab] = useState<'all' | 'saved'>(initialTab)

  useEffect(() => {
    const paramTab = searchParams.get('tab') === 'saved' ? 'saved' : 'all'
    setActiveTab(paramTab)
  }, [searchParams])
  const [jobs, setJobs] = useState<JobRecord[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const pageSize = 6

  const [searchTerm, setSearchTerm] = useState('')
  const [workplaceFilter, setWorkplaceFilter] = useState<'All' | WorkplaceType>('All')
  const [employmentFilter, setEmploymentFilter] = useState<'All' | EmploymentType>('All')
  const [experienceFilter, setExperienceFilter] = useState<'All' | ExperienceLevel>('All')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set())
  const [applyingId, setApplyingId] = useState<string | null>(null)

  const [selectedJob, setSelectedJob] = useState<JobRecord | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [formState, setFormState] = useState<JobFormState>(INITIAL_FORM_STATE)
  const [formError, setFormError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [providers, setProviders] = useState<JobProviderStatus[]>([])
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [syncInfo, setSyncInfo] = useState<string | null>(null)

  const showToast = (message: string) => {
    setToast(message)
    setTimeout(() => setToast(null), 3500)
  }

  const fetchJobs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {
        q: searchTerm || undefined,
        workplace_type: workplaceFilter === 'All' ? undefined : workplaceFilter,
        employment_type: employmentFilter === 'All' ? undefined : employmentFilter,
        experience_level: experienceFilter === 'All' ? undefined : experienceFilter,
        page,
        page_size: pageSize,
      }
      const data =
        activeTab === 'saved'
          ? await ApiService.getSavedJobs(params)
          : await ApiService.getJobs(params)
      setJobs(data.items)
      setTotal(data.total)
      setTotalPages(data.total_pages)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load job listings.')
    } finally {
      setLoading(false)
    }
  }, [activeTab, searchTerm, workplaceFilter, employmentFilter, experienceFilter, page])

  useEffect(() => {
    fetchJobs()
  }, [fetchJobs])

  useEffect(() => {
    ApiService.getJobProviders().then(setProviders).catch(() => setProviders([]))
    ApiService.getApplications()
      .then((res) => {
        const ids = new Set(res.items.map((a) => a.job_id).filter((id): id is string => !!id))
        setAppliedJobIds(ids)
      })
      .catch(() => {})
  }, [])

  const handleAddToApplications = async (job: JobRecord, e?: React.MouseEvent) => {
    if (e) e.stopPropagation()
    if (appliedJobIds.has(job.id)) return
    setApplyingId(job.id)
    setError(null)
    try {
      await ApiService.createApplication({
        job_id: job.id,
        status: 'Applied',
      })
      setAppliedJobIds((prev) => new Set(prev).add(job.id))
      showToast(`Added "${job.title}" to Applications`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add application.')
    } finally {
      setApplyingId(null)
    }
  }

  const handleToggleSave = async (job: JobRecord, e?: React.MouseEvent) => {
    if (e) e.stopPropagation()
    setSavingId(job.id)
    try {
      const result = job.is_saved
        ? await ApiService.unsaveJob(job.id)
        : await ApiService.saveJob(job.id)

      if (activeTab === 'saved' && !result.is_saved) {
        await fetchJobs()
      } else {
        setJobs((prev) =>
          prev.map((item) =>
            item.id === job.id ? { ...item, is_saved: result.is_saved } : item
          )
        )
      }

      if (selectedJob?.id === job.id) {
        setSelectedJob((prev) => (prev ? { ...prev, is_saved: result.is_saved } : null))
      }

      showToast(result.is_saved ? `Saved "${job.title}"` : `Removed "${job.title}" from Saved Jobs`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update saved job.')
    } finally {
      setSavingId(null)
    }
  }

  const handleOpenDetail = async (job: JobRecord) => {
    setSelectedJob(job)
    try {
      const fresh = await ApiService.getJobDetail(job.id)
      setSelectedJob(fresh)
    } catch {
      // Keep already-loaded job summary if detail refresh fails
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (formState.title.trim().length < 2) {
      setFormError('Job title must be at least 2 characters.')
      return
    }
    if (formState.company.trim().length < 2) {
      setFormError('Company name must be at least 2 characters.')
      return
    }
    if (formState.location.trim().length < 2) {
      setFormError('Location must be at least 2 characters.')
      return
    }
    if (formState.description.trim().length < 10) {
      setFormError('Description must be at least 10 characters.')
      return
    }
    const trimmedUrl = formState.apply_url.trim()
    if (trimmedUrl && !trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
      setFormError('Apply URL must start with http:// or https://')
      return
    }

    const payload: CreateJobPayload = {
      title: formState.title.trim(),
      company: formState.company.trim(),
      location: formState.location.trim(),
      employment_type: formState.employment_type,
      workplace_type: formState.workplace_type,
      experience_level: formState.experience_level,
      salary_range: formState.salary_range.trim() || undefined,
      description: formState.description.trim(),
      requirements: formState.requirementsText
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean),
      apply_url: trimmedUrl || undefined,
    }

    setCreating(true)
    try {
      const created = await ApiService.createJob(payload)
      setIsCreateOpen(false)
      setFormState(INITIAL_FORM_STATE)
      setActiveTab('all')
      setPage(1)
      await fetchJobs()
      showToast(`Added "${created.title}" at ${created.company}`)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create job listing.')
    } finally {
      setCreating(false)
    }
  }

  const resetFilters = () => {
    setSearchTerm('')
    setWorkplaceFilter('All')
    setEmploymentFilter('All')
    setExperienceFilter('All')
    setPage(1)
  }

  const handleSyncJobs = async () => {
    setSyncing(true)
    setSyncError(null)
    setSyncInfo(null)
    try {
      const result = await ApiService.syncJobs({
        query: searchTerm.trim() || undefined,
        limit: 15,
      })

      if (result.imported_count > 0) {
        setActiveTab('all')
        setSearchParams({})
        setPage(1)
        await fetchJobs()
        const msg = `Synced ${result.imported_count} new ${
          result.imported_count === 1 ? 'job' : 'jobs'
        } (${result.skipped_duplicates} duplicates skipped) from ${result.providers_used.join(', ')}.`
        setSyncInfo(msg)
        showToast(msg)
      } else if (result.fetched_count === 0) {
        setSyncInfo('No matching external jobs were returned right now.')
      } else {
        setSyncInfo(
          `Checked ${result.fetched_count} external jobs — all are already in your database.`
        )
      }

      if (result.errors.length > 0) {
        setSyncError(
          `Some providers reported errors: ${result.errors
            .map((e) => `${e.provider} (${e.error})`)
            .join('; ')}`
        )
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Failed to sync external jobs.')
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-950 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-2 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Job Discovery
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Add, search, filter, and bookmark opportunities stored in PostgreSQL
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="cyan" size="md">
            {total} {total === 1 ? 'Position' : 'Positions'}
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSyncJobs}
            disabled={syncing}
            icon={<RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />}
          >
            {syncing ? 'Syncing...' : 'Sync Jobs'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setFormError(null)
              setIsCreateOpen(true)
            }}
          >
            Add Job
          </Button>
        </div>
      </div>

      {syncInfo && (
        <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-200 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>{syncInfo}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncInfo(null)}
            className="text-cyan-300 hover:text-white text-[11px] font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {syncError && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{syncError}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncError(null)}
            className="text-amber-300 hover:text-white text-[11px] font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Discovery vs Saved Jobs Tabs + Provider Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center space-x-1 p-1 bg-[#0F182A] border border-[#1E2D4A] rounded-xl self-start">
          <button
            onClick={() => {
              setActiveTab('all')
              setSearchParams({})
              setPage(1)
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'all'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All Jobs
          </button>
          <button
            onClick={() => {
              setActiveTab('saved')
              setSearchParams({ tab: 'saved' })
              setPage(1)
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1.5 ${
              activeTab === 'saved'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Saved Jobs</span>
          </button>
        </div>

        {providers.length > 0 && (
          <div className="text-[11px] text-slate-400 font-mono flex items-center space-x-1.5">
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span>
              External Adapters:{' '}
              {providers
                .map((p) => `${p.name} (${p.configured ? 'active' : 'unconfigured'})`)
                .join(', ')}
            </span>
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#0F182A] border border-[#1E2D4A] rounded-2xl p-4 space-y-3 shadow-card-subtle">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
                setPage(1)
              }}
              placeholder="Search by job title, company, or location..."
              className="w-full bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 focus:ring-2 focus:ring-cyan-500/20 rounded-xl py-2.5 pl-10 pr-4 text-xs text-slate-100 placeholder-slate-500 transition-colors focus:outline-none"
            />
          </div>

          {/* Workplace Type Tabs */}
          <div className="flex items-center space-x-1 p-1 bg-[#070B14] border border-[#1E2D4A] rounded-xl self-stretch md:self-auto overflow-x-auto">
            {(['All', ...WORKPLACE_TYPES] as const).map((type) => (
              <button
                key={type}
                onClick={() => {
                  setWorkplaceFilter(type)
                  setPage(1)
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  workplaceFilter === type
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Employment Type & Experience Level Filters */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <div className="flex items-center space-x-2">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Employment:
            </label>
            <select
              value={employmentFilter}
              onChange={(e) => {
                setEmploymentFilter(e.target.value as 'All' | EmploymentType)
                setPage(1)
              }}
              className="bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
            >
              <option value="All">All Types</option>
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Experience:
            </label>
            <select
              value={experienceFilter}
              onChange={(e) => {
                setExperienceFilter(e.target.value as 'All' | ExperienceLevel)
                setPage(1)
              }}
              className="bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
            >
              <option value="All">All Levels</option>
              {EXPERIENCE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>

          {(searchTerm ||
            workplaceFilter !== 'All' ||
            employmentFilter !== 'All' ||
            experienceFilter !== 'All') && (
            <button
              onClick={resetFilters}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-medium ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Job Listing Cards */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-[#0F182A] border border-[#1A2946] animate-pulse space-y-3"
            >
              <div className="h-4 w-48 bg-[#1A2946] rounded" />
              <div className="h-3 w-72 bg-[#1A2946] rounded" />
              <div className="h-3 w-full bg-[#1A2946] rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div
              key={job.id}
              onClick={() => handleOpenDetail(job)}
              className="p-5 sm:p-6 rounded-2xl bg-[#0F182A] border border-[#1E2D4A] hover:border-cyan-500/40 transition-all duration-200 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-5 group"
            >
              {/* Left Info */}
              <div className="space-y-2.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {job.title}
                  </h3>
                  <Badge variant="cyan" size="sm">
                    {job.experience_level}
                  </Badge>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-[#070B14] border border-[#1E2D4A] text-slate-400">
                    {job.source}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                  <span className="font-semibold text-slate-200">{job.company}</span>
                  <span className="flex items-center space-x-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" />
                    <span>{job.location}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                    <span>
                      {job.workplace_type} &bull; {job.employment_type}
                    </span>
                  </span>
                  {job.salary_range && (
                    <span className="font-mono text-cyan-400 font-semibold">
                      {job.salary_range}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {job.description}
                </p>

                {/* Requirement Tags */}
                {job.requirements.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {job.requirements.slice(0, 4).map((req, i) => (
                      <span
                        key={i}
                        className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[#070B14] border border-[#1E2D4A] text-slate-300"
                      >
                        {req}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Actions */}
              <div className="flex items-center space-x-3 shrink-0 self-end md:self-center">
                <button
                  onClick={(e) => handleToggleSave(job, e)}
                  disabled={savingId === job.id}
                  className={`p-2.5 rounded-xl border transition-colors ${
                    job.is_saved
                      ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-400'
                      : 'bg-[#070B14] border-[#1E2D4A] text-slate-400 hover:text-white'
                  }`}
                  title={job.is_saved ? 'Remove from Saved Jobs' : 'Save Job'}
                >
                  <Bookmark className="w-4 h-4" />
                </button>

                <Button
                  variant={appliedJobIds.has(job.id) ? 'outline' : 'primary'}
                  size="sm"
                  disabled={appliedJobIds.has(job.id)}
                  loading={applyingId === job.id}
                  onClick={(e) => handleAddToApplications(job, e)}
                >
                  {appliedJobIds.has(job.id) ? 'In Pipeline' : 'Track Apply'}
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleOpenDetail(job)
                  }}
                >
                  View Details
                </Button>
              </div>
            </div>
          ))}

          {jobs.length === 0 && (
            <div className="p-12 text-center rounded-2xl bg-[#0F182A] border border-[#1E2D4A] space-y-3">
              <p className="text-slate-400 text-sm">
                {activeTab === 'saved'
                  ? 'You have not saved any jobs matching your current filters.'
                  : 'No job listings found matching your criteria.'}
              </p>
              <div className="flex items-center justify-center space-x-3">
                {(searchTerm ||
                  workplaceFilter !== 'All' ||
                  employmentFilter !== 'All' ||
                  experienceFilter !== 'All') && (
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Reset Filters
                  </Button>
                )}
                {activeTab === 'all' && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Plus className="w-4 h-4" />}
                    onClick={() => setIsCreateOpen(true)}
                  >
                    Add First Job
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pagination */}
      {total > 0 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-400 font-mono">
            Page {page} of {totalPages} ({total} total)
          </span>
          <div className="flex items-center space-x-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              icon={<ChevronLeft className="w-4 h-4" />}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              icon={<ChevronRight className="w-4 h-4" />}
              iconPosition="right"
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Job Detail Modal */}
      {selectedJob && (
        <Modal
          isOpen={!!selectedJob}
          onClose={() => setSelectedJob(null)}
          title={selectedJob.title}
          maxWidth="xl"
        >
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1A2946]">
              <div>
                <span className="text-sm font-bold text-white block">{selectedJob.company}</span>
                <span className="text-slate-400">
                  {selectedJob.location} &bull; {selectedJob.workplace_type} &bull;{' '}
                  {selectedJob.employment_type}
                </span>
              </div>
              <div className="text-right space-y-1">
                <Badge variant="cyan" size="sm">
                  {selectedJob.experience_level}
                </Badge>
                {selectedJob.salary_range && (
                  <span className="text-cyan-400 font-mono font-semibold block">
                    {selectedJob.salary_range}
                  </span>
                )}
              </div>
            </div>

            <div>
              <h4 className="font-bold text-white uppercase tracking-wider text-[11px] mb-1.5">
                Role Overview
              </h4>
              <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                {selectedJob.description}
              </p>
            </div>

            {selectedJob.requirements.length > 0 && (
              <div>
                <h4 className="font-bold text-white uppercase tracking-wider text-[11px] mb-2">
                  Core Requirements
                </h4>
                <ul className="space-y-1.5 list-disc list-inside text-slate-300">
                  {selectedJob.requirements.map((req, i) => (
                    <li key={i}>{req}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-3 border-t border-[#1A2946] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <Button
                  variant={selectedJob.is_saved ? 'secondary' : 'outline'}
                  size="sm"
                  loading={savingId === selectedJob.id}
                  icon={<Bookmark className="w-4 h-4" />}
                  onClick={() => handleToggleSave(selectedJob)}
                >
                  {selectedJob.is_saved ? 'Remove from Saved' : 'Save Job'}
                </Button>
                <Button
                  variant={appliedJobIds.has(selectedJob.id) ? 'secondary' : 'primary'}
                  size="sm"
                  disabled={appliedJobIds.has(selectedJob.id)}
                  loading={applyingId === selectedJob.id}
                  onClick={() => handleAddToApplications(selectedJob)}
                >
                  {appliedJobIds.has(selectedJob.id) ? 'In Applications' : 'Add to Applications'}
                </Button>
              </div>

              <div className="flex items-center space-x-3">
                <Button variant="ghost" size="sm" onClick={() => setSelectedJob(null)}>
                  Close
                </Button>
                {selectedJob.apply_url && (
                  <a
                    href={selectedJob.apply_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors"
                  >
                    <span>Open Application Link</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Manual Job Creation Modal */}
      {isCreateOpen && (
        <Modal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          title="Add Job Listing"
          maxWidth="xl"
        >
          <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Job Title"
                value={formState.title}
                onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                placeholder="e.g. Senior Backend Engineer"
                required
              />
              <Input
                label="Company"
                value={formState.company}
                onChange={(e) => setFormState({ ...formState, company: e.target.value })}
                placeholder="e.g. Acme Systems"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Location"
                value={formState.location}
                onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                placeholder="e.g. San Francisco, CA or Remote"
                required
              />
              <Input
                label="Salary Range (Optional)"
                value={formState.salary_range}
                onChange={(e) => setFormState({ ...formState, salary_range: e.target.value })}
                placeholder="e.g. $140k - $175k"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Employment Type
                </label>
                <select
                  value={formState.employment_type}
                  onChange={(e) =>
                    setFormState({ ...formState, employment_type: e.target.value as EmploymentType })
                  }
                  className="w-full bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none"
                >
                  {EMPLOYMENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Workplace Type
                </label>
                <select
                  value={formState.workplace_type}
                  onChange={(e) =>
                    setFormState({ ...formState, workplace_type: e.target.value as WorkplaceType })
                  }
                  className="w-full bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none"
                >
                  {WORKPLACE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Experience Level
                </label>
                <select
                  value={formState.experience_level}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      experience_level: e.target.value as ExperienceLevel,
                    })
                  }
                  className="w-full bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none"
                >
                  {EXPERIENCE_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Requirements (Comma-separated)"
                value={formState.requirementsText}
                onChange={(e) => setFormState({ ...formState, requirementsText: e.target.value })}
                placeholder="Python, FastAPI, PostgreSQL"
              />
              <Input
                label="Application URL (Optional)"
                type="url"
                value={formState.apply_url}
                onChange={(e) => setFormState({ ...formState, apply_url: e.target.value })}
                placeholder="https://company.com/careers/role"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Role Description
              </label>
              <textarea
                rows={4}
                value={formState.description}
                onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                placeholder="Describe responsibilities, tech stack, and team context..."
                required
                className="w-full bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 focus:ring-2 focus:ring-cyan-500/20 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
              />
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 font-medium">
                {formError}
              </div>
            )}

            <div className="pt-2 flex items-center justify-end space-x-3">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={creating}>
                Save Job Listing
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
