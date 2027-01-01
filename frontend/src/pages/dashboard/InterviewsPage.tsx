import React, { useCallback, useEffect, useState } from 'react'
import {
  Sparkles,
  Calendar,
  Trash2,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
} from 'lucide-react'
import { Card } from '../../components/common/Card'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { ApiService } from '../../services/api'
import { ApplicationRecord } from '../../types/application'
import { AIProviderStatus, InterviewPrepSession } from '../../types/careerTools'
import { JobRecord } from '../../types/job'

export const InterviewsPage: React.FC = () => {
  const [aiStatus, setAiStatus] = useState<AIProviderStatus | null>(null)
  const [jobs, setJobs] = useState<JobRecord[]>([])
  const [selectedJobId, setSelectedJobId] = useState<string>('')
  const [sessions, setSessions] = useState<InterviewPrepSession[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [scheduledApps, setScheduledApps] = useState<ApplicationRecord[]>([])

  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [statusRes, jobsRes, sessionsRes, appsRes] = await Promise.all([
        ApiService.getAIStatus(),
        ApiService.getJobs({ page: 1, page_size: 50 }),
        ApiService.listInterviewSessions(),
        ApiService.getApplications({ sort_by: 'interview_date', sort_order: 'asc' }),
      ])
      setAiStatus(statusRes)
      setJobs(jobsRes.items)
      if (jobsRes.items.length > 0 && !selectedJobId) {
        setSelectedJobId(jobsRes.items[0].id)
      }
      setSessions(sessionsRes)
      if (sessionsRes.length > 0) {
        setActiveId((prev) => prev || sessionsRes[0].id)
      }
      setScheduledApps(appsRes.items.filter((a) => !!a.interview_date))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load interview preparation data.')
    } finally {
      setLoading(false)
    }
  }, [selectedJobId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleGenerate = async () => {
    if (generating || !selectedJobId) return
    setGenerating(true)
    setError(null)
    try {
      const created = await ApiService.generateInterviewSession(selectedJobId)
      setSessions((prev) => [created, ...prev])
      setActiveId(created.id)
      showToast(`Saved interview prep for ${created.company}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate interview prep.')
    } finally {
      setGenerating(false)
    }
  }

  const handleDeleteSession = async (id: string) => {
    try {
      await ApiService.deleteInterviewSession(id)
      const remaining = sessions.filter((s) => s.id !== id)
      setSessions(remaining)
      setActiveId(remaining[0]?.id ?? null)
      showToast('Session deleted')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete session.')
    }
  }

  const activeSession = sessions.find((s) => s.id === activeId) || sessions[0] || null

  return (
    <div className="space-y-6">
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
            Interview Preparation
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Track upcoming interviews from your applications and save role-specific preparation sessions
          </p>
        </div>

        <Badge variant={aiStatus?.ai_configured ? 'emerald' : 'amber'} size="md">
          {aiStatus?.ai_configured
            ? `AI Active (${aiStatus.provider})`
            : 'AI Provider Unconfigured'}
        </Badge>
      </div>

      {aiStatus && !aiStatus.ai_configured && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start space-x-2.5">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-300">AI Question Generation Unavailable</p>
            <p className="mt-0.5 text-amber-200/90">
              {aiStatus.message} Configure <code className="font-mono">GEMINI_API_KEY</code>,{' '}
              <code className="font-mono">OPENAI_API_KEY</code>, or{' '}
              <code className="font-mono">ANTHROPIC_API_KEY</code> in{' '}
              <code className="font-mono">backend/.env</code> to generate role-specific Q&amp;A.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Real Upcoming Interviews from Applications */}
      <Card>
        <div className="flex items-center justify-between pb-3 border-b border-[#1E2D4A]">
          <h3 className="text-base font-bold text-white">Scheduled Interviews</h3>
          <Badge variant="cyan" size="sm">
            {scheduledApps.length} Scheduled
          </Badge>
        </div>

        {scheduledApps.length === 0 ? (
          <p className="text-xs text-slate-400 py-5">
            No interview dates set on your applications yet. Add an interview date in Application Tracker to see it here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            {scheduledApps.map((app) => (
              <div
                key={app.id}
                className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{app.company}</p>
                    <p className="text-xs text-slate-400 truncate">{app.job_title}</p>
                  </div>
                  <Badge variant="amber" size="sm">
                    {app.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-mono text-cyan-300">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>{app.interview_date}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* AI Prep Session Generator */}
      <Card className="flex flex-col md:flex-row md:items-end gap-4">
        <div className="flex-1 space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
            Generate Preparation Session for Job
          </label>
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="w-full bg-[#070B14] border border-[#1E2D4A] rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            {jobs.length === 0 ? (
              <option value="">No jobs found in Job Discovery</option>
            ) : (
              jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} — {j.company}
                </option>
              ))
            )}
          </select>
        </div>

        <Button
          variant="primary"
          size="md"
          loading={generating}
          disabled={generating || !selectedJobId || !aiStatus?.ai_configured}
          icon={<Sparkles className="w-4 h-4" />}
          onClick={handleGenerate}
        >
          {generating ? 'Generating...' : 'Generate Prep Session'}
        </Button>
      </Card>

      {/* Saved Interview Prep Sessions */}
      {loading ? (
        <Card className="p-8 text-center text-xs text-slate-400">
          Loading saved interview preparation sessions...
        </Card>
      ) : sessions.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <MessageSquare className="w-7 h-7 text-cyan-400 mx-auto" />
          <p className="text-sm font-semibold text-white">No saved interview prep sessions</p>
          <p className="text-xs text-slate-400">
            When an AI provider API key is configured, generated technical and HR Q&amp;A sessions are saved here.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-3">
            {sessions.map((s) => (
              <div
                key={s.id}
                onClick={() => setActiveId(s.id)}
                className={`p-4 rounded-2xl border cursor-pointer transition-colors space-y-1 ${activeSession?.id === s.id
                  ? 'bg-[#142038] border-cyan-500/60'
                  : 'bg-[#0F182A] border-[#1E2D4A] hover:border-cyan-500/30'
                  }`}
              >
                <h4 className="text-sm font-bold text-white truncate">{s.job_title}</h4>
                <p className="text-xs text-slate-400 truncate">{s.company}</p>
                <p className="text-[11px] text-slate-500 font-mono">
                  {s.technical_questions.length} tech &bull; {s.hr_questions.length} HR
                </p>
              </div>
            ))}
          </div>

          {activeSession && (
            <div className="lg:col-span-2 space-y-5">
              <Card className="space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#1E2D4A]">
                  <div>
                    <h3 className="text-base font-bold text-white">{activeSession.job_title}</h3>
                    <p className="text-xs text-slate-400">{activeSession.company}</p>
                  </div>
                  <Button
                    variant="danger"
                    size="sm"
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                    onClick={() => handleDeleteSession(activeSession.id)}
                  >
                    Delete
                  </Button>
                </div>

                {/* Technical Questions */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Technical Questions
                  </h4>
                  {activeSession.technical_questions.map((q, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-2"
                    >
                      <p className="text-xs sm:text-sm font-semibold text-white">{q.question}</p>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        <span className="text-cyan-400 font-semibold">Suggested Answer: </span>
                        {q.suggested_answer}
                      </p>
                    </div>
                  ))}
                </div>

                {/* HR Questions */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400">
                    HR &amp; Behavioral Questions
                  </h4>
                  {activeSession.hr_questions.map((q, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-2"
                    >
                      <p className="text-xs sm:text-sm font-semibold text-white">{q.question}</p>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        <span className="text-sky-400 font-semibold">Suggested Answer: </span>
                        {q.suggested_answer}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Preparation Tips */}
                {activeSession.preparation_tips.length > 0 && (
                  <div className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      Preparation Tips
                    </h4>
                    <ul className="list-disc list-inside space-y-1 text-xs text-slate-300">
                      {activeSession.preparation_tips.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
