import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export const RequireAuth: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B1220] flex flex-col items-center justify-center text-slate-300 space-y-4">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-cyan-500 to-sky-400 flex items-center justify-center shadow-glow-cyan-sm animate-pulse">
          <Compass className="w-7 h-7 text-slate-950 font-bold" />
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
