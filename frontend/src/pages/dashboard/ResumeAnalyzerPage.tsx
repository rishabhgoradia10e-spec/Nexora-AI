import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Upload,
  Sparkles,
  RefreshCw,
  Download,
  FileText,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react'
import { Card } from '../../components/common/Card'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { ApiService } from '../../services/api'
import { ResumeAnalysisData } from '../../types/resumeAnalyzer'

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export const ResumeAnalyzerPage: React.FC = () => {
  const [analysis, setAnalysis] = useState<ResumeAnalysisData | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [selectedFileMeta, setSelectedFileMeta] = useState<{ name: string; size: number } | null>(
    null
  )
  const [reanalyzing, setReanalyzing] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const showToast = (message: string) => {
    setToast(message)
    setTimeout(() => setToast(null), 3500)
  }

  const loadCurrentAnalysis = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const current = await ApiService.getCurrentResumeAnalysis()
      setAnalysis(current)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load resume analysis.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCurrentAnalysis()
  }, [loadCurrentAnalysis])

  const processFileUpload = async (file: File) => {
    setError(null)
    const lower = file.name.toLowerCase()
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx') && !lower.endsWith('.txt')) {
      setError('Unsupported file format. Please select a PDF, DOCX, or TXT file.')
      return
    }
    if (file.size === 0) {
      setError('Selected file is empty.')
      return
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('File exceeds the 10 MB limit. Please upload a smaller resume.')
      return
    }

    setSelectedFileMeta({ name: file.name, size: file.size })
    setUploading(true)
    setUploadProgress(0)

    try {
      const result = await ApiService.uploadResumeForAnalysis(file, setUploadProgress)
      setAnalysis(result)
      showToast(`Analyzed "${result.file_name}" (ATS Score: ${result.overall_score}/100)`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload and analyze resume.')
    } finally {
      setUploading(false)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) {
      await processFileUpload(file)
    }
  }

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      await processFileUpload(file)
    }
  }

  const handleReanalyze = async () => {
    if (!analysis) return
    setReanalyzing(true)
    setError(null)
    try {
      const updated = await ApiService.reanalyzeResume()
      setAnalysis(updated)
      showToast(`Re-ran ATS analysis (Score: ${updated.overall_score}/100)`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to re-run analysis.')
    } finally {
      setReanalyzing(false)
    }
  }

  const handleExportPdf = async () => {
    if (!analysis) return
    setExporting(true)
    setError(null)
    try {
      const blob = await ApiService.exportAtsPdf()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'nexora-ats-report.pdf'
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      showToast('Exported ATS PDF report')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export ATS PDF.')
    } finally {
      setExporting(false)
    }
  }

  const scoreTier =
    !analysis
      ? null
      : analysis.overall_score >= 80
      ? { label: 'ATS Ready', variant: 'emerald' as const }
      : analysis.overall_score >= 60
      ? { label: 'Good Foundation', variant: 'cyan' as const }
      : { label: 'Needs Improvement', variant: 'amber' as const }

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
            Resume Analyzer &amp; ATS Optimizer
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Upload your resume (PDF, DOCX, or TXT) for real PostgreSQL-backed ATS compatibility scoring
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleReanalyze}
            loading={reanalyzing}
            disabled={!analysis || uploading}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${reanalyzing ? 'animate-spin' : ''}`} />}
          >
            Re-run Analysis
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleExportPdf}
            loading={exporting}
            disabled={!analysis || uploading}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Export ATS PDF
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`bg-[#0F182A] border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center transition-colors ${
          dragging ? 'border-cyan-400 bg-[#142038]' : 'border-[#1E2D4A] hover:border-cyan-500/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="max-w-md mx-auto space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-cyan-950/70 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto shadow-glow-cyan-sm">
            <Upload className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">
              {analysis ? 'Upload a New Resume Version' : 'Upload Your Resume for Real ATS Scoring'}
            </h4>
            <p className="text-xs text-slate-400 mt-1">
              Supports PDF, DOCX, or TXT (up to 10 MB) &bull; Drag &amp; drop or select a file
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              Select Resume File
            </Button>
          </div>

          {(selectedFileMeta || uploading) && (
            <div className="pt-2 space-y-2 text-left bg-[#070B14] border border-[#1E2D4A] rounded-xl p-3">
              {selectedFileMeta && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium truncate">
                    {selectedFileMeta.name}
                  </span>
                  <span className="text-slate-400 font-mono shrink-0 ml-2">
                    {formatFileSize(selectedFileMeta.size)}
                  </span>
                </div>
              )}
              {uploading && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-cyan-300 font-mono">
                    <span>Uploading &amp; analyzing...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-[#0F182A] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-cyan-400 rounded-full transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Loading / Empty / Live Analysis States */}
      {loading ? (
        <Card className="p-10 text-center text-xs text-slate-400">
          Loading saved resume analysis...
        </Card>
      ) : !analysis ? (
        <Card className="p-10 text-center space-y-3">
          <FileText className="w-8 h-8 text-cyan-400 mx-auto" />
          <h3 className="text-base font-bold text-white">No Resume Analyzed Yet</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Upload a PDF, DOCX, or TXT resume above to compute your real ATS compatibility score,
            keyword coverage, measurable impact metrics, and improvement suggestions.
          </p>
        </Card>
      ) : (
        <>
          {/* Active Resume Metadata Bar */}
          <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{analysis.file_name}</p>
                <p className="text-[11px] text-slate-400 font-mono">
                  {analysis.file_type.toUpperCase()} &bull; {formatFileSize(analysis.file_size)} &bull;{' '}
                  {analysis.word_count} words &bull; Detected Level: {analysis.detected_level}
                  {analysis.experience_years !== null ? ` (${analysis.experience_years} yrs)` : ''}
                </p>
              </div>
            </div>
            <Badge variant="cyan" size="sm">
              Stored in PostgreSQL
            </Badge>
          </Card>

          {/* Score Overview and Dimension Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="flex flex-col items-center justify-center text-center p-8 bg-gradient-to-b from-[#0F182A] to-[#142038]">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                Overall ATS Compatibility
              </span>

              <div className="relative my-6 w-36 h-36 rounded-full border-4 border-[#1A2946] border-t-cyan-400 border-r-cyan-400 flex flex-col items-center justify-center shadow-glow-cyan">
                <span className="text-4xl font-extrabold text-white font-mono">
                  {analysis.overall_score}
                </span>
                <span className="text-xs text-slate-400">/ 100</span>
              </div>

              {scoreTier && (
                <Badge variant={scoreTier.variant} size="md" dot>
                  {scoreTier.label}
                </Badge>
              )}
              <p className="text-xs text-slate-400 mt-3 max-w-xs leading-relaxed">
                Calculated from keyword coverage, quantified impact, ATS structure, and readability.
              </p>
            </Card>

            <Card className="lg:col-span-2">
              <div className="flex items-center justify-between pb-4 border-b border-[#1E2D4A]">
                <h3 className="text-base font-bold text-white">ATS Scoring Breakdown</h3>
                <span className="text-xs text-slate-400 font-mono">Live Resume Metrics</span>
              </div>

              <div className="space-y-4 mt-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-300">Keyword Optimization &amp; Skills</span>
                    <span className="text-cyan-400">{analysis.keyword_score}%</span>
                  </div>
                  <div className="w-full h-2 bg-[#070B14] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-cyan-400 rounded-full"
                      style={{ width: `${analysis.keyword_score}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-300">Measurable Achievements &amp; Impact</span>
                    <span className="text-sky-400">{analysis.impact_score}%</span>
                  </div>
                  <div className="w-full h-2 bg-[#070B14] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-400 rounded-full"
                      style={{ width: `${analysis.impact_score}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-300">Structure &amp; Machine Parsability</span>
                    <span className="text-emerald-400">{analysis.structure_score}%</span>
                  </div>
                  <div className="w-full h-2 bg-[#070B14] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 rounded-full"
                      style={{ width: `${analysis.structure_score}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-300">Readability &amp; Brevity</span>
                    <span className="text-amber-400">{analysis.readability_score}%</span>
                  </div>
                  <div className="w-full h-2 bg-[#070B14] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full"
                      style={{ width: `${analysis.readability_score}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#1E2D4A] grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 bg-[#070B14] rounded-xl border border-[#1E2D4A]">
                  <span className="text-slate-500 block">Detected Skills</span>
                  <span className="font-bold text-white text-sm">
                    {analysis.matched_keywords.length} Terms
                  </span>
                </div>
                <div className="p-2.5 bg-[#070B14] rounded-xl border border-[#1E2D4A]">
                  <span className="text-slate-500 block">Quantified Lines</span>
                  <span className="font-bold text-cyan-400 text-sm">
                    {analysis.quantified_bullets_count} / {analysis.total_bullets_count}
                  </span>
                </div>
                <div className="p-2.5 bg-[#070B14] rounded-xl border border-[#1E2D4A] col-span-2 sm:col-span-1">
                  <span className="text-slate-500 block">Readability</span>
                  <span className="font-bold text-emerald-400 text-sm">
                    {analysis.readability_grade}
                  </span>
                </div>
              </div>
            </Card>
          </div>

          {/* Skills & Structure Details */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="space-y-3">
              <h3 className="text-base font-bold text-white">Extracted Skills</h3>
              {analysis.matched_keywords.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No canonical technical or domain skills detected yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {analysis.matched_keywords.map((skill) => (
                    <span
                      key={skill}
                      className="text-xs font-mono px-2.5 py-1 rounded-lg bg-[#070B14] border border-[#1E2D4A] text-cyan-300"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </Card>

            <Card className="space-y-3">
              <h3 className="text-base font-bold text-white">Section Coverage</h3>
              <div className="flex flex-wrap gap-2">
                {analysis.detected_sections.map((sec) => (
                  <Badge key={sec} variant="emerald" size="sm">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    {sec}
                  </Badge>
                ))}
                {analysis.missing_sections.map((sec) => (
                  <Badge key={sec} variant="amber" size="sm">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    Missing: {sec}
                  </Badge>
                ))}
              </div>
            </Card>
          </div>

          {/* Actionable Improvement Suggestions */}
          <Card>
            <div className="flex items-center justify-between pb-4 border-b border-[#1E2D4A]">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">
                  Actionable Improvement Suggestions
                </h3>
              </div>
              <Badge variant="cyan" size="sm">
                {analysis.suggestions.length}{' '}
                {analysis.suggestions.length === 1 ? 'Recommendation' : 'Recommendations'}
              </Badge>
            </div>

            <div className="mt-4 space-y-3">
              {analysis.suggestions.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{item.title}</span>
                    <Badge
                      variant={
                        item.priority === 'High'
                          ? 'rose'
                          : item.priority === 'Medium'
                          ? 'amber'
                          : 'cyan'
                      }
                      size="sm"
                    >
                      {item.priority} &bull; {item.category}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
