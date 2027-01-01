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
    <div className="min-h-screen bg-[#FAFAF8] text-[#1A1A1A] flex flex-col">
      <Navbar />

      <main className="flex-1 pt-10 pb-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Top Breadcrumb & Cross-Link */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center space-x-2 text-xs font-medium text-[#52524E] hover:text-[#1F6F5C] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Nexora AI</span>
            </Link>

            <div className="flex items-center space-x-3 text-xs">
              <Link
                to="/privacy-policy"
                className={`px-3 py-1.5 rounded-md border transition-colors ${
                  documentType === 'privacy'
                    ? 'bg-[#1F6F5C] border-[#1F6F5C] text-white font-semibold'
                    : 'bg-white border-[#E5E5E0] text-[#1A1A1A] hover:border-[#1F6F5C]'
                }`}
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms-and-conditions"
                className={`px-3 py-1.5 rounded-md border transition-colors ${
                  documentType === 'terms'
                    ? 'bg-[#1F6F5C] border-[#1F6F5C] text-white font-semibold'
                    : 'bg-white border-[#E5E5E0] text-[#1A1A1A] hover:border-[#1F6F5C]'
                }`}
              >
                Terms &amp; Conditions
              </Link>
            </div>
          </div>

          {/* Document Header */}
          <div className="rounded-lg bg-white border border-[#E5E5E0] p-6 sm:p-8 space-y-3">
            <div className="inline-flex items-center space-x-2 text-[#1F6F5C] text-xs font-semibold">
              {documentType === 'privacy' ? (
                <Shield className="w-4 h-4" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              <span>Nexora AI Legal Documentation</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-[#1A1A1A] tracking-tight">
              {title}
            </h1>
            <p className="text-sm text-[#52524E] leading-relaxed max-w-3xl">{subtitle}</p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#6B6B65] font-mono">
              <span className="inline-flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#1F6F5C]" />
                <span>Last Updated: {lastUpdated}</span>
              </span>
              <span>Version: {version}</span>
            </div>
          </div>

          {/* Content + Quick Jump */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
            <aside className="lg:col-span-1 rounded-lg bg-white border border-[#E5E5E0] p-4 lg:sticky lg:top-20">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1F6F5C] mb-3">
                Contents
              </h2>
              <nav className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
                {sections.map((section) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="block text-xs text-[#52524E] hover:text-[#1F6F5C] py-1 leading-snug transition-colors"
                  >
                    {section.title}
                  </a>
                ))}
              </nav>
            </aside>

            <div className="lg:col-span-3 space-y-4">
              {sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-20 rounded-lg bg-white border border-[#E5E5E0] p-5 sm:p-6 space-y-3"
                >
                  <h2 className="text-base sm:text-lg font-bold text-[#1A1A1A]">{section.title}</h2>
                  <div className="text-xs sm:text-sm text-[#3A3A36] leading-relaxed space-y-2.5 [&_strong]:text-[#1A1A1A] [&_code]:text-[#1F6F5C] [&_a]:text-[#1F6F5C] [&_ul]:text-[#3A3A36]">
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
