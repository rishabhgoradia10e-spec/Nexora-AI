import React from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  ArrowRight,
  FileText,
  Search,
  Video,
  BarChart3,
  CheckCircle2,
  Zap,
} from 'lucide-react'
import { Navbar } from '../components/layout/Navbar'
import { Footer } from '../components/layout/Footer'
import { Button } from '../components/common/Button'
import { Badge } from '../components/common/Badge'
import { HealthIndicator } from '../components/common/HealthIndicator'

export const LandingPage: React.FC = () => {
  const features = [
    {
      icon: FileText,
      title: 'AI Resume Optimization',
      description:
        'Intelligent ATS score analysis, real-time keyword gap detection, and impactful quantifiable bullet-point enhancement.',
      badge: '94% ATS Rate',
    },
    {
      icon: Search,
      title: 'Predictive Job Matching',
      description:
        'Proprietary semantic matching vector engine pairing your unique skill graph with top engineering and product roles.',
      badge: 'Semantic Vector AI',
    },
    {
      icon: Video,
      title: 'AI Mock Interview Studio',
      description:
        'Interactive behavioral and system design question simulator with instant feedback, scoring, and response structure tips.',
      badge: 'Real-time Simulator',
    },
    {
      icon: BarChart3,
      title: 'Career Market Analytics',
      description:
        'Live salary benchmarks, skill demand velocity indexing, and conversion funnel analytics across your application pipeline.',
      badge: 'Market Telemetry',
    },
  ]

  const workflowSteps = [
    {
      step: '01',
      title: 'Profile & Resume Ingestion',
      desc: 'Upload your existing resume. The system extracts hard skills, projects, and career trajectory.',
    },
    {
      step: '02',
      title: 'AI Compatibility Engine',
      desc: 'Cross-reference against thousands of active high-signal roles with granular skill compatibility scores.',
    },
    {
      step: '03',
      title: 'Interview Preparation',
      desc: 'Simulate company-specific questions with AI feedback before stepping into recruiter or technical rounds.',
    },
    {
      step: '04',
      title: 'Pipeline Management',
      desc: 'Track every application, schedule follow-ups, and negotiate offers with data-driven salary intelligence.',
    },
  ]

  return (
    <div className="min-h-screen bg-[#0B1220] text-slate-100 flex flex-col selection:bg-cyan-500 selection:text-slate-950">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative pt-12 pb-20 sm:pt-20 sm:pb-28 overflow-hidden">
          {/* Subtle Ambient Radial Glows */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[450px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute top-1/3 right-10 w-[350px] h-[350px] bg-sky-500/10 rounded-full blur-[100px] pointer-events-none" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
            {/* Top Pill */}
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#0F182A] border border-cyan-500/30 text-cyan-300 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Nexora AI 2.0 &bull; Enterprise Career Orchestration</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white max-w-5xl mx-auto leading-[1.1]">
              Navigate Your Career With{' '}
              <span className="cyan-gradient-text">Unfair Intelligence</span>
            </h1>

            {/* Subtitle */}
            <p className="mt-6 text-base sm:text-lg lg:text-xl text-slate-300 max-w-3xl mx-auto leading-relaxed">
              The modern AI career operating system. Optimize your resume for ATS systems, uncover predictive job matches, simulate high-stakes interviews, and accelerate your path to tier-one offers.
            </p>

            {/* CTA Buttons */}
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/dashboard">
                <Button
                  variant="primary"
                  size="lg"
                  icon={<ArrowRight className="w-5 h-5" />}
                  iconPosition="right"
                  className="w-full sm:w-auto"
                >
                  Explore Interactive Platform
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  variant="secondary"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  Candidate Sign In
                </Button>
              </Link>
            </div>

            {/* Metric Highlights */}
            <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-8 border-t border-[#1A2946]/80 text-left">
              <div className="p-4 rounded-xl bg-[#0F182A]/60 border border-[#1E2D4A]">
                <div className="text-2xl sm:text-3xl font-extrabold text-cyan-400">94.2%</div>
                <div className="text-xs text-slate-400 mt-1">ATS Screen Pass Rate</div>
              </div>
              <div className="p-4 rounded-xl bg-[#0F182A]/60 border border-[#1E2D4A]">
                <div className="text-2xl sm:text-3xl font-extrabold text-sky-400">3.4x</div>
                <div className="text-xs text-slate-400 mt-1">Faster Interview Callbacks</div>
              </div>
              <div className="p-4 rounded-xl bg-[#0F182A]/60 border border-[#1E2D4A]">
                <div className="text-2xl sm:text-3xl font-extrabold text-white">150k+</div>
                <div className="text-xs text-slate-400 mt-1">Verified Tech Salary Data</div>
              </div>
              <div className="p-4 rounded-xl bg-[#0F182A]/60 border border-[#1E2D4A]">
                <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400">+$24k</div>
                <div className="text-xs text-slate-400 mt-1">Avg Compensation Uplift</div>
              </div>
            </div>
          </div>
        </section>

        {/* Live Backend Connection Diagnostic Banner */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
          <div className="bg-[#0F182A] border border-[#1E2D4A] rounded-2xl p-6 shadow-card-subtle flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-cyan-950/70 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0 shadow-glow-cyan-sm">
                <Zap className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-base font-bold text-white">Live Backend Connection</h3>
                  <Badge variant="cyan" size="sm" dot>Phase 1 & 2 Integrated</Badge>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Connected to Python + FastAPI backend at <code className="text-cyan-300 font-mono">https://nexora-ai-hhdg.onrender.com/api/v1/health</code>
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
              <HealthIndicator compact={false} />
            </div>
          </div>
        </section>

        {/* Feature Capabilities Grid */}
        <section id="features" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-semibold text-cyan-400 uppercase tracking-widest font-mono">
              Intelligence Modules
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
              Engineered for Serious Career Growth
            </h2>
            <p className="text-sm sm:text-base text-slate-400 mt-3">
              Every tool is purpose-built to eliminate recruiter friction and maximize your market leverage.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((f) => {
              const Icon = f.icon
              return (
                <div
                  key={f.title}
                  className="bg-[#0F182A] border border-[#1A2946] hover:border-cyan-500/40 rounded-2xl p-6 sm:p-8 shadow-card-subtle transition-all duration-300 hover:shadow-glow-cyan-sm group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-[#142038] border border-[#1E2D4A] flex items-center justify-center text-cyan-400 group-hover:text-cyan-300 transition-colors">
                        <Icon className="w-6 h-6" />
                      </div>
                      <Badge variant="cyan" size="sm">{f.badge}</Badge>
                    </div>

                    <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                      {f.title}
                    </h3>

                    <p className="text-sm text-slate-400 leading-relaxed mt-2.5">
                      {f.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#1A2946] flex items-center text-xs font-semibold text-cyan-400 group-hover:text-cyan-300">
                    <span>Explore module in dashboard</span>
                    <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Workflow: How Nexora AI Works */}
        <section id="workflow" className="py-16 bg-[#070B14] border-y border-[#1A2946]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <span className="text-xs font-semibold text-cyan-400 uppercase tracking-widest font-mono">
                Methodology
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
                Four Steps from Application to Offer
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {workflowSteps.map((step) => (
                <div
                  key={step.step}
                  className="bg-[#0F182A] border border-[#1A2946] rounded-2xl p-6 flex flex-col justify-between relative"
                >
                  <div>
                    <span className="text-3xl font-extrabold text-cyan-400/40 font-mono">
                      {step.step}
                    </span>
                    <h3 className="text-base font-bold text-white mt-3">{step.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed mt-2">{step.desc}</p>
                  </div>
                  <div className="mt-6 pt-3 border-t border-[#1A2946] flex items-center space-x-1.5 text-xs text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Automated AI Step</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive CTA Banner */}
        <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl bg-gradient-to-tr from-[#0F182A] via-[#142038] to-[#0F182A] border border-cyan-500/30 p-8 sm:p-14 overflow-hidden shadow-glow-cyan text-center">
            <div className="max-w-3xl mx-auto space-y-6 relative z-10">
              <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
                Ready to Upgrade Your Career Trajectory?
              </h2>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                Join forward-thinking engineers and tech professionals using Nexora AI to secure high-compensation roles with confidence.
              </p>
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link to="/dashboard">
                  <Button variant="primary" size="lg" icon={<ArrowRight className="w-5 h-5" />} iconPosition="right">
                    Launch Platform Dashboard
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="secondary" size="lg">
                    Create Free Candidate Profile
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
