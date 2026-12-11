import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { NexoraLogo } from './NexoraLogo'
import { useAuth } from '../../context/AuthContext'

export const RequireAuth: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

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

  return children
}
