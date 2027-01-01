import React, { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  FileText,
  Search,
  MessageSquare,
  BarChart3,
  CheckCircle2,
} from 'lucide-react'
import { Navbar } from '../components/layout/Navbar'
import { Footer } from '../components/layout/Footer'
import { Button } from '../components/common/Button'
import { HealthIndicator } from '../components/common/HealthIndicator'

export const LandingPage: React.FC = () => {
  const location = useLocation()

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
      description:
        'Check formatting, section structure, measurable bullet points, and keyword alignment against job descriptions.',
    },
    {
      icon: Search,
      title: 'Job Discovery & Matching',
      description:
        'Compare your extracted skills against saved and synced job listings with clear matched and missing skills.',
    },
    {
      icon: MessageSquare,
      title: 'Cover Letters & Interview Prep',
      description:
        'Draft role-specific cover letters and practice technical and behavioral interview questions grounded in your resume.',
    },
    {
      icon: BarChart3,
      title: 'Application Pipeline Tracking',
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
    <div className="min-h-screen bg-[#FAFAF8] text-[#1A1A1A] flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-12 sm:py-20 border-b border-[#E5E5E0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 text-left space-y-5">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#1A1A1A] leading-tight">
                Find jobs that match your resume
              </h1>

              <p className="text-base sm:text-lg text-[#4A4A45] leading-relaxed max-w-xl">
                Upload your resume to get clear ATS feedback, compare your skills against open
                roles, track applications, and prepare for interviews in one place.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <Link to="/register">
                  <Button
                    variant="primary"
                    size="lg"
                    theme="light"
                    icon={<ArrowRight className="w-4 h-4" />}
                    iconPosition="right"
                    className="w-full sm:w-auto"
                  >
                    Get started
                  </Button>
                </Link>
                <Link to="/login">
                  <Button
                    variant="secondary"
                    size="lg"
                    theme="light"
                    className="w-full sm:w-auto"
                  >
                    Sign in
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right Dashboard Preview */}
            <div className="lg:col-span-6">
              <div className="bg-white border border-[#E5E5E0] rounded-lg p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E0]">
                  <span className="text-xs font-semibold text-[#1A1A1A]">
                    Candidate Workspace Preview
                  </span>
                  <span className="text-[11px] font-mono text-[#1F6F5C]">
                    ATS + Job Matching
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-md bg-[#FAFAF8] border border-[#E5E5E0]">
                    <div className="text-[11px] text-[#52524E]">ATS Score</div>
                    <div className="text-xl font-bold text-[#1F6F5C] mt-0.5">86 / 100</div>
                  </div>
                  <div className="p-3 rounded-md bg-[#FAFAF8] border border-[#E5E5E0]">
                    <div className="text-[11px] text-[#52524E]">Matched Roles</div>
                    <div className="text-xl font-bold text-[#1A1A1A] mt-0.5">14</div>
                  </div>
                  <div className="p-3 rounded-md bg-[#FAFAF8] border border-[#E5E5E0]">
                    <div className="text-[11px] text-[#52524E]">Interviews</div>
                    <div className="text-xl font-bold text-[#1A1A1A] mt-0.5">3</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="p-3 rounded-md border border-[#E5E5E0] flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-[#1A1A1A]">
                        Backend Software Engineer
                      </div>
                      <div className="text-[11px] text-[#52524E]">
                        Remote &bull; Python, FastAPI, PostgreSQL
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#1F6F5C]">92% match</span>
                  </div>

                  <div className="p-3 rounded-md border border-[#E5E5E0] flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-[#1A1A1A]">
                        Full-Stack Developer
                      </div>
                      <div className="text-[11px] text-[#52524E]">
                        Hybrid &bull; React, TypeScript, SQL
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#1F6F5C]">85% match</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Intelligence Engine / Service Status Section */}
        <section id="architecture" className="scroll-mt-20 py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white border border-[#E5E5E0] rounded-lg p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[#1A1A1A]">
                Intelligence Engine &amp; Service Status
              </h2>
              <p className="text-xs text-[#52524E] mt-1">
                Deterministic ATS scoring, local skill matching, and live database-backed job tracking.
              </p>
            </div>
            <div className="w-full md:w-auto">
              <HealthIndicator compact={false} theme="light" />
            </div>
          </div>
        </section>

        {/* Feature Capabilities Grid */}
        <section id="features" className="scroll-mt-20 py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
              What you can do
            </h2>
            <p className="text-sm sm:text-base text-[#52524E] mt-2">
              Practical tools built around your actual resume and target job descriptions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((f) => {
              const Icon = f.icon
              return (
                <div
                  key={f.title}
                  className="bg-white border border-[#E5E5E0] rounded-lg p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="w-10 h-10 rounded-md bg-[#FAFAF8] border border-[#E5E5E0] flex items-center justify-center text-[#1F6F5C] mb-4">
                      <Icon className="w-5 h-5" />
                    </div>

                    <h3 className="text-lg font-semibold text-[#1A1A1A]">
                      {f.title}
                    </h3>

                    <p className="text-sm text-[#52524E] leading-relaxed mt-2">
                      {f.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#E5E5E0]">
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center text-xs font-semibold text-[#1F6F5C] hover:underline"
                    >
                      <span>Open in dashboard</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Workflow: How Nexora AI Works */}
        <section id="workflow" className="scroll-mt-20 py-14 bg-white border-y border-[#E5E5E0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
                How it works
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {workflowSteps.map((step) => (
                <div
                  key={step.step}
                  className="bg-[#FAFAF8] border border-[#E5E5E0] rounded-lg p-5 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-xs font-mono font-semibold text-[#1F6F5C]">
                      Step {step.step}
                    </span>
                    <h3 className="text-base font-semibold text-[#1A1A1A] mt-2">
                      {step.title}
                    </h3>
                    <p className="text-xs text-[#52524E] leading-relaxed mt-2">{step.desc}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#E5E5E0] flex items-center space-x-1.5 text-xs text-[#1F6F5C]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Ready in dashboard</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-lg bg-white border border-[#E5E5E0] p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1A1A1A]">
                Try it with your resume
              </h2>
              <p className="text-sm sm:text-base text-[#52524E]">
                Create a free account to analyze your resume, match with open roles, and track your
                applications.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
              <Link to="/register">
                <Button
                  variant="primary"
                  size="lg"
                  theme="light"
                  icon={<ArrowRight className="w-4 h-4" />}
                  iconPosition="right"
                  className="w-full sm:w-auto"
                >
                  Get started
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary" size="lg" theme="light" className="w-full sm:w-auto">
                  Sign in
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
