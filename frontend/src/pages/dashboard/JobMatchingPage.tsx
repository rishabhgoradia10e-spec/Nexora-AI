import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Upload,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Bookmark,
  Plus,
  X,
  FileText,
  ExternalLink,
  AlertCircle,
} from 'lucide-react'
import { Card } from '../../components/common/Card'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { ApiService } from '../../services/api'
import { ExperienceLevel } from '../../types/job'
import { JobMatchItem, ResumeRecord } from '../../types/matching'

const EXPERIENCE_LEVELS: ExperienceLevel[] = ['Entry', 'Mid', 'Senior', 'Lead']

export const JobMatchingPage: React.FC = () => {
  const [resume, setResume] = useState<ResumeRecord | null>(null)
  const [matches, setMatches] = useState<JobMatchItem[]>([])
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)

  const [minScore, setMinScore] = useState<number>(0)
  const [experienceFilter, setExperienceFilter] = useState<'All' | ExperienceLevel>('All')

  const [loading, setLoading] = useState<boolean>(true)
  const [uploading, setUploading] = useState<boolean>(false)
  const [savingSkills, setSavingSkills] = useState<boolean>(false)
  const [savingJobId, setSavingJobId] = useState<string | null>(null)
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set())
  const [applyingJobId, setApplyingJobId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const [editableSkills, setEditableSkills] = useState<string[]>([])
  const [newSkill, setNewSkill] = useState<string>('')
  const [skillsDirty, setSkillsDirty] = useState<boolean>(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  const loadMatches = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await ApiService.getMatchedJobs({
        min_score: minScore,
        experience_level: experienceFilter === 'All' ? '' : experienceFilter,
      })
      setResume(res.resume)
      if (res.resume) {
        setEditableSkills(res.resume.custom_skills)
        setSkillsDirty(false)
      }
      setMatches(res.items)
      setSelectedJobId((prev) => {
        if (prev && res.items.some((m) => m.job_id === prev)) return prev
        return res.items[0]?.job_id ?? null
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load AI job matches.')
    } finally {
      setLoading(false)
    }
  }, [minScore, experienceFilter])

  useEffect(() => {
    loadMatches()
    ApiService.getApplications()
      .then((res) => {
        const ids = new Set(res.items.map((a) => a.job_id).filter((id): id is string => !!id))
        setAppliedJobIds(ids)
      })
      .catch(() => {})
  }, [loadMatches])

  const handleAddToApplications = async (job: JobMatchItem) => {
    if (appliedJobIds.has(job.job_id)) return
    setApplyingJobId(job.job_id)
    setError(null)
    try {
      await ApiService.createApplication({
        job_id: job.job_id,
        status: 'Applied',
      })
      setAppliedJobIds((prev) => new Set(prev).add(job.job_id))
      showToast(`Added "${job.title}" to Applications`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add application.')
    } finally {
      setApplyingJobId(null)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const lower = file.name.toLowerCase()
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx')) {
      setError('Unsupported file format. Please upload a PDF or DOCX resume.')
      return
    }
    if (file.size === 0) {
      setError('Selected file is empty.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Resume file exceeds the 5 MB size limit.')
      return
    }

    setUploading(true)
    setError(null)
    try {
      const uploaded = await ApiService.uploadResume(file)
      setResume(uploaded)
      setEditableSkills(uploaded.custom_skills)
      setSkillsDirty(false)
      showToast(`Parsed "${uploaded.file_name}" and scored PostgreSQL jobs`)
      await loadMatches()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload resume.')
    } finally {
      setUploading(false)
    }
  }

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newSkill.trim()
    if (!trimmed) return
    if (editableSkills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setNewSkill('')
      return
    }
    setEditableSkills((prev) => [...prev, trimmed])
    setNewSkill('')
    setSkillsDirty(true)
  }

  const handleRemoveSkill = (skillToRemove: string) => {
    setEditableSkills((prev) => prev.filter((s) => s !== skillToRemove))
    setSkillsDirty(true)
  }

  const handleSaveSkills = async () => {
    if (!resume) return
    setSavingSkills(true)
    setError(null)
    try {
      const updated = await ApiService.updateResumeSkills(
        editableSkills,
        resume.experience_years
      )
      setResume(updated)
      setEditableSkills(updated.custom_skills)
      setSkillsDirty(false)
      showToast('Skills updated and match scores recalculated')
      await loadMatches()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update skills.')
    } finally {
      setSavingSkills(false)
    }
  }

  const handleToggleSaveJob = async (job: JobMatchItem) => {
    setSavingJobId(job.job_id)
    try {
      const res = job.is_saved
        ? await ApiService.unsaveJob(job.job_id)
        : await ApiService.saveJob(job.job_id)
      setMatches((prev) =>
        prev.map((m) =>
          m.job_id === job.job_id ? { ...m, is_saved: res.is_saved } : m
        )
      )
      showToast(res.is_saved ? `Saved "${job.title}"` : `Removed "${job.title}" from Saved Jobs`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update bookmark.')
    } finally {
      setSavingJobId(null)
    }
  }

  const currentMatch = matches.find((m) => m.job_id === selectedJobId) || matches[0] || null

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
            AI Job Matching
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Upload your PDF or DOCX resume to extract skills and rank PostgreSQL jobs with explainable scores
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button
            variant="primary"
            size="sm"
            loading={uploading}
            icon={<Upload className="w-4 h-4" />}
            onClick={() => fileInputRef.current?.click()}
          >
            {resume ? 'Upload New Resume' : 'Upload Resume (PDF / DOCX)'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Resume Summary & Editable Skills */}
      {resume && (
        <Card className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1E2D4A]">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{resume.file_name}</p>
                <p className="text-[11px] text-slate-400 font-mono">
                  {resume.file_type.toUpperCase()} &bull; {(resume.file_size / 1024).toFixed(1)} KB &bull;{' '}
                  Detected Level: {resume.detected_level}
                  {resume.experience_years !== null ? ` (${resume.experience_years} yrs)` : ''}
                </p>
              </div>
            </div>

            {skillsDirty && (
              <Button
                variant="primary"
                size="sm"
                loading={savingSkills}
                onClick={handleSaveSkills}
              >
                Save Skills &amp; Re-score
              </Button>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Your Extracted &amp; Custom Skills ({editableSkills.length})
              </span>
              <form onSubmit={handleAddSkill} className="flex items-center space-x-2">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="Add skill (e.g. Docker)"
                  className="bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 rounded-xl px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
                />
                <Button type="submit" variant="secondary" size="sm" icon={<Plus className="w-3.5 h-3.5" />}>
                  Add
                </Button>
              </form>
            </div>

            {editableSkills.length === 0 ? (
              <p className="text-xs text-slate-400">
                No technical skills detected automatically. Add your skills above to calculate match scores.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {editableSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-[#070B14] border border-[#1E2D4A] text-cyan-300"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-slate-500 hover:text-rose-400"
                      title={`Remove ${skill}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Empty State: No Resume Yet */}
      {!loading && !resume && (
        <Card className="p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h3 className="text-base font-bold text-white">Upload Your Resume to Start Matching</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Supported formats: PDF and DOCX (max 5 MB). We extract your skills locally, compare them
              against PostgreSQL job requirements, and explain every score transparently.
            </p>
          </div>
          <div>
            <Button
              variant="primary"
              size="md"
              loading={uploading}
              icon={<Upload className="w-4 h-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Select PDF or DOCX Resume
            </Button>
          </div>
        </Card>
      )}

      {/* Ranked Matching Jobs & Detailed Analysis */}
      {resume && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="bg-[#0F182A] border border-[#1E2D4A] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-2">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Min Match:
                </label>
                <select
                  value={minScore}
                  onChange={(e) => setMinScore(Number(e.target.value))}
                  className="bg-[#070B14] border border-[#1E2D4A] rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
                >
                  <option value={0}>All Scores (0%+)</option>
                  <option value={50}>50%+ Match</option>
                  <option value={70}>70%+ Match</option>
                  <option value={85}>85%+ Match</option>
                </select>
              </div>

              <div className="flex items-center space-x-2">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Experience:
                </label>
                <select
                  value={experienceFilter}
                  onChange={(e) => setExperienceFilter(e.target.value as 'All' | ExperienceLevel)}
                  className="bg-[#070B14] border border-[#1E2D4A] rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="All">All Levels</option>
                  {EXPERIENCE_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Badge variant="cyan" size="sm">
              {matches.length} Ranked {matches.length === 1 ? 'Match' : 'Matches'}
            </Badge>
          </div>

          {loading ? (
            <Card className="p-8 text-center text-xs text-slate-400">
              Calculating explainable job match scores...
            </Card>
          ) : matches.length === 0 ? (
            <Card className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-300 font-semibold">No matching jobs found</p>
              <p className="text-xs text-slate-400">
                Try lowering the minimum match score filter or add jobs in Job Discovery.
              </p>
              <Link to="/dashboard/jobs" className="inline-block">
                <Button variant="outline" size="sm">
                  Go to Find Jobs
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Ranked Job List */}
              <div className="space-y-3">
                {matches.map((item) => {
                  const isSelected = currentMatch?.job_id === item.job_id
                  return (
                    <div
                      key={item.job_id}
                      onClick={() => setSelectedJobId(item.job_id)}
                      className={`p-4 rounded-2xl border cursor-pointer transition-colors space-y-2 ${
                        isSelected
                          ? 'bg-[#142038] border-cyan-500/60'
                          : 'bg-[#0F182A] border-[#1E2D4A] hover:border-cyan-500/30'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-white truncate">{item.title}</h4>
                          <p className="text-xs text-slate-400 truncate">
                            {item.company} &bull; {item.location}
                          </p>
                        </div>
                        <span className="text-sm font-extrabold font-mono text-cyan-400 shrink-0">
                          {item.overall_score}%
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                        <span>
                          {item.experience_level} &bull; {item.workplace_type}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleToggleSaveJob(item)
                          }}
                          disabled={savingJobId === item.job_id}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border transition-colors ${
                            item.is_saved
                              ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300'
                              : 'bg-[#070B14] border-[#1E2D4A] text-slate-400 hover:text-white'
                          }`}
                        >
                          <Bookmark className="w-3 h-3" />
                          <span>{item.is_saved ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Detailed Explainable Analysis */}
              {currentMatch && (
                <div className="lg:col-span-2 space-y-5">
                  <Card className="space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#1E2D4A]">
                      <div>
                        <h3 className="text-lg font-bold text-white">{currentMatch.title}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {currentMatch.company} &bull; {currentMatch.location} &bull;{' '}
                          {currentMatch.workplace_type} &bull; {currentMatch.employment_type}
                        </p>
                        {currentMatch.salary_range && (
                          <p className="text-xs font-mono text-cyan-400 mt-1">
                            {currentMatch.salary_range}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          variant={currentMatch.is_saved ? 'secondary' : 'outline'}
                          size="sm"
                          loading={savingJobId === currentMatch.job_id}
                          icon={<Bookmark className="w-3.5 h-3.5" />}
                          onClick={() => handleToggleSaveJob(currentMatch)}
                        >
                          {currentMatch.is_saved ? 'Saved' : 'Save Job'}
                        </Button>
                        <Button
                          variant={appliedJobIds.has(currentMatch.job_id) ? 'secondary' : 'primary'}
                          size="sm"
                          disabled={appliedJobIds.has(currentMatch.job_id)}
                          loading={applyingJobId === currentMatch.job_id}
                          onClick={() => handleAddToApplications(currentMatch)}
                        >
                          {appliedJobIds.has(currentMatch.job_id)
                            ? 'In Applications'
                            : 'Add to Applications'}
                        </Button>
                        {currentMatch.apply_url && (
                          <a
                            href={currentMatch.apply_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors"
                          >
                            <span>Apply</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Score Breakdown */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A]">
                        <span className="text-xs text-slate-400 block">Overall Match</span>
                        <span className="text-2xl font-extrabold text-white font-mono">
                          {currentMatch.overall_score}%
                        </span>
                        <p className="text-[11px] text-slate-500 mt-1">
                          75% skills + 25% experience
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A]">
                        <span className="text-xs text-slate-400 block">Skills Overlap</span>
                        <span className="text-2xl font-extrabold text-cyan-400 font-mono">
                          {currentMatch.skills_score}%
                        </span>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {currentMatch.matched_skills.length} of{' '}
                          {currentMatch.extracted_job_skills.length} skills
                        </p>
                      </div>

                      <div className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A]">
                        <span className="text-xs text-slate-400 block">Experience Fit</span>
                        <span className="text-2xl font-extrabold text-sky-400 font-mono">
                          {currentMatch.experience_score}%
                        </span>
                        <p className="text-[11px] text-slate-500 mt-1 truncate">
                          {currentMatch.experience_level} level role
                        </p>
                      </div>
                    </div>

                    {/* Explainable Reasons */}
                    <div className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-2">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                        Score Explanation
                      </h4>
                      <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside">
                        {currentMatch.reasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Matched vs Missing Skills */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-2.5">
                        <div className="flex items-center space-x-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span className="text-xs font-bold text-white uppercase tracking-wider">
                            Matched Skills ({currentMatch.matched_skills.length})
                          </span>
                        </div>
                        {currentMatch.matched_skills.length === 0 ? (
                          <p className="text-xs text-slate-500">No overlapping skills yet.</p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {currentMatch.matched_skills.map((skill) => (
                              <span
                                key={skill}
                                className="text-xs font-mono px-2.5 py-1 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-300"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-2.5">
                        <div className="flex items-center space-x-2">
                          <AlertTriangle className="w-4 h-4 text-amber-400" />
                          <span className="text-xs font-bold text-white uppercase tracking-wider">
                            Missing Skills ({currentMatch.missing_skills.length})
                          </span>
                        </div>
                        {currentMatch.missing_skills.length === 0 ? (
                          <p className="text-xs text-emerald-400">
                            All detected job skills are covered by your profile.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {currentMatch.missing_skills.map((skill) => (
                              <span
                                key={skill}
                                className="text-xs font-mono px-2.5 py-1 rounded-lg bg-amber-950/40 border border-amber-500/30 text-amber-300"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
