import React, { ReactNode } from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'

export interface StatCardProps {
  title: string
  value: string | number
  change?: string
  trend?: 'up' | 'down' | 'neutral'
  changeLabel?: string
  icon: ReactNode
  subtitle?: string
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  change,
  trend = 'up',
  changeLabel = 'vs last week',
  icon,
  subtitle,
}) => {
  return (
    <div className="bg-[#0F182A] border border-[#1A2946] hover:border-cyan-500/30 rounded-2xl p-5 shadow-card-subtle transition-all duration-200 flex flex-col justify-between relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-cyan-500/10 transition-colors" />

      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold text-slate-400 tracking-wide uppercase">
          {title}
        </span>
        <div className="w-9 h-9 rounded-xl bg-[#142038] border border-[#1E2D4A] flex items-center justify-center text-cyan-400 group-hover:text-cyan-300 transition-colors">
          {icon}
        </div>
      </div>

      <div className="mt-3">
        <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          {value}
        </div>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
      </div>

      {change && (
        <div className="mt-4 pt-3 border-t border-[#1A2946] flex items-center text-xs space-x-1.5">
          {trend === 'up' && (
            <span className="inline-flex items-center text-emerald-400 font-semibold space-x-0.5">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{change}</span>
            </span>
          )}
          {trend === 'down' && (
            <span className="inline-flex items-center text-rose-400 font-semibold space-x-0.5">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>{change}</span>
            </span>
          )}
          {trend === 'neutral' && (
            <span className="text-slate-400 font-semibold">{change}</span>
          )}
          <span className="text-slate-500">{changeLabel}</span>
        </div>
      )}
    </div>
  )
}
