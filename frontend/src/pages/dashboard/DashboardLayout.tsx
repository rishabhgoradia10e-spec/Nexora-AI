import React, { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from '../../components/dashboard/Sidebar'
import { TopHeader } from '../../components/dashboard/TopHeader'

export const DashboardLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  const getPageTitle = (pathname: string): string => {
    if (pathname.includes('/resume-analyzer')) return 'Resume Analyzer'
    if (pathname.includes('/job-matching')) return 'AI Job Matching'
    if (pathname.includes('/jobs')) return 'Find Jobs'
    if (pathname.includes('/applications')) return 'Application Tracker'
    if (pathname.includes('/interviews')) return 'Interview Prep'
    if (pathname.includes('/cover-letters')) return 'Cover Letters'
    if (pathname.includes('/analytics')) return 'Career Analytics'
    if (pathname.includes('/settings')) return 'Settings'
    if (pathname.includes('/profile')) return 'Profile'
    return 'Overview'
  }

  const title = getPageTitle(location.pathname)

  return (
    <div className="min-h-screen bg-[#0B1220] text-slate-100 flex flex-col">
      {/* Sidebar Navigation */}
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        {/* Top Header */}
        <TopHeader
          currentTitle={title}
          onToggleMobileMenu={() => setMobileOpen(true)}
        />

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
