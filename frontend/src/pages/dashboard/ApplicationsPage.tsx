import React, { useCallback, useEffect, useState } from 'react'
import {
  Plus,
  Search,
  Calendar,
  Clock,
  MapPin,
  ExternalLink,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { Input } from '../../components/common/Input'
import { Modal } from '../../components/common/Modal'
import { ApiService } from '../../services/api'
import {
  APPLICATION_STATUSES,
  ApplicationRecord,
  ApplicationSortField,
  ApplicationStatus,
  CreateApplicationPayload,
  UpdateApplicationPayload,
} from '../../types/application'

const STATUS_BADGE_VARIANT: Record<
  ApplicationStatus,
  'slate' | 'sky' | 'cyan' | 'amber' | 'emerald' | 'rose'
> = {
  Wishlist: 'slate',
  Applied: 'sky',
  Assessment: 'cyan',
  Interview: 'amber',
  Offer: 'emerald',
  Rejected: 'rose',
}

interface ApplicationFormState {
  job_title: string
  company: string
  location: string
  status: ApplicationStatus
  application_date: string
  follow_up_date: string
  interview_date: string
  job_url: string
  notes: string
}

const INITIAL_FORM: ApplicationFormState = {
  job_title: '',
  company: '',
  location: '',
  status: 'Applied',
  application_date: new Date().toISOString().split('T')[0],
  follow_up_date: '',
  interview_date: '',
  job_url: '',
  notes: '',
}

export const ApplicationsPage: React.FC = () => {
  const [applications, setApplications] = useState<ApplicationRecord[]>([])
  const [countsByStatus, setCountsByStatus] = useState<Record<ApplicationStatus, number>>({
    Wishlist: 0,
    Applied: 0,
    Assessment: 0,
    Interview: 0,
    Offer: 0,
    Rejected: 0,
  })
  const [total, setTotal] = useState(0)

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All')
  const [sortBy, setSortBy] = useState<ApplicationSortField>('updated_at')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState<ApplicationFormState>(INITIAL_FORM)
  const [createError, setCreateError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  const [selectedApp, setSelectedApp] = useState<ApplicationRecord | null>(null)
  const [editForm, setEditForm] = useState<ApplicationFormState>(INITIAL_FORM)
  const [editError, setEditError] = useState<string | null>(null)
  const [savingEdit, setSavingEdit] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  const fetchApplications = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await ApiService.getApplications({
        q: searchTerm || undefined,
        status: statusFilter === 'All' ? '' : statusFilter,
        sort_by: sortBy,
        sort_order: sortOrder,
      })
      setApplications(data.items)
      setTotal(data.total)
      setCountsByStatus(data.counts_by_status)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load applications.')
    } finally {
      setLoading(false)
    }
  }, [searchTerm, statusFilter, sortBy, sortOrder])

  useEffect(() => {
    fetchApplications()
  }, [fetchApplications])

  const openDetailModal = (app: ApplicationRecord) => {
    setSelectedApp(app)
    setEditError(null)
    setEditForm({
      job_title: app.job_title,
      company: app.company,
      location: app.location,
      status: app.status,
      application_date: app.application_date || '',
      follow_up_date: app.follow_up_date || '',
      interview_date: app.interview_date || '',
      job_url: app.job_url || '',
      notes: app.notes || '',
    })
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateError(null)

    if (createForm.job_title.trim().length < 2 || createForm.company.trim().length < 2) {
      setCreateError('Job title and company must be at least 2 characters.')
      return
    }
    const url = createForm.job_url.trim()
    if (url && !url.startsWith('http://') && !url.startsWith('https://')) {
      setCreateError('Job URL must start with http:// or https://')
      return
    }

    const payload: CreateApplicationPayload = {
      job_title: createForm.job_title.trim(),
      company: createForm.company.trim(),
      location: createForm.location.trim() || 'Remote',
      status: createForm.status,
      application_date: createForm.application_date || null,
      follow_up_date: createForm.follow_up_date || null,
      interview_date: createForm.interview_date || null,
      job_url: url || null,
      notes: createForm.notes.trim() || null,
    }

    setCreating(true)
    try {
      const created = await ApiService.createApplication(payload)
      setCreateOpen(false)
      setCreateForm(INITIAL_FORM)
      await fetchApplications()
      showToast(`Added ${created.job_title} at ${created.company}`)
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create application.')
    } finally {
      setCreating(false)
    }
  }

  const handleStatusChange = async (
    appId: string,
    newStatus: ApplicationStatus,
    e?: React.MouseEvent | React.ChangeEvent<HTMLSelectElement>
  ) => {
    if (e) e.stopPropagation()
    try {
      await ApiService.updateApplicationStatus(appId, newStatus)
      await fetchApplications()
      showToast(`Moved to ${newStatus}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update status.')
    }
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedApp) return
    setEditError(null)

    const url = editForm.job_url.trim()
    if (url && !url.startsWith('http://') && !url.startsWith('https://')) {
      setEditError('Job URL must start with http:// or https://')
      return
    }

    const payload: UpdateApplicationPayload = {
      job_title: editForm.job_title.trim(),
      company: editForm.company.trim(),
      location: editForm.location.trim() || 'Remote',
      status: editForm.status,
      application_date: editForm.application_date || null,
      follow_up_date: editForm.follow_up_date || null,
      interview_date: editForm.interview_date || null,
      job_url: url || null,
      notes: editForm.notes.trim() || null,
    }

    setSavingEdit(true)
    try {
      await ApiService.updateApplication(selectedApp.id, payload)
      setSelectedApp(null)
      await fetchApplications()
      showToast('Application updated')
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update application.')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedApp) return
    setDeleting(true)
    try {
      await ApiService.deleteApplication(selectedApp.id)
      setSelectedApp(null)
      await fetchApplications()
      showToast('Application deleted')
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to delete application.')
    } finally {
      setDeleting(false)
    }
  }

  const visibleStatuses =
    statusFilter === 'All' ? APPLICATION_STATUSES : [statusFilter]

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-950 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-2 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Application Tracker
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Manage your job applications, interview dates, and follow-ups in PostgreSQL
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Badge variant="cyan" size="md">
            {total} {total === 1 ? 'Application' : 'Applications'}
          </Badge>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setCreateError(null)
              setCreateForm(INITIAL_FORM)
              setCreateOpen(true)
            }}
          >
            Add Application
          </Button>
        </div>
      </div>

      {/* Search, Status Filter & Sorting Bar */}
      <div className="bg-[#0F182A] border border-[#1E2D4A] rounded-2xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by job title, company, location, or notes..."
            className="w-full bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 rounded-xl py-2 pl-10 pr-4 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | ApplicationStatus)}
            className="bg-[#070B14] border border-[#1E2D4A] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {APPLICATION_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st} ({countsByStatus[st] ?? 0})
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as ApplicationSortField)}
            className="bg-[#070B14] border border-[#1E2D4A] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
          >
            <option value="updated_at">Sort: Last Updated</option>
            <option value="application_date">Sort: Application Date</option>
            <option value="follow_up_date">Sort: Follow-up Date</option>
            <option value="interview_date">Sort: Interview Date</option>
            <option value="company">Sort: Company</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
            className="bg-[#070B14] border border-[#1E2D4A] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
          >
            <option value="desc">Newest / Z-A</option>
            <option value="asc">Oldest / A-Z</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 6-Status Responsive Kanban Board */}
      {loading ? (
        <div className="p-10 text-center text-xs text-slate-400 bg-[#0F182A] border border-[#1E2D4A] rounded-2xl">
          Loading applications...
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
          {visibleStatuses.map((colStatus) => {
            const colApps = applications.filter((app) => app.status === colStatus)
            return (
              <div
                key={colStatus}
                className="bg-[#0F182A] border border-[#1E2D4A] rounded-2xl p-4 flex flex-col min-w-[270px] w-[270px] xl:w-auto xl:flex-1 shrink-0 snap-start"
              >
                <div className="flex items-center justify-between pb-3 border-b border-[#1E2D4A] mb-3">
                  <Badge variant={STATUS_BADGE_VARIANT[colStatus]} size="sm">
                    {colStatus}
                  </Badge>
                  <span className="text-xs font-mono font-bold text-slate-400">
                    {colApps.length}
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto max-h-[580px] pr-0.5">
                  {colApps.map((app) => (
                    <div
                      key={app.id}
                      onClick={() => openDetailModal(app)}
                      className="p-3.5 rounded-xl bg-[#070B14] border border-[#1E2D4A] hover:border-cyan-500/50 transition-colors space-y-2.5 cursor-pointer group"
                    >
                      <div>
                        <h4 className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors truncate">
                          {app.job_title}
                        </h4>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {app.company}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{app.location}</span>
                      </div>

                      {(app.interview_date || app.follow_up_date || app.application_date) && (
                        <div className="space-y-1 text-[10px] font-mono">
                          {app.interview_date && (
                            <div className="flex items-center gap-1 text-amber-300">
                              <Calendar className="w-3 h-3 shrink-0" />
                              <span>Interview: {app.interview_date}</span>
                            </div>
                          )}
                          {app.follow_up_date && (
                            <div className="flex items-center gap-1 text-cyan-300">
                              <Clock className="w-3 h-3 shrink-0" />
                              <span>Follow-up: {app.follow_up_date}</span>
                            </div>
                          )}
                          {app.application_date && (
                            <div className="text-slate-500">Applied: {app.application_date}</div>
                          )}
                        </div>
                      )}

                      <div onClick={(e) => e.stopPropagation()} className="pt-1">
                        <select
                          value={app.status}
                          onChange={(e) =>
                            handleStatusChange(app.id, e.target.value as ApplicationStatus, e)
                          }
                          aria-label={`Change status for ${app.job_title}`}
                          className="w-full bg-[#0F182A] border border-[#1E2D4A] rounded-lg px-2 py-1 text-[11px] text-slate-300 focus:outline-none focus:border-cyan-500"
                        >
                          {APPLICATION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}

                  {colApps.length === 0 && (
                    <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-[#1E2D4A] rounded-xl">
                      No applications
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add Application Modal */}
      {createOpen && (
        <Modal
          isOpen={createOpen}
          onClose={() => setCreateOpen(false)}
          title="Add Application"
          maxWidth="xl"
        >
          <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Job Title"
                value={createForm.job_title}
                onChange={(e) => setCreateForm({ ...createForm, job_title: e.target.value })}
                placeholder="e.g. Senior Backend Engineer"
                required
              />
              <Input
                label="Company"
                value={createForm.company}
                onChange={(e) => setCreateForm({ ...createForm, company: e.target.value })}
                placeholder="e.g. Acme Systems"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Location"
                value={createForm.location}
                onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })}
                placeholder="e.g. Remote or Austin, TX"
              />
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Status
                </label>
                <select
                  value={createForm.status}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, status: e.target.value as ApplicationStatus })
                  }
                  className="w-full bg-[#070B14] border border-[#1E2D4A] rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  {APPLICATION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Application Date"
                type="date"
                value={createForm.application_date}
                onChange={(e) => setCreateForm({ ...createForm, application_date: e.target.value })}
              />
              <Input
                label="Follow-up Date"
                type="date"
                value={createForm.follow_up_date}
                onChange={(e) => setCreateForm({ ...createForm, follow_up_date: e.target.value })}
              />
              <Input
                label="Interview Date"
                type="date"
                value={createForm.interview_date}
                onChange={(e) => setCreateForm({ ...createForm, interview_date: e.target.value })}
              />
            </div>

            <Input
              label="Job URL (Optional)"
              type="url"
              value={createForm.job_url}
              onChange={(e) => setCreateForm({ ...createForm, job_url: e.target.value })}
              placeholder="https://company.com/careers/role"
            />

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Notes
              </label>
              <textarea
                rows={3}
                value={createForm.notes}
                onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                placeholder="Recruiter details, prep notes, referral info..."
                className="w-full bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
              />
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {createError}
              </div>
            )}

            <div className="pt-2 flex justify-end space-x-2">
              <Button variant="ghost" size="sm" type="button" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" loading={creating}>
                Save Application
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Application Detail & Edit Modal */}
      {selectedApp && (
        <Modal
          isOpen={!!selectedApp}
          onClose={() => setSelectedApp(null)}
          title={`${selectedApp.job_title} — ${selectedApp.company}`}
          maxWidth="xl"
        >
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Job Title"
                value={editForm.job_title}
                onChange={(e) => setEditForm({ ...editForm, job_title: e.target.value })}
                required
              />
              <Input
                label="Company"
                value={editForm.company}
                onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Location"
                value={editForm.location}
                onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                required
              />
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Status
                </label>
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm({ ...editForm, status: e.target.value as ApplicationStatus })
                  }
                  className="w-full bg-[#070B14] border border-[#1E2D4A] rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  {APPLICATION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Application Date"
                type="date"
                value={editForm.application_date}
                onChange={(e) => setEditForm({ ...editForm, application_date: e.target.value })}
              />
              <Input
                label="Follow-up Date"
                type="date"
                value={editForm.follow_up_date}
                onChange={(e) => setEditForm({ ...editForm, follow_up_date: e.target.value })}
              />
              <Input
                label="Interview Date"
                type="date"
                value={editForm.interview_date}
                onChange={(e) => setEditForm({ ...editForm, interview_date: e.target.value })}
              />
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Input
                  label="Job URL"
                  type="url"
                  value={editForm.job_url}
                  onChange={(e) => setEditForm({ ...editForm, job_url: e.target.value })}
                  placeholder="https://company.com/careers/role"
                />
              </div>
              {editForm.job_url && (
                <a
                  href={editForm.job_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl bg-[#070B14] border border-[#1E2D4A] text-cyan-400 hover:border-cyan-500/50"
                  title="Open job posting"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Notes
              </label>
              <textarea
                rows={3}
                value={editForm.notes}
                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                className="w-full bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 rounded-xl p-3 text-xs text-slate-100 focus:outline-none"
              />
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {editError}
              </div>
            )}

            <div className="pt-3 border-t border-[#1E2D4A] flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="danger"
                size="sm"
                loading={deleting}
                icon={<Trash2 className="w-3.5 h-3.5" />}
                onClick={handleDelete}
              >
                Delete
              </Button>

              <div className="flex items-center space-x-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedApp(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={savingEdit}>
                  Save Changes
                </Button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
