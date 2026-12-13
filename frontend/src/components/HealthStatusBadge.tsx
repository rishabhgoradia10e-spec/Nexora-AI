import React, { useEffect, useState } from 'react'
import { ApiService } from '../services/api'
import { HealthResponse } from '../types/health'
import { Activity, CheckCircle2, AlertTriangle, XCircle, RefreshCw, Database, Server } from 'lucide-react'

export const HealthStatusBadge: React.FC = () => {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [lastChecked, setLastChecked] = useState<Date>(new Date())

  const fetchHealth = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await ApiService.checkHealth()
      setHealth(data)
      setLastChecked(new Date())
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reach API endpoint')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchHealth()
  }, [])

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
      <div className="absolute top-0 right-0 transform translate-x-4 -translate-y-4 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-800/80 gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Activity className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-semibold text-white">System Foundation Health</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time diagnostic verification between React frontend and FastAPI backend
          </p>
        </div>

        <button
          onClick={fetchHealth}
          disabled={loading}
          className="inline-flex items-center space-x-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-3.5 py-2 rounded-lg transition-colors border border-slate-700 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Testing...' : 'Retest Health'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        {/* API Backend Card */}
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-950/80 border border-indigo-800/50 flex items-center justify-center text-indigo-400">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-semibold text-slate-200">FastAPI Backend</span>
                <span className="block text-xs text-slate-500">Render Cloud &bull; Python</span>
              </div>
            </div>

            {loading ? (
              <span className="inline-flex items-center text-xs text-slate-400">Checking...</span>
            ) : error ? (
              <span className="inline-flex items-center space-x-1 text-xs text-rose-400 font-medium bg-rose-950/60 border border-rose-800/50 px-2 py-0.5 rounded-full">
                <XCircle className="w-3.5 h-3.5" />
                <span>Offline</span>
              </span>
            ) : (
              <span className="inline-flex items-center space-x-1 text-xs text-emerald-400 font-medium bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Healthy</span>
              </span>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/50 text-xs text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>App Name:</span>
              <span className="text-slate-200 font-mono">{health?.app_name ?? 'Nexora AI'}</span>
            </div>
            <div className="flex justify-between">
              <span>Version:</span>
              <span className="text-slate-200 font-mono">v{health?.version ?? '0.1.0'}</span>
            </div>
            <div className="flex justify-between">
              <span>Environment:</span>
              <span className="text-slate-200 capitalize">{health?.environment ?? 'development'}</span>
            </div>
          </div>
        </div>

        {/* PostgreSQL Database Card */}
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-950/80 border border-indigo-800/50 flex items-center justify-center text-indigo-400">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-semibold text-slate-200">PostgreSQL + SQLAlchemy</span>
                <span className="block text-xs text-slate-500">Port 5432 &bull; Connection Pool</span>
              </div>
            </div>

            {loading ? (
              <span className="inline-flex items-center text-xs text-slate-400">Checking...</span>
            ) : health?.database?.status === 'connected' ? (
              <span className="inline-flex items-center space-x-1 text-xs text-emerald-400 font-medium bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Connected ({health.database.latency_ms}ms)</span>
              </span>
            ) : (
              <span className="inline-flex items-center space-x-1 text-xs text-amber-400 font-medium bg-amber-950/60 border border-amber-800/50 px-2 py-0.5 rounded-full" title={health?.database?.message ?? 'Awaiting PostgreSQL service'}>
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Ready / Standby</span>
              </span>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/50 text-xs text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>Driver:</span>
              <span className="text-slate-200 font-mono">psycopg v3 (SQLAlchemy 2.0)</span>
            </div>
            <div className="flex justify-between">
              <span>Status Detail:</span>
              <span className="text-slate-300 truncate max-w-[200px]" title={health?.database?.message || 'Configured via DATABASE_URL'}>
                {health?.database?.message || (error ? 'Backend unreachable' : 'Ready (Standby)')}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Audit Mixin:</span>
              <span className="text-emerald-400 font-mono">Timestamp + UUID</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-800/60 gap-2">
        <span>Endpoint: <code className="bg-slate-800 px-1.5 py-0.5 rounded text-indigo-300">GET /api/v1/health</code></span>
        <span>Last checked: {lastChecked.toLocaleTimeString()}</span>
      </div>
    </div>
  )
}
