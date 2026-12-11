import React from 'react'
import { FolderTree, Layers, Cpu, Database, Network, FileCheck } from 'lucide-react'

export const ArchitectureOverview: React.FC = () => {
  const directories = [
    {
      name: 'backend/app/api',
      icon: Network,
      purpose: 'FastAPI route controllers versioned under /v1 with dependency injection and clean routing.',
    },
    {
      name: 'backend/app/models',
      icon: Database,
      purpose: 'SQLAlchemy 2.0 declarative database entities, UUID keys, and automatic timestamp audit mixins.',
    },
    {
      name: 'backend/app/schemas',
      icon: FileCheck,
      purpose: 'Pydantic v2 validation models, request payloads, and standardized API response envelopes.',
    },
    {
      name: 'backend/app/services',
      icon: Layers,
      purpose: 'Isolated domain business logic decoupling API route controllers from low-level database operations.',
    },
    {
      name: 'backend/app/database',
      icon: Database,
      purpose: 'PostgreSQL connection engine, thread-safe session maker, connection pooling, and resilient health checks.',
    },
    {
      name: 'backend/app/ai',
      icon: Cpu,
      purpose: 'Foundation contracts for LLM providers, embedding generators, and versioned prompt catalogs.',
    },
    {
      name: 'backend/app/integrations',
      icon: Network,
      purpose: 'Third-party adapter abstractions for job boards, professional platforms, and external webhooks.',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <FolderTree className="w-5 h-5 text-indigo-400" />
        <h2 className="text-xl font-bold text-white">Scalable System Architecture</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {directories.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.name}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700/80 rounded-xl p-5 transition-all shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center space-x-2.5 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-950/60 border border-indigo-800/40 flex items-center justify-center text-indigo-400">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-mono text-sm font-semibold text-slate-200">
                    {item.name}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed mt-2">
                  {item.purpose}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                <span>Phase 1 Initialized</span>
                <span className="text-emerald-400 font-semibold">Active</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
