import React from 'react'
import { Link } from 'react-router-dom'
import { NexoraLogo } from '../common/NexoraLogo'

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#0B1220] border-t border-[#1A2946] text-slate-400 text-xs">
      <div className="max-w-[1150px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand Info */}
          <div className="space-y-3">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-[#0F182A] border border-[#1E2D4A] flex items-center justify-center p-1">
                <NexoraLogo className="w-full h-full" />
              </div>
              <span className="text-base font-bold text-white">
                Nexora <span className="text-cyan-400">AI</span>
              </span>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Resume analysis, ATS scoring, job matching, application tracking, and AI-assisted
              cover letter and interview preparation.
            </p>
          </div>

          {/* Platform Links */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
              Platform
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/dashboard/resume-analyzer" className="hover:text-cyan-400 transition-colors">
                  Resume Analyzer
                </Link>
              </li>
              <li>
                <Link to="/dashboard/job-matching" className="hover:text-cyan-400 transition-colors">
                  AI Job Matching
                </Link>
              </li>
              <li>
                <Link to="/dashboard/jobs" className="hover:text-cyan-400 transition-colors">
                  Find Jobs
                </Link>
              </li>
              <li>
                <Link to="/dashboard/interviews" className="hover:text-cyan-400 transition-colors">
                  Interview Preparation
                </Link>
              </li>
              <li>
                <Link to="/dashboard/analytics" className="hover:text-cyan-400 transition-colors">
                  Career Analytics
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Account */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
              Account &amp; Legal
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/login" className="hover:text-cyan-400 transition-colors">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-cyan-400 transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-cyan-400 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="hover:text-cyan-400 transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#1A2946] flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>&copy; {new Date().getFullYear()} Nexora AI. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link to="/privacy-policy" className="hover:text-cyan-400 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="hover:text-cyan-400 transition-colors">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
