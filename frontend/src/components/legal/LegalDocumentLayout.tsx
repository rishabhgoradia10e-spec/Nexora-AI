import React, { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Calendar, FileText, Shield } from 'lucide-react'
import { Navbar } from '../layout/Navbar'
import { Footer } from '../layout/Footer'

export interface LegalSection {
  id: string
  title: string
  content: React.ReactNode
}

interface LegalDocumentLayoutProps {
  title: string
  subtitle: string
  lastUpdated: string
  version: string
  documentType: 'privacy' | 'terms'
  sections: LegalSection[]
}

export const LegalDocumentLayout: React.FC<LegalDocumentLayoutProps> = ({
  title,
  subtitle,
  lastUpdated,
  version,
  documentType,
  sections,
}) => {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [documentType])

  return (
    <div className="min-h-screen bg-[#0B1220] text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 pt-24 pb-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Top Breadcrumb & Cross-Link */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center space-x-2 text-xs font-medium text-slate-400 hover:text-cyan-400 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Nexora AI</span>
            </Link>

            <div className="flex items-center space-x-3 text-xs">
              <Link
                to="/privacy-policy"
                className={`px-3 py-1.5 rounded-lg border transition-colors ${
                  documentType === 'privacy'
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 font-semibold'
                    : 'bg-[#0F182A] border-[#1E2D4A] text-slate-400 hover:text-white'
                }`}
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms-and-conditions"
                className={`px-3 py-1.5 rounded-lg border transition-colors ${
                  documentType === 'terms'
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 font-semibold'
                    : 'bg-[#0F182A] border-[#1E2D4A] text-slate-400 hover:text-white'
                }`}
              >
                Terms &amp; Conditions
              </Link>
            </div>
          </div>

          {/* Document Header */}
          <div className="rounded-2xl bg-[#0F182A] border border-[#1E2D4A] p-6 sm:p-8 shadow-card-subtle space-y-4">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
              {documentType === 'privacy' ? (
                <Shield className="w-3.5 h-3.5" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              <span>Nexora AI Legal Documentation</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              {title}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">{subtitle}</p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-400 font-mono">
              <span className="inline-flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                <span>Last Updated: {lastUpdated}</span>
              </span>
              <span>Version: {version}</span>
            </div>
          </div>

          {/* Content + Quick Jump */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
            <aside className="lg:col-span-1 rounded-2xl bg-[#0F182A] border border-[#1E2D4A] p-4 lg:sticky lg:top-24">
              <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-3">
                Contents
              </h2>
              <nav className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
                {sections.map((section) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="block text-xs text-slate-400 hover:text-cyan-300 py-1 leading-snug transition-colors"
                  >
                    {section.title}
                  </a>
                ))}
              </nav>
            </aside>

            <div className="lg:col-span-3 space-y-5">
              {sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 rounded-2xl bg-[#0F182A] border border-[#1E2D4A] p-5 sm:p-6 space-y-3"
                >
                  <h2 className="text-base sm:text-lg font-bold text-white">{section.title}</h2>
                  <div className="text-xs sm:text-sm text-slate-300 leading-relaxed space-y-2.5">
                    {section.content}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
