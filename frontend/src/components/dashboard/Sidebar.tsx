import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  FileText,
  Search,
  Sparkles,
  Briefcase,
  Video,
  BarChart3,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { NexoraLogo } from '../common/NexoraLogo'
import { useAuth } from '../../context/AuthContext'

export interface SidebarProps {
  collapsed: boolean
  setCollapsed: (val: boolean) => void
  mobileOpen: boolean
  setMobileOpen: (val: boolean) => void
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const workspaceItems = [
    { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, exact: true },
    { label: 'Find Jobs', to: '/dashboard/jobs', icon: Search },
    { label: 'Applications', to: '/dashboard/applications', icon: Briefcase },
    { label: 'Interviews', to: '/dashboard/interviews', icon: Video },
  ]

  const toolItems = [
    { label: 'Resume Analyzer', to: '/dashboard/resume-analyzer', icon: FileText },
    { label: 'AI Job Matching', to: '/dashboard/job-matching', icon: Sparkles },
    { label: 'Cover Letters', to: '/dashboard/cover-letters', icon: FileText },
    { label: 'Career Analytics', to: '/dashboard/analytics', icon: BarChart3 },
    { label: 'Settings', to: '/dashboard/settings', icon: Settings },
  ]

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const renderNavItem = (item: {
    label: string
    to: string
    icon: React.ComponentType<{ className?: string }>
    exact?: boolean
  }) => {
    const Icon = item.icon
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.exact}
        onClick={() => setMobileOpen(false)}
        className={({ isActive }) =>
          `flex items-center ${
            collapsed ? 'justify-center px-2' : 'px-3'
          } py-2.5 rounded-xl text-sm font-medium transition-colors group ${
            isActive
              ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30'
              : 'text-slate-400 hover:text-slate-100 hover:bg-[#142038] border border-transparent'
          }`
        }
        title={collapsed ? item.label : undefined}
      >
        <div className="flex items-center space-x-3 min-w-0">
          <Icon className="w-4 h-4 shrink-0 group-hover:text-cyan-400 transition-colors" />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </div>
      </NavLink>
    )
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-[#070B14]/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-[#0F182A] border-r border-[#1E2D4A] transition-all duration-300 ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#1E2D4A]">
          <NavLink
            to="/dashboard"
            onClick={() => setMobileOpen(false)}
            className="flex items-center space-x-3 overflow-hidden group"
          >
            <div className="w-9 h-9 rounded-xl bg-[#070B14] border border-[#1E2D4A] flex items-center justify-center p-1.5 shrink-0">
              <NexoraLogo className="w-full h-full" />
            </div>
            {!collapsed && (
              <span className="text-base font-bold text-white tracking-tight truncate">
                Nexora <span className="text-cyan-400">AI</span>
              </span>
            )}
          </NavLink>

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#142038] transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 py-4 px-3 space-y-5 overflow-y-auto">
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Workspace
              </p>
            )}
            {workspaceItems.map(renderNavItem)}
          </div>

          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Tools &amp; Account
              </p>
            )}
            {toolItems.map(renderNavItem)}
          </div>
        </div>

        {/* User Footer */}
        <div className="p-3 border-t border-[#1E2D4A]">
          <div
            className={`flex items-center ${
              collapsed ? 'justify-center' : 'justify-between'
            } p-2 rounded-xl hover:bg-[#142038] transition-colors`}
          >
            <NavLink
              to="/dashboard/profile"
              onClick={() => setMobileOpen(false)}
              className="flex items-center space-x-2.5 overflow-hidden group min-w-0"
              title="View Profile"
            >
              <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300 text-xs font-bold shrink-0 overflow-hidden">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (user?.name || 'U').charAt(0).toUpperCase()
                )}
              </div>
              {!collapsed && (
                <div className="truncate text-left">
                  <div className="text-xs font-semibold text-white group-hover:text-cyan-300 truncate">
                    {user?.name || 'Candidate'}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {user?.email}
                  </div>
                </div>
              )}
            </NavLink>

            {!collapsed && (
              <button
                onClick={handleLogout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors shrink-0"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
