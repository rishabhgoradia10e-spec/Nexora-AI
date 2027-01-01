import React, { useCallback, useEffect, useState } from 'react'
import {
  FileEdit,
  Sparkles,
  Copy,
  CheckCircle2,
  Trash2,
  Save,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import { Card } from '../../components/common/Card'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { ApiService } from '../../services/api'
import { AIProviderStatus, CoverLetterRecord } from '../../types/careerTools'
import { JobRecord } from '../../types/job'

export const CoverLettersPage: React.FC = () => {
  const [aiStatus, setAiStatus] = useState<AIProviderStatus | null>(null)
  const [jobs, setJobs] = useState<JobRecord[]>([])
  const [selectedJobId, setSelectedJobId] = useState<string>('')
  const [letters, setLetters] = useState<CoverLetterRecord[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [editorContent, setEditorContent] = useState<string>('')

  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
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
      const [statusRes, jobsRes, lettersRes] = await Promise.all([
        ApiService.getAIStatus(),
        ApiService.getJobs({ page: 1, page_size: 50 }),
        ApiService.listCoverLetters(),
      ])
      setAiStatus(statusRes)
      setJobs(jobsRes.items)
      if (jobsRes.items.length > 0 && !selectedJobId) {
        setSelectedJobId(jobsRes.items[0].id)
      }
      setLetters(lettersRes)
      if (lettersRes.length > 0) {
        setActiveId((prev) => prev || lettersRes[0].id)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load cover letter workspace.')
    } finally {
      setLoading(false)
    }
  }, [selectedJobId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const activeLetter = letters.find((l) => l.id === activeId) || letters[0] || null

  useEffect(() => {
    if (activeLetter) {
      setEditorContent(activeLetter.content)
    } else {
      setEditorContent('')
    }
  }, [activeLetter])

  const handleGenerate = async (jobIdToUse?: string) => {
    if (generating) return
    const targetJobId = jobIdToUse || selectedJobId
    if (!targetJobId) return
    setGenerating(true)
    setError(null)
    try {
      const created = await ApiService.generateCoverLetter(targetJobId)
      setLetters((prev) => [created, ...prev])
      setActiveId(created.id)
      setEditorContent(created.content)
      showToast(`Generated cover letter for ${created.company}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate cover letter.')
    } finally {
      setGenerating(false)
    }
  }

  const handleSaveEdit = async () => {
    if (!activeLetter) return
    setSaving(true)
    setError(null)
    try {
      const updated = await ApiService.updateCoverLetter(activeLetter.id, editorContent)
      setLetters((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
      showToast('Cover letter saved')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save cover letter.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    setError(null)
    try {
      await ApiService.deleteCoverLetter(id)
      const remaining = letters.filter((l) => l.id !== id)
      setLetters(remaining)
      setActiveId(remaining[0]?.id ?? null)
      showToast('Cover letter deleted')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete cover letter.')
    }
  }

  const handleCopy = async () => {
    if (!editorContent) return
    await navigator.clipboard.writeText(editorContent)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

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
            AI Cover Letter Generator
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Generate, edit, and store job-specific cover letters grounded in your uploaded resume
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
            <p className="font-semibold text-amber-300">AI Generation Unavailable</p>
            <p className="mt-0.5 text-amber-200/90">
              {aiStatus.message} Configure <code className="font-mono">GEMINI_API_KEY</code>,{' '}
              <code className="font-mono">OPENAI_API_KEY</code>, or{' '}
              <code className="font-mono">ANTHROPIC_API_KEY</code> in{' '}
              <code className="font-mono">backend/.env</code> to enable generation.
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

      {/* Generator Controls */}
      <Card className="flex flex-col md:flex-row md:items-end gap-4">
        <div className="flex-1 space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
            Select Target Job from PostgreSQL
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
                  {j.title} — {j.company} ({j.location})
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
          onClick={() => handleGenerate()}
        >
          {generating ? 'Generating...' : 'Generate Cover Letter'}
        </Button>
      </Card>

      {/* Saved Cover Letters & Editor */}
      {loading ? (
        <Card className="p-8 text-center text-xs text-slate-400">
          Loading saved cover letters...
        </Card>
      ) : letters.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <FileEdit className="w-7 h-7 text-cyan-400 mx-auto" />
          <p className="text-sm font-semibold text-white">No saved cover letters yet</p>
          <p className="text-xs text-slate-400">
            Upload your resume in AI Job Matching, configure an AI API key, and select a job above to generate one.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-3">
            {letters.map((letter) => (
              <div
                key={letter.id}
                onClick={() => setActiveId(letter.id)}
                className={`p-4 rounded-2xl border cursor-pointer transition-colors space-y-1.5 ${activeLetter?.id === letter.id
                  ? 'bg-[#142038] border-cyan-500/60'
                  : 'bg-[#0F182A] border-[#1E2D4A] hover:border-cyan-500/30'
                  }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-white truncate">{letter.job_title}</h4>
                    <p className="text-xs text-slate-400 truncate">{letter.company}</p>
                  </div>
                  <Badge variant="slate" size="sm">
                    {letter.provider}
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-500 font-mono">
                  Updated {new Date(letter.updated_at).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>

          {activeLetter && (
            <div className="lg:col-span-2">
              <Card className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2D4A]">
                  <div>
                    <h3 className="text-base font-bold text-white">{activeLetter.job_title}</h3>
                    <p className="text-xs text-slate-400">{activeLetter.company}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {activeLetter.job_id && aiStatus?.ai_configured && (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={generating}
                        icon={<RefreshCw className="w-3.5 h-3.5" />}
                        onClick={() => handleGenerate(activeLetter.job_id || undefined)}
                      >
                        Regenerate
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<Copy className="w-3.5 h-3.5" />}
                      onClick={handleCopy}
                    >
                      {copied ? 'Copied' : 'Copy'}
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      loading={saving}
                      icon={<Save className="w-3.5 h-3.5" />}
                      onClick={handleSaveEdit}
                    >
                      Save
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                      onClick={() => handleDelete(activeLetter.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>

                <textarea
                  rows={14}
                  value={editorContent}
                  onChange={(e) => setEditorContent(e.target.value)}
                  className="w-full bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 rounded-xl p-4 text-xs sm:text-sm text-slate-100 leading-relaxed focus:outline-none"
                />
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
