import React from 'react'
import { Link } from 'react-router-dom'
import { NexoraLogo } from '../common/NexoraLogo'

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-[#E5E5E0] text-[#52524E] text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand Info */}
          <div className="space-y-3">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-[#FAFAF8] border border-[#E5E5E0] flex items-center justify-center p-1">
                <NexoraLogo className="w-full h-full" />
              </div>
              <span className="text-base font-bold text-[#1A1A1A]">
                Nexora <span className="text-[#1F6F5C]">AI</span>
              </span>
            </Link>
            <p className="text-xs text-[#52524E] leading-relaxed max-w-sm">
              Resume analysis, ATS scoring, job matching, application tracking, and AI-assisted
              cover letter and interview preparation.
            </p>
          </div>

          {/* Platform Links */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-[#1A1A1A] uppercase tracking-wider">
              Platform
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/dashboard/resume-analyzer" className="hover:text-[#1F6F5C] transition-colors">
                  Resume Analyzer
                </Link>
              </li>
              <li>
                <Link to="/dashboard/job-matching" className="hover:text-[#1F6F5C] transition-colors">
                  AI Job Matching
                </Link>
              </li>
              <li>
                <Link to="/dashboard/jobs" className="hover:text-[#1F6F5C] transition-colors">
                  Find Jobs
                </Link>
              </li>
              <li>
                <Link to="/dashboard/interviews" className="hover:text-[#1F6F5C] transition-colors">
                  Interview Preparation
                </Link>
              </li>
              <li>
                <Link to="/dashboard/analytics" className="hover:text-[#1F6F5C] transition-colors">
                  Career Analytics
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Account */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-[#1A1A1A] uppercase tracking-wider">
              Account &amp; Legal
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/login" className="hover:text-[#1F6F5C] transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#1F6F5C] transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-[#1F6F5C] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="hover:text-[#1F6F5C] transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E5E5E0] flex flex-col sm:flex-row items-center justify-between text-xs text-[#6B6B65] gap-4">
          <p>&copy; {new Date().getFullYear()} Nexora AI. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link to="/privacy-policy" className="hover:text-[#1F6F5C] transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="hover:text-[#1F6F5C] transition-colors">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
