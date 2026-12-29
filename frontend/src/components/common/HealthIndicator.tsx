import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ApiService } from '../../services/api'
import { HealthResponse } from '../../types/health'
import { Activity, CheckCircle2, AlertTriangle, XCircle, RefreshCw, Database } from 'lucide-react'

export interface HealthIndicatorProps {
  compact?: boolean
}

export const HealthIndicator: React.FC<HealthIndicatorProps> = ({ compact = true }) => {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [wakingUp, setWakingUp] = useState<boolean>(false)
  const [retryCount, setRetryCount] = useState<number>(0)
  const [error, setError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<boolean>(false)
  const activeControllerRef = useRef<AbortController | null>(null)

  const fetchStatus = useCallback(async () => {
    activeControllerRef.current?.abort()
    const controller = new AbortController()
    activeControllerRef.current = controller

    setLoading(true)
    setWakingUp(false)
    setRetryCount(0)
    setError(null)
    try {
      const data = await ApiService.checkHealth({
        signal: controller.signal,
        onRetry: (attempt) => {
          if (!controller.signal.aborted) {
            setWakingUp(true)
            setRetryCount(attempt)
          }
        },
      })
      if (!controller.signal.aborted) {
        setHealth(data)
        setWakingUp(false)
        setRetryCount(0)
      }
    } catch (err: unknown) {
      if (controller.signal.aborted) {
        return
      }
      setWakingUp(false)
      setError(err instanceof Error ? err.message : 'API offline')
      setHealth(null)
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    fetchStatus()
    // Poll health status gently every 45 seconds
    const interval = setInterval(fetchStatus, 45000)
    return () => {
      clearInterval(interval)
      activeControllerRef.current?.abort()
    }
  }, [fetchStatus])

  const isHealthy = !loading && !wakingUp && !error && health?.status === 'healthy'

  if (compact) {
    return (
      <div className="relative">
        <button
          onClick={() => setExpanded(!expanded)}
          className="inline-flex items-center space-x-2 px-2.5 py-1.5 rounded-xl bg-[#0F182A] border border-[#1E2D4A] hover:border-cyan-500/40 text-xs transition-colors"
          title="Click to view API & Database Health Diagnostics"
        >
          {wakingUp ? (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
          ) : loading ? (
            <span className="w-2 h-2 rounded-full bg-slate-400 animate-ping" />
          ) : error ? (
            <span className="w-2 h-2 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
          ) : isHealthy ? (
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50 animate-pulse" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
          )}

          <span className="hidden sm:inline font-mono text-[11px] text-slate-300">
            {wakingUp
              ? `Waking up (${retryCount}/5)...`
              : loading
              ? 'Checking API...'
              : error
              ? 'API Offline'
              : isHealthy
              ? 'Online'
              : 'API (DB Standby)'}
          </span>
        </button>

        {expanded && (
          <div className="absolute right-0 mt-2 w-72 p-4 bg-[#0F182A] border border-[#1E2D4A] rounded-2xl shadow-2xl z-50 text-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#1A2946]">
              <div className="flex items-center space-x-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span className="font-semibold text-white">System Diagnostics</span>
              </div>
              <button
                onClick={fetchStatus}
                disabled={loading}
                className="p-1 rounded text-slate-400 hover:text-white"
              >
                <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">FastAPI Backend:</span>
                <span
                  className={
                    wakingUp
                      ? 'text-amber-400'
                      : error
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                  }
                >
                  {wakingUp
                    ? `Waking up (${retryCount}/5)`
                    : error
                    ? 'Unreachable'
                    : 'Online (Render Cloud)'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-400">PostgreSQL Status:</span>
                <span
                  className={
                    health?.database?.status === 'connected'
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }
                >
                  {health?.database?.status === 'connected'
                    ? `Connected (${health.database.latency_ms}ms)`
                    : wakingUp
                    ? 'Waking up...'
                    : 'Standby / Offline'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-400">API Version:</span>
                <span className="font-mono text-slate-200">
                  v{health?.version || '0.1.0'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-400">Endpoint:</span>
                <code className="text-[10px] text-cyan-300 bg-[#070B14] px-1 py-0.5 rounded">
                  /api/v1/health
                </code>
              </div>
            </div>

            <div className="pt-2 border-t border-[#1A2946] flex items-center justify-between text-[11px] text-slate-500">
              <span>SQLAlchemy 2.0 Pool</span>
              <span className="text-cyan-400">Active</span>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="bg-[#0F182A] border border-[#1E2D4A] rounded-2xl p-4 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-[#142038] border border-[#1E2D4A] flex items-center justify-center text-cyan-400">
          <Database className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-sm font-semibold text-white">Nexora Backend API</span>
            {wakingUp ? (
              <span className="inline-flex items-center text-[10px] text-amber-400 bg-amber-950/60 border border-amber-800/40 px-2 py-0.5 rounded-full">
                <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> Waking up
              </span>
            ) : error ? (
              <span className="inline-flex items-center text-[10px] text-rose-400 bg-rose-950/60 border border-rose-800/40 px-2 py-0.5 rounded-full">
                <XCircle className="w-3 h-3 mr-1" /> Offline
              </span>
            ) : isHealthy ? (
              <span className="inline-flex items-center text-[10px] text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3 mr-1" /> Online
              </span>
            ) : (
              <span className="inline-flex items-center text-[10px] text-amber-400 bg-amber-950/60 border border-amber-800/40 px-2 py-0.5 rounded-full">
                <AlertTriangle className="w-3 h-3 mr-1" /> DB Standby
              </span>
            )}
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {wakingUp
              ? `Starting Render backend (retry ${retryCount} of 5)...`
              : health?.database?.message ||
                (error ? 'Unable to connect to Nexora backend' : 'Operational')}
          </span>
        </div>
      </div>

      <button
        onClick={fetchStatus}
        disabled={loading}
        className="p-2 rounded-xl bg-[#142038] hover:bg-[#1A2946] border border-[#1E2D4A] text-slate-300 hover:text-white transition-colors"
      >
        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
      </button>
    </div>
  )
}
