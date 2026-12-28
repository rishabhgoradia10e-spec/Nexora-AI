import React from 'react'
import { Link } from 'react-router-dom'
import { Github, Twitter, Linkedin } from 'lucide-react'
import { NexoraLogo } from '../common/NexoraLogo'

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#070B14] border-t border-[#1A2946] text-slate-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="space-y-4 md:col-span-1">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-[#0F182A] border border-[#1E2D4A] flex items-center justify-center p-1">
                <NexoraLogo className="w-full h-full" />
              </div>
              <span className="text-base font-bold text-white">Nexora <span className="text-cyan-400">AI</span></span>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed">
              Enterprise-grade career management platform orchestrating intelligent resume optimization, predictive job matching, and AI mock interview simulations.
            </p>
            <div className="flex items-center space-x-3 text-slate-400">
              <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-cyan-400 transition-colors">
                <Github className="w-4 h-4" />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer" className="hover:text-cyan-400 transition-colors">
                <Twitter className="w-4 h-4" />
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="hover:text-cyan-400 transition-colors">
                <Linkedin className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Platform Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">Platform Modules</h4>
            <ul className="space-y-2">
              <li><Link to="/dashboard/resume-analyzer" className="hover:text-cyan-400 transition-colors">Resume Analyzer</Link></li>
              <li><Link to="/dashboard/job-matching" className="hover:text-cyan-400 transition-colors">AI Job Matching</Link></li>
              <li><Link to="/dashboard/jobs" className="hover:text-cyan-400 transition-colors">Find Opportunities</Link></li>
              <li><Link to="/dashboard/interviews" className="hover:text-cyan-400 transition-colors">Mock Interview Studio</Link></li>
              <li><Link to="/dashboard/analytics" className="hover:text-cyan-400 transition-colors">Career Analytics</Link></li>
            </ul>
          </div>

          {/* Architecture & Tech Stack */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">Technology Stack</h4>
            <ul className="space-y-2 font-mono text-[11px] text-slate-400">
              <li className="flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>React 18 + TypeScript + Vite</span>
              </li>
              <li className="flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Tailwind CSS Custom Design</span>
              </li>
              <li className="flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>Python + FastAPI v0.115</span>
              </li>
              <li className="flex items-center space-x-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span>PostgreSQL + SQLAlchemy 2.0</span>
              </li>
            </ul>
          </div>

          {/* Trust & Compliance */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">Production Architecture</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Designed with strict separation of concerns, Pydantic type safety, secure headers, and resilient connection pooling.
            </p>
            <div className="p-3 bg-[#0F182A] border border-[#1A2946] rounded-xl text-[11px] space-y-1">
              <div className="flex justify-between">
                <span>Phase Status:</span>
                <span className="text-cyan-400 font-semibold">Phase 2 Active</span>
              </div>
              <div className="flex justify-between">
                <span>Backend Port:</span>
                <span className="text-slate-300 font-mono">8000</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#1A2946] flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>&copy; {new Date().getFullYear()} Nexora AI. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <Link to="/privacy-policy" className="hover:text-cyan-400 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="hover:text-cyan-400 transition-colors">
              Terms &amp; Conditions
            </Link>
            <span className="hidden sm:inline text-slate-600">&bull;</span>
            <span className="hidden sm:inline">Built with precision for ambitious professionals</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
