import React from 'react'

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-900 bg-slate-950/80 py-8 mt-16 text-center text-xs text-slate-500">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p>
          &copy; {new Date().getFullYear()} Nexora AI. Built with React, TypeScript, Vite, Tailwind CSS, FastAPI &amp; PostgreSQL.
        </p>
        <div className="flex items-center space-x-4">
          <span className="text-slate-400 font-mono">Phase 1: Project Foundation</span>
          <span>&bull;</span>
          <span className="text-emerald-400">Production Ready Baseline</span>
        </div>
      </div>
    </footer>
  )
}
