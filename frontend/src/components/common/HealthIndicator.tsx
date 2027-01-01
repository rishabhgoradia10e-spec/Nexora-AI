import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ApiService } from '../../services/api'
import { HealthResponse } from '../../types/health'
import { Activity, CheckCircle2, AlertTriangle, XCircle, RefreshCw, Database } from 'lucide-react'

export interface HealthIndicatorProps {
  compact?: boolean
  theme?: 'dark' | 'light'
}

export const HealthIndicator: React.FC<HealthIndicatorProps> = ({
  compact = true,
  theme = 'dark',
}) => {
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
  const isLight = theme === 'light'

  if (compact) {
    return (
      <div className="relative">
        <button
          onClick={() => setExpanded(!expanded)}
          className={`inline-flex items-center space-x-2 px-2.5 py-1.5 rounded-lg border text-xs transition-colors ${
            isLight
              ? 'bg-white border-[#E5E5E0] hover:border-[#1F6F5C]/50 text-[#1A1A1A]'
              : 'bg-[#0F182A] border-[#1E2D4A] hover:border-cyan-500/40 text-slate-300'
          }`}
          title="Click to view API & Database Health Diagnostics"
        >
          {wakingUp ? (
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
          ) : loading ? (
            <span className="w-2 h-2 rounded-full bg-neutral-400 animate-ping" />
          ) : error ? (
            <span className="w-2 h-2 rounded-full bg-rose-500" />
          ) : isHealthy ? (
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-amber-500" />
          )}

          <span
            className={`hidden sm:inline font-mono text-[11px] ${
              isLight ? 'text-[#1A1A1A]' : 'text-slate-300'
            }`}
          >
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
          <div
            className={`absolute right-0 mt-2 w-72 p-4 rounded-lg border shadow-lg z-50 text-xs space-y-3 ${
              isLight
                ? 'bg-white border-[#E5E5E0] text-[#1A1A1A]'
                : 'bg-[#0F182A] border-[#1E2D4A] text-slate-200'
            }`}
          >
            <div
              className={`flex items-center justify-between pb-2 border-b ${
                isLight ? 'border-[#E5E5E0]' : 'border-[#1A2946]'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Activity className={`w-4 h-4 ${isLight ? 'text-[#1F6F5C]' : 'text-cyan-400'}`} />
                <span className={`font-semibold ${isLight ? 'text-[#1A1A1A]' : 'text-white'}`}>
                  System Status
                </span>
              </div>
              <button
                onClick={fetchStatus}
                disabled={loading}
                className={`p-1 rounded ${
                  isLight ? 'text-neutral-500 hover:text-[#1A1A1A]' : 'text-slate-400 hover:text-white'
                }`}
              >
                <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className={isLight ? 'text-neutral-600' : 'text-slate-400'}>Backend API:</span>
                <span
                  className={
                    wakingUp
                      ? 'text-amber-600'
                      : error
                      ? 'text-rose-600'
                      : isLight
                      ? 'text-[#1F6F5C] font-medium'
                      : 'text-emerald-400'
                  }
                >
                  {wakingUp
                    ? `Waking up (${retryCount}/5)`
                    : error
                    ? 'Unreachable'
                    : 'Online'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className={isLight ? 'text-neutral-600' : 'text-slate-400'}>Database:</span>
                <span
                  className={
                    health?.database?.status === 'connected'
                      ? isLight
                        ? 'text-[#1F6F5C] font-medium'
                        : 'text-emerald-400'
                      : 'text-amber-600'
                  }
                >
                  {health?.database?.status === 'connected'
                    ? `Connected (${health.database.latency_ms}ms)`
                    : wakingUp
                    ? 'Waking up...'
                    : 'Standby / Offline'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className={`rounded-lg border p-4 flex items-center justify-between ${
        isLight
          ? 'bg-white border-[#E5E5E0] text-[#1A1A1A]'
          : 'bg-[#0F182A] border-[#1E2D4A] text-white'
      }`}
    >
      <div className="flex items-center space-x-3">
        <div
          className={`w-10 h-10 rounded-lg border flex items-center justify-center ${
            isLight
              ? 'bg-[#FAFAF8] border-[#E5E5E0] text-[#1F6F5C]'
              : 'bg-[#142038] border-[#1E2D4A] text-cyan-400'
          }`}
        >
          <Database className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <span className={`text-sm font-semibold ${isLight ? 'text-[#1A1A1A]' : 'text-white'}`}>
              Nexora Backend API
            </span>
            {wakingUp ? (
              <span className="inline-flex items-center text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> Waking up
              </span>
            ) : error ? (
              <span className="inline-flex items-center text-[11px] text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
                <XCircle className="w-3 h-3 mr-1" /> Offline
              </span>
            ) : isHealthy ? (
              <span className="inline-flex items-center text-[11px] text-[#1F6F5C] bg-[#1F6F5C]/10 border border-[#1F6F5C]/25 px-2 py-0.5 rounded-md font-medium">
                <CheckCircle2 className="w-3 h-3 mr-1" /> Online
              </span>
            ) : (
              <span className="inline-flex items-center text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                <AlertTriangle className="w-3 h-3 mr-1" /> DB Standby
              </span>
            )}
          </div>
          <span className={`text-xs font-mono ${isLight ? 'text-neutral-600' : 'text-slate-400'}`}>
            {wakingUp
              ? `Starting backend (retry ${retryCount} of 5)...`
              : health?.database?.message ||
                (error ? 'Unable to connect to Nexora backend' : 'Operational')}
          </span>
        </div>
      </div>

      <button
        onClick={fetchStatus}
        disabled={loading}
        className={`p-2 rounded-lg border transition-colors ${
          isLight
            ? 'bg-[#FAFAF8] hover:bg-[#EFEFEA] border-[#E5E5E0] text-[#1A1A1A]'
            : 'bg-[#142038] hover:bg-[#1A2946] border-[#1E2D4A] text-slate-300 hover:text-white'
        }`}
      >
        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
      </button>
    </div>
  )
}
