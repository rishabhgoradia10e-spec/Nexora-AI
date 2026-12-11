import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  TrendingUp,
  Briefcase,
  Bookmark,
  Award,
  ExternalLink,
  AlertCircle,
  BookOpen,
} from 'lucide-react'
import { Card } from '../../components/common/Card'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { ApiService } from '../../services/api'
import { CareerAnalyticsData, SkillGapData } from '../../types/careerTools'

export const CareerAnalyticsPage: React.FC = () => {
  const [analytics, setAnalytics] = useState<CareerAnalyticsData | null>(null)
  const [skillGaps, setSkillGaps] = useState<SkillGapData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const [analyticsRes, gapsRes] = await Promise.all([
          ApiService.getCareerAnalytics(),
          ApiService.getSkillGaps(),
        ])
        if (!active) return
        setAnalytics(analyticsRes)
        setSkillGaps(gapsRes)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load analytics.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const maxActivity =
    analytics && analytics.activity_over_time.length > 0
      ? Math.max(...analytics.activity_over_time.map((p) => p.count), 1)
      : 1

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Career Analytics &amp; Skill Gaps
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real PostgreSQL conversion metrics, application activity, and prioritized skill gaps
          </p>
        </div>

        <Badge variant="cyan" size="md">
          Live PostgreSQL Data
        </Badge>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading || !analytics ? (
        <Card className="p-10 text-center text-xs text-slate-400">
          Calculating analytics from PostgreSQL...
        </Card>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400">Total Applications</p>
                <p className="text-2xl font-bold text-white mt-1">{analytics.total_applications}</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {analytics.submitted_applications} submitted
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                <Briefcase className="w-5 h-5" />
              </div>
            </Card>

            <Card className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400">Interview Conversion</p>
                <p className="text-2xl font-bold text-cyan-400 mt-1 font-mono">
                  {analytics.interview_conversion_rate}%
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {analytics.interview_count} currently interviewing
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                <TrendingUp className="w-5 h-5" />
              </div>
            </Card>

            <Card className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400">Offer Conversion</p>
                <p className="text-2xl font-bold text-emerald-400 mt-1 font-mono">
                  {analytics.offer_conversion_rate}%
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {analytics.offer_count} {analytics.offer_count === 1 ? 'offer' : 'offers'}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Award className="w-5 h-5" />
              </div>
            </Card>

            <Card className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400">Saved Jobs / Avg Match</p>
                <p className="text-2xl font-bold text-white mt-1 font-mono">
                  {analytics.total_saved_jobs}
                  <span className="text-sm text-cyan-400 ml-2">
                    {analytics.average_match_score !== null
                      ? `(${analytics.average_match_score}%)`
                      : ''}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500 mt-1">Bookmarks &amp; AI fit avg</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                <Bookmark className="w-5 h-5" />
              </div>
            </Card>
          </div>

          {/* Charts: Status Distribution & Activity Over Time */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <div className="pb-4 border-b border-[#1E2D4A]">
                <h3 className="text-base font-bold text-white">Application Status Distribution</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Breakdown across all six pipeline stages
                </p>
              </div>

              <div className="space-y-4 mt-5">
                {analytics.status_distribution.map((item) => (
                  <div key={item.status} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-300">{item.status}</span>
                      <span className="font-mono text-cyan-400">
                        {item.count} ({item.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-[#070B14] rounded-full overflow-hidden border border-[#1E2D4A]">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-sky-400 rounded-full transition-all duration-500"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <div className="pb-4 border-b border-[#1E2D4A]">
                <h3 className="text-base font-bold text-white">Application Activity Over Time</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Applications recorded per date
                </p>
              </div>

              {analytics.activity_over_time.length === 0 ? (
                <p className="text-xs text-slate-400 py-10 text-center">
                  No application activity recorded yet.
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {analytics.activity_over_time.map((pt) => (
                    <div key={pt.date} className="flex items-center gap-3 text-xs">
                      <span className="font-mono text-slate-400 w-24 shrink-0">{pt.date}</span>
                      <div className="flex-1 h-3 bg-[#070B14] rounded-full overflow-hidden border border-[#1E2D4A]">
                        <div
                          className="h-full bg-cyan-500 rounded-full"
                          style={{ width: `${Math.round((pt.count / maxActivity) * 100)}%` }}
                        />
                      </div>
                      <span className="font-mono text-cyan-300 font-bold w-8 text-right">
                        {pt.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Skill Gap Improvement Section */}
          <Card>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#1E2D4A]">
              <div>
                <h3 className="text-base font-bold text-white">Skill Gap Improvement</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Missing skills prioritized by demand across your Phase 5 matched jobs
                </p>
              </div>
              {skillGaps?.has_resume && (
                <Badge variant="cyan" size="sm">
                  {skillGaps.total_jobs_analyzed} Jobs Analyzed
                </Badge>
              )}
            </div>

            {!skillGaps || !skillGaps.has_resume ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs text-slate-400">
                  Upload your resume in AI Job Matching to identify missing skills across target jobs.
                </p>
                <Link to="/dashboard/job-matching">
                  <Button variant="primary" size="sm">
                    Go to AI Job Matching
                  </Button>
                </Link>
              </div>
            ) : skillGaps.items.length === 0 ? (
              <p className="text-xs text-emerald-400 py-6 text-center">
                No missing skills detected across your analyzed job listings.
              </p>
            ) : (
              <div className="divide-y divide-[#1E2D4A] mt-2">
                {skillGaps.items.map((gap) => (
                  <div
                    key={gap.skill}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{gap.skill}</span>
                        <Badge variant="amber" size="sm">
                          Requested in {gap.demand_count}{' '}
                          {gap.demand_count === 1 ? 'job' : 'jobs'} ({gap.demand_share_pct}%)
                        </Badge>
                      </div>
                    </div>

                    {gap.resource_url && gap.resource_title ? (
                      <a
                        href={gap.resource_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{gap.resource_title}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-slate-500">
                        No curated official doc link
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
