import React, { useState } from 'react'
import {
  Upload,
  Sparkles,
  RefreshCw,
  Download,
  Copy,
} from 'lucide-react'
import { Card } from '../../components/common/Card'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { SamplePreviewBanner } from '../../components/common/SamplePreviewBanner'

export const ResumeAnalyzerPage: React.FC = () => {
  const [analyzing, setAnalyzing] = useState(false)
  const [score, setScore] = useState(88)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

  const handleReanalyze = () => {
    setAnalyzing(true)
    setTimeout(() => {
      setScore(92)
      setAnalyzing(false)
    }, 1200)
  }

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
  }

  const rewriteExamples = [
    {
      before: 'Worked on backend APIs using FastAPI and helped improve performance.',
      after:
        'Engineered 14 high-throughput asynchronous FastAPI microservices, reducing p99 response latency by 38% under 25M daily requests.',
      impact: '+42% ATS Impact Score',
    },
    {
      before: 'Managed database migrations and tables in PostgreSQL.',
      after:
        'Architected relational schema topologies with PostgreSQL and SQLAlchemy 2.0; introduced read-replica pooling to eliminate connection deadlock incidents.',
      impact: '+35% Technical Keyword Match',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            AI Resume Analyzer &amp; ATS Optimizer
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Evaluate your resume against enterprise applicant tracking systems (Greenhouse, Lever, Workday)
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleReanalyze}
            loading={analyzing}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin' : ''}`} />}
          >
            Re-run Analysis
          </Button>
          <Button variant="primary" size="sm" icon={<Download className="w-3.5 h-3.5" />}>
            Export ATS PDF
          </Button>
        </div>
      </div>

      <SamplePreviewBanner moduleName="Resume Analyzer" />

      {/* Top Banner: Drag & Drop Zone */}
      <div className="bg-[#0F182A] border-2 border-dashed border-[#1E2D4A] hover:border-cyan-500/50 rounded-2xl p-6 sm:p-8 text-center transition-colors">
        <div className="max-w-md mx-auto space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-cyan-950/70 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto shadow-glow-cyan-sm">
            <Upload className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">Upload Your Resume for Instant Scoring</h4>
            <p className="text-xs text-slate-400 mt-1">Supports PDF, DOCX, or Plain Text (up to 10MB)</p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button variant="primary" size="sm">
              Select Resume File
            </Button>
            <span className="text-xs text-slate-500">or</span>
            <button
              onClick={() => handleReanalyze()}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold underline underline-offset-4"
            >
              Analyze Active Profile Data
            </button>
          </div>
        </div>
      </div>

      {/* Score Overview and Dimension Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main ATS Compatibility Meter */}
        <Card className="flex flex-col items-center justify-center text-center p-8 bg-gradient-to-b from-[#0F182A] to-[#142038]">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
            Overall ATS Compatibility
          </span>

          <div className="relative my-6 w-36 h-36 rounded-full border-4 border-[#1A2946] border-t-cyan-400 border-r-cyan-400 flex flex-col items-center justify-center shadow-glow-cyan">
            <span className="text-4xl font-extrabold text-white font-mono">{score}</span>
            <span className="text-xs text-slate-400">/ 100</span>
          </div>

          <Badge variant="emerald" size="md" dot>
            Enterprise Ready (Top 8%)
          </Badge>
          <p className="text-xs text-slate-400 mt-3 max-w-xs leading-relaxed">
            Your profile strongly passes automated filters for Senior Full-Stack and Platform Architect job posts.
          </p>
        </Card>

        {/* Granular Dimension Breakdown */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between pb-4 border-b border-[#1A2946]">
            <h3 className="text-base font-bold text-white">ATS Scoring Breakdown</h3>
            <span className="text-xs text-slate-400 font-mono">Algorithm v2.4</span>
          </div>

          <div className="space-y-4 mt-4">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-300">Keyword Optimization &amp; Density</span>
                <span className="text-cyan-400">92%</span>
              </div>
              <div className="w-full h-2 bg-[#070B14] rounded-full overflow-hidden">
                <div className="h-full bg-cyan-400 rounded-full" style={{ width: '92%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-300">Quantifiable Impact &amp; Metrics</span>
                <span className="text-sky-400">84%</span>
              </div>
              <div className="w-full h-2 bg-[#070B14] rounded-full overflow-hidden">
                <div className="h-full bg-sky-400 rounded-full" style={{ width: '84%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-300">Structure &amp; Machine Parsability</span>
                <span className="text-emerald-400">95%</span>
              </div>
              <div className="w-full h-2 bg-[#070B14] rounded-full overflow-hidden">
                <div className="h-full bg-emerald-400 rounded-full" style={{ width: '95%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-300">Brevity &amp; Seniority Tone Alignment</span>
                <span className="text-amber-400">86%</span>
              </div>
              <div className="w-full h-2 bg-[#070B14] rounded-full overflow-hidden">
                <div className="h-full bg-amber-400 rounded-full" style={{ width: '86%' }} />
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#1A2946] grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-2.5 bg-[#070B14] rounded-xl border border-[#1E2D4A]">
              <span className="text-slate-500 block">Matched Keywords</span>
              <span className="font-bold text-white text-sm">38 Terms</span>
            </div>
            <div className="p-2.5 bg-[#070B14] rounded-xl border border-[#1E2D4A]">
              <span className="text-slate-500 block">Missing Critical</span>
              <span className="font-bold text-rose-400 text-sm">3 Gaps</span>
            </div>
            <div className="p-2.5 bg-[#070B14] rounded-xl border border-[#1E2D4A] col-span-2 sm:col-span-1">
              <span className="text-slate-500 block">Readability Grade</span>
              <span className="font-bold text-emerald-400 text-sm">Level 11 (Clear)</span>
            </div>
          </div>
        </Card>
      </div>

      {/* AI Bullet Point Enhancer: Before vs. After */}
      <Card>
        <div className="flex items-center justify-between pb-4 border-b border-[#1A2946]">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white">AI Bullet Point Enhancer</h3>
          </div>
          <Badge variant="cyan" size="sm">High Impact Suggestions</Badge>
        </div>

        <div className="mt-4 space-y-4">
          {rewriteExamples.map((item, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase text-slate-400 tracking-wider">
                  Improvement #{idx + 1}
                </span>
                <span className="text-xs font-semibold text-emerald-400">{item.impact}</span>
              </div>

              {/* Before */}
              <div className="p-3 rounded-lg bg-rose-950/20 border border-rose-900/30 text-xs">
                <span className="text-rose-400 font-bold block mb-1">Original Draft:</span>
                <p className="text-slate-300">{item.before}</p>
              </div>

              {/* After */}
              <div className="p-3 rounded-lg bg-cyan-950/30 border border-cyan-500/30 text-xs relative">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-cyan-400 font-bold flex items-center space-x-1">
                    <Sparkles className="w-3.5 h-3.5 mr-1" />
                    <span>AI Enhanced Version:</span>
                  </span>
                  <button
                    onClick={() => handleCopy(item.after, idx)}
                    className="p-1 rounded text-slate-400 hover:text-white transition-colors"
                    title="Copy enhanced bullet"
                  >
                    {copiedIndex === idx ? (
                      <span className="text-[10px] text-emerald-400 font-bold">Copied!</span>
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <p className="text-slate-100 font-medium leading-relaxed">{item.after}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
