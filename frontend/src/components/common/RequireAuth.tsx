import React, { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { NexoraLogo } from './NexoraLogo'
import { Button } from './Button'
import { useAuth } from '../../context/AuthContext'

export const RequireAuth: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated, isLoading, requiresLegalReacceptance, acceptLegalUpdates, logout } =
    useAuth()
  const location = useLocation()
  const [checked, setChecked] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B1220] flex flex-col items-center justify-center text-slate-300 space-y-4">
        <div className="w-11 h-11 rounded-xl bg-[#0F182A] border border-[#1E2D4A] flex items-center justify-center p-2 shadow-glow-cyan-sm animate-pulse">
          <NexoraLogo className="w-full h-full" />
        </div>
        <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
          Verifying session...
        </p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requiresLegalReacceptance) {
    const handleAccept = async (e: React.FormEvent) => {
      e.preventDefault()
      if (!checked) {
        setError('Please accept the updated Terms & Conditions and acknowledge the Privacy Policy.')
        return
      }
      setSubmitting(true)
      setError(null)
      try {
        await acceptLegalUpdates()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to record acceptance.')
      } finally {
        setSubmitting(false)
      }
    }

    return (
      <div className="min-h-screen bg-[#0B1220] flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-[#0F182A] border border-[#1E2D4A] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Updated Legal Terms</h2>
              <p className="text-xs text-slate-400">Version 2026-12-28</p>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Nexora AI has updated its Terms &amp; Conditions and Privacy Policy. Please review and
            accept them to continue using your dashboard.
          </p>

          <form onSubmit={handleAccept} className="space-y-4">
            <label className="flex items-start space-x-2.5 text-xs text-slate-300 leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
                className="mt-0.5 rounded bg-[#070B14] border-[#1E2D4A] text-cyan-500 focus:ring-cyan-500/20"
              />
              <span>
                I accept the updated{' '}
                <Link
                  to="/terms-and-conditions"
                  className="text-cyan-400 hover:text-cyan-300 underline"
                >
                  Terms &amp; Conditions
                </Link>{' '}
                and acknowledge the{' '}
                <Link to="/privacy-policy" className="text-cyan-400 hover:text-cyan-300 underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <Button type="button" variant="secondary" size="sm" onClick={() => logout()}>
                Sign Out
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submitting}>
                Accept &amp; Continue
              </Button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  return children
}
