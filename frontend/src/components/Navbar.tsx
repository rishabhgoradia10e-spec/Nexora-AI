import React from 'react'
import { ShieldCheck, Terminal } from 'lucide-react'
import { NexoraLogo } from './common/NexoraLogo'

export const Navbar: React.FC = () => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-[#0F182A] border border-[#1E2D4A] flex items-center justify-center p-1.5 shadow-lg">
            <NexoraLogo className="w-full h-full" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-white">Nexora <span className="text-indigo-400">AI</span></span>
            <span className="hidden sm:inline-block ml-3 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider bg-indigo-950 text-indigo-300 border border-indigo-800/60 rounded-full">
              Phase 1 Foundation
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <a
            href="http://127.0.0.1:8000/api/v1/docs"
            target="_blank"
            rel="noreferrer"
            className="flex items-center space-x-1.5 text-sm text-slate-300 hover:text-white px-3 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 bg-slate-900 transition-colors"
          >
            <Terminal className="w-4 h-4 text-indigo-400" />
            <span>FastAPI Docs</span>
          </a>
          <div className="flex items-center space-x-1.5 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-3 py-1.5 rounded-lg">
            <ShieldCheck className="w-4 h-4" />
            <span className="font-medium">Clean Architecture</span>
          </div>
        </div>
      </div>
    </header>
  )
}
