import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  Bookmark,
  Plus,
  ArrowRight,
  MapPin,
  Briefcase,
  ClipboardList,
  Calendar,
} from 'lucide-react'
import { Card } from '../../components/common/Card'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { useAuth } from '../../context/AuthContext'
import { ApiService } from '../../services/api'
import { ApplicationRecord } from '../../types/application'
import { JobRecord } from '../../types/job'

export const OverviewPage: React.FC = () => {
  const { user } = useAuth()
  const [recentJobs, setRecentJobs] = useState<JobRecord[]>([])
  const [savedJobs, setSavedJobs] = useState<JobRecord[]>([])
  const [recentApps, setRecentApps] = useState<ApplicationRecord[]>([])
  const [totalJobs, setTotalJobs] = useState<number>(0)
  const [totalSaved, setTotalSaved] = useState<number>(0)
  const [totalApps, setTotalApps] = useState<number>(0)
  const [interviewCount, setInterviewCount] = useState<number>(0)
  const [offerCount, setOfferCount] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const loadOverviewData = async () => {
      setLoading(true)
      setError(null)
      try {
        const [jobsRes, savedRes, appsRes] = await Promise.all([
          ApiService.getJobs({ page: 1, page_size: 4 }),
          ApiService.getSavedJobs({ page: 1, page_size: 4 }),
          ApiService.getApplications({ sort_by: 'updated_at', sort_order: 'desc' }),
        ])
        if (!active) return
        setRecentJobs(jobsRes.items)
        setTotalJobs(jobsRes.total)
        setSavedJobs(savedRes.items)
        setTotalSaved(savedRes.total)
        setRecentApps(appsRes.items.slice(0, 4))
        setTotalApps(appsRes.total)
        setInterviewCount(appsRes.counts_by_status.Interview ?? 0)
        setOfferCount(appsRes.counts_by_status.Offer ?? 0)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load workspace data.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadOverviewData()
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-6">
      {/* Clean Header & Primary Actions */}
      <div className="rounded-2xl bg-[#0F182A] border border-[#1E2D4A] p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Welcome back, {user?.name?.split(' ')[0] || 'Candidate'}
          </h2>
          <p className="text-sm text-slate-400">
            Track your real PostgreSQL job pipeline, saved roles, and active applications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link to="/dashboard/jobs">
            <Button variant="primary" size="md" icon={<Search className="w-4 h-4" />}>
              Find Jobs
            </Button>
          </Link>
          <Link to="/dashboard/applications">
            <Button variant="secondary" size="md" icon={<ClipboardList className="w-4 h-4 text-cyan-400" />}>
              Applications ({totalApps})
            </Button>
          </Link>
          <Link to="/dashboard/jobs?tab=saved">
            <Button variant="outline" size="md" icon={<Bookmark className="w-4 h-4 text-cyan-400" />}>
              Saved ({totalSaved})
            </Button>
          </Link>
        </div>
      </div>

      {/* Real PostgreSQL Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">Available Jobs</p>
            <p className="text-2xl font-bold text-white mt-1">{loading ? '—' : totalJobs}</p>
            <p className="text-[11px] text-slate-500 mt-1">In Job Discovery</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Briefcase className="w-5 h-5" />
          </div>
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">Saved Jobs</p>
            <p className="text-2xl font-bold text-white mt-1">{loading ? '—' : totalSaved}</p>
            <p className="text-[11px] text-slate-500 mt-1">Bookmarked roles</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Bookmark className="w-5 h-5" />
          </div>
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">Applications</p>
            <p className="text-2xl font-bold text-white mt-1">{loading ? '—' : totalApps}</p>
            <p className="text-[11px] text-slate-500 mt-1">
              {offerCount} {offerCount === 1 ? 'offer' : 'offers'} recorded
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <ClipboardList className="w-5 h-5" />
          </div>
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400">Interviews</p>
            <p className="text-2xl font-bold text-white mt-1">{loading ? '—' : interviewCount}</p>
            <p className="text-[11px] text-slate-500 mt-1">In Interview stage</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Calendar className="w-5 h-5" />
          </div>
        </Card>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Real Data Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Applications */}
        <Card>
          <div className="flex items-center justify-between pb-4 border-b border-[#1E2D4A]">
            <div>
              <h3 className="text-base font-bold text-white">Recent Applications</h3>
              <p className="text-xs text-slate-400 mt-0.5">Your tracked pipeline</p>
            </div>
            <Link
              to="/dashboard/applications"
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold inline-flex items-center gap-1"
            >
              <span>Board</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              <p className="text-xs text-slate-400 py-6 text-center">Loading applications...</p>
            ) : recentApps.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs text-slate-400">No applications tracked yet.</p>
                <Link to="/dashboard/applications">
                  <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />}>
                    Add Application
                  </Button>
                </Link>
              </div>
            ) : (
              recentApps.map((app) => (
                <Link
                  key={app.id}
                  to="/dashboard/applications"
                  className="block p-3.5 rounded-xl bg-[#070B14] border border-[#1E2D4A] hover:border-cyan-500/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{app.job_title}</p>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{app.company}</p>
                    </div>
                    <Badge variant="cyan" size="sm">
                      {app.status}
                    </Badge>
                  </div>
                </Link>
              ))
            )}
          </div>
        </Card>

        {/* Recent Job Discovery */}
        <Card>
          <div className="flex items-center justify-between pb-4 border-b border-[#1E2D4A]">
            <div>
              <h3 className="text-base font-bold text-white">Recent Jobs</h3>
              <p className="text-xs text-slate-400 mt-0.5">Latest in Job Discovery</p>
            </div>
            <Link
              to="/dashboard/jobs"
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold inline-flex items-center gap-1"
            >
              <span>Browse</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              <p className="text-xs text-slate-400 py-6 text-center">Loading jobs...</p>
            ) : recentJobs.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs text-slate-400">No job listings added yet.</p>
                <Link to="/dashboard/jobs">
                  <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />}>
                    Add First Job
                  </Button>
                </Link>
              </div>
            ) : (
              recentJobs.map((job) => (
                <Link
                  key={job.id}
                  to="/dashboard/jobs"
                  className="block p-3.5 rounded-xl bg-[#070B14] border border-[#1E2D4A] hover:border-cyan-500/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{job.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-slate-300">{job.company}</span>
                        <span>&bull;</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-500" />
                          {job.location}
                        </span>
                      </p>
                    </div>
                    <Badge variant="cyan" size="sm">
                      {job.workplace_type}
                    </Badge>
                  </div>
                </Link>
              ))
            )}
          </div>
        </Card>

        {/* Saved Jobs */}
        <Card>
          <div className="flex items-center justify-between pb-4 border-b border-[#1E2D4A]">
            <div>
              <h3 className="text-base font-bold text-white">Saved Jobs</h3>
              <p className="text-xs text-slate-400 mt-0.5">Bookmarked roles</p>
            </div>
            <Link
              to="/dashboard/jobs?tab=saved"
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              <p className="text-xs text-slate-400 py-6 text-center">Loading saved jobs...</p>
            ) : savedJobs.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs text-slate-400">
                  No saved jobs yet. Bookmark roles from Find Jobs.
                </p>
                <Link to="/dashboard/jobs">
                  <Button variant="outline" size="sm">
                    Explore Jobs
                  </Button>
                </Link>
              </div>
            ) : (
              savedJobs.map((job) => (
                <Link
                  key={job.id}
                  to="/dashboard/jobs?tab=saved"
                  className="block p-3.5 rounded-xl bg-[#070B14] border border-[#1E2D4A] hover:border-cyan-500/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{job.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {job.company} &bull; {job.location}
                      </p>
                    </div>
                    <Bookmark className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
