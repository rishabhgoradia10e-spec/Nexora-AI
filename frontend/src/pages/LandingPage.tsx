import React, { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  FileText,
  Search,
  MessageSquare,
  BarChart3,
} from 'lucide-react'
import { Navbar } from '../components/layout/Navbar'
import { Footer } from '../components/layout/Footer'
import { Button } from '../components/common/Button'
import { useAuth } from '../context/AuthContext'

export const LandingPage: React.FC = () => {
  const location = useLocation()
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    if (!location.hash) return
    const target = document.getElementById(location.hash.slice(1))
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' })
    }
  }, [location.hash])

  const features = [
    {
      icon: FileText,
      title: 'Resume ATS Analysis',
      path: '/dashboard/resume-analyzer',
      description:
        'Check formatting, section structure, measurable bullet points, and keyword alignment against job descriptions.',
    },
    {
      icon: Search,
      title: 'Job Discovery & Matching',
      path: '/dashboard/job-matching',
      description:
        'Compare your extracted skills against saved and synced job listings with clear matched and missing skills.',
    },
    {
      icon: MessageSquare,
      title: 'Cover Letters & Interview Prep',
      path: '/dashboard/cover-letters',
      description:
        'Draft role-specific cover letters and practice technical and behavioral interview questions grounded in your resume.',
    },
    {
      icon: BarChart3,
      title: 'Application Pipeline Tracking',
      path: '/dashboard/applications',
      description:
        'Organize applications across Wishlist, Applied, Assessment, Interview, and Offer stages with follow-up reminders.',
    },
  ]

  const workflowSteps = [
    {
      step: '01',
      title: 'Upload your resume',
      desc: 'Add a PDF, DOCX, or TXT resume to extract skills, experience level, and ATS feedback.',
    },
    {
      step: '02',
      title: 'Review matching jobs',
      desc: 'See ranked job matches with exact matched skills and skill gaps you can review or edit.',
    },
    {
      step: '03',
      title: 'Prepare your application',
      desc: 'Generate a tailored cover letter and interview prep notes for roles you want to apply to.',
    },
    {
      step: '04',
      title: 'Track every stage',
      desc: 'Save jobs, update application statuses, and stay on top of follow-up and interview dates.',
    },
  ]

  return (
    <div className="min-h-screen bg-[#0B1220] text-slate-100 flex flex-col overflow-x-hidden">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section (Shade 1: #0B1220) */}
        <section className="bg-[#0B1220] py-12 md:py-20 border-b border-[#1A2946]">
          <div className="max-w-[1150px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 min-w-0 text-left space-y-5">
              <h1 className="text-[32px] md:text-[48px] font-bold tracking-tight text-white leading-[1.15]">
                Find jobs that match your resume
              </h1>

              <p className="text-[16px] text-slate-300 leading-[1.6] max-w-xl">
                Upload your resume to get clear ATS feedback, compare your skills against open
                roles, track applications, and prepare for interviews in one place.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <Link to={isAuthenticated ? '/dashboard' : '/register'}>
                  <Button
                    variant="primary"
                    size="lg"
                    icon={<ArrowRight className="w-4 h-4" />}
                    iconPosition="right"
                    className="w-full sm:w-auto"
                  >
                    {isAuthenticated ? 'Open Dashboard' : 'Get started'}
                  </Button>
                </Link>
                {!isAuthenticated && (
                  <Link
                    to="/login"
                    className="text-center text-sm font-medium text-slate-300 hover:text-cyan-400 transition-colors duration-150 px-3 py-2"
                  >
                    Sign in
                  </Link>
                )}
              </div>
            </div>

            {/* Right Dashboard Preview */}
            <div className="lg:col-span-6 min-w-0">
              <div className="bg-[#0F182A] border border-[#1E2D4A] rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-[#070B14] border-b border-[#1A2946] flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2 min-w-0">
                    <span className="text-xs font-semibold text-white">Overview</span>
                    <span className="text-xs text-slate-500 font-mono truncate">/dashboard</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-300 bg-[#0F182A] border border-[#1E2D4A] px-2 py-0.5 rounded shrink-0">
                    Sample data
                  </span>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    <div className="p-2.5 sm:p-3 rounded-lg bg-[#070B14] border border-[#1A2946] min-w-0">
                      <div className="text-[11px] sm:text-xs text-slate-400 truncate">ATS Score</div>
                      <div className="text-base sm:text-xl font-bold text-white mt-1">86 / 100</div>
                    </div>
                    <div className="p-2.5 sm:p-3 rounded-lg bg-[#070B14] border border-[#1A2946] min-w-0">
                      <div className="text-[11px] sm:text-xs text-slate-400 truncate">Matched</div>
                      <div className="text-base sm:text-xl font-bold text-white mt-1">14</div>
                    </div>
                    <div className="p-2.5 sm:p-3 rounded-lg bg-[#070B14] border border-[#1A2946] min-w-0">
                      <div className="text-[11px] sm:text-xs text-slate-400 truncate">Interviews</div>
                      <div className="text-base sm:text-xl font-bold text-white mt-1">3</div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="p-3 rounded-lg bg-[#070B14] border border-[#1A2946] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          Backend Software Engineer
                        </div>
                        <div className="text-xs text-slate-400 truncate mt-0.5">
                          Remote &bull; Python, FastAPI, PostgreSQL
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-200 shrink-0">92% match</span>
                    </div>

                    <div className="p-3 rounded-lg bg-[#070B14] border border-[#1A2946] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          Full-Stack Developer
                        </div>
                        <div className="text-xs text-slate-400 truncate mt-0.5">
                          Hybrid &bull; React, TypeScript, SQL
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-200 shrink-0">85% match</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Capabilities Grid (Shade 2: #070B14) */}
        <section id="features" className="scroll-mt-20 bg-[#070B14] py-12 md:py-20 border-b border-[#1A2946]">
          <div className="max-w-[1150px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="text-[26px] md:text-[32px] font-bold text-white leading-[1.2]">
                What you can do
              </h2>
              <p className="text-[16px] text-slate-400 leading-[1.6] mt-2">
                Practical tools built around your actual resume and target job descriptions.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {features.map((f) => {
                const Icon = f.icon
                return (
                  <Link
                    key={f.title}
                    to={f.path}
                    className="h-full bg-[#0F182A] border border-[#1E2D4A] hover:border-cyan-500/50 rounded-lg p-6 flex flex-col justify-between transition-colors duration-150 group"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-lg bg-[#0B1220] border border-[#1E2D4A] flex items-center justify-center text-cyan-400 mb-4">
                        <Icon className="w-5 h-5" />
                      </div>

                      <h3 className="text-[20px] font-semibold text-white leading-[1.3]">
                        {f.title}
                      </h3>

                      <p className="text-[16px] text-slate-400 leading-[1.6] mt-2">
                        {f.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#1A2946] inline-flex items-center text-sm font-medium text-cyan-400 group-hover:text-cyan-300 transition-colors duration-150">
                      <span>{isAuthenticated ? 'Open in dashboard' : 'Sign in to open'}</span>
                      <ArrowRight className="w-4 h-4 ml-1.5" />
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        </section>

        {/* Workflow: How Nexora AI Works (Shade 1: #0B1220) */}
        <section id="workflow" className="scroll-mt-20 bg-[#0B1220] py-12 md:py-20 border-b border-[#1A2946]">
          <div className="max-w-[1150px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="text-[26px] md:text-[32px] font-bold text-white leading-[1.2]">
                How it works
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {workflowSteps.map((step) => (
                <div
                  key={step.step}
                  className="h-full bg-[#0F182A] border border-[#1E2D4A] rounded-lg p-6 flex flex-col"
                >
                  <span className="text-xs font-mono font-semibold text-slate-400">
                    Step {step.step}
                  </span>
                  <h3 className="text-[20px] font-semibold text-white leading-[1.3] mt-2.5">
                    {step.title}
                  </h3>
                  <p className="text-[16px] text-slate-400 leading-[1.6] mt-2">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Banner (Shade 2: #070B14) */}
        <section className="bg-[#070B14] py-12 md:py-20">
          <div className="max-w-[1150px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-lg bg-[#0F182A] border border-[#1E2D4A] p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="max-w-xl space-y-2">
                <h2 className="text-[26px] md:text-[32px] font-bold text-white leading-[1.2]">
                  Try it with your resume
                </h2>
                <p className="text-[16px] text-slate-400 leading-[1.6]">
                  Create a free account to analyze your resume, match with open roles, and track
                  your applications.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full md:w-auto shrink-0">
                <Link to={isAuthenticated ? '/dashboard' : '/register'}>
                  <Button
                    variant="primary"
                    size="lg"
                    icon={<ArrowRight className="w-4 h-4" />}
                    iconPosition="right"
                    className="w-full sm:w-auto"
                  >
                    {isAuthenticated ? 'Open Dashboard' : 'Get started'}
                  </Button>
                </Link>
                {!isAuthenticated && (
                  <Link
                    to="/login"
                    className="text-center text-sm font-medium text-slate-300 hover:text-cyan-400 transition-colors duration-150 px-3 py-2"
                  >
                    Sign in
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
