import React, { useState } from 'react'
import {
  Bell,
  Database,
  Cpu,
  CheckCircle2,
  Save,
} from 'lucide-react'
import { Card } from '../../components/common/Card'
import { Button } from '../../components/common/Button'
import { Input } from '../../components/common/Input'
import { SamplePreviewBanner } from '../../components/common/SamplePreviewBanner'

export const SettingsPage: React.FC = () => {
  const [minSalary, setMinSalary] = useState('$180,000')
  const [remoteOnly, setRemoteOnly] = useState(true)
  const [emailAlerts, setEmailAlerts] = useState(true)
  const [interviewReminders, setInterviewReminders] = useState(true)
  const [savedToast, setSavedToast] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setSavedToast(true)
    setTimeout(() => setSavedToast(false), 3000)
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {savedToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-950 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-2 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Preferences updated successfully!</span>
        </div>
      )}

      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
          Platform &amp; Account Settings
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Configure job matching thresholds, AI recommendation preferences, and security telemetry
        </p>
      </div>

      <SamplePreviewBanner
        moduleName="Settings"
        description="Preference changes are stored in your current browser session only."
      />

      <form onSubmit={handleSave} className="space-y-6">
        {/* Job Match & Career Preferences */}
        <Card>
          <div className="flex items-center space-x-2 pb-4 border-b border-[#1A2946]">
            <Cpu className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white">AI Search &amp; Matching Preferences</h3>
          </div>

          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Target Minimum Salary"
                value={minSalary}
                onChange={(e) => setMinSalary(e.target.value)}
                placeholder="$175,000"
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Target Seniority
                </label>
                <select className="w-full bg-[#070B14] border border-[#1E2D4A] rounded-xl py-2.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-cyan-500">
                  <option>Staff / Principal Software Engineer</option>
                  <option>Senior Full-Stack Engineer</option>
                  <option>Engineering Manager / Director</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">Prioritize Remote &amp; Flexible Roles</span>
                <span className="text-[11px] text-slate-400">Filter out on-site requirements without remote flexibility</span>
              </div>
              <input
                type="checkbox"
                checked={remoteOnly}
                onChange={(e) => setRemoteOnly(e.target.checked)}
                className="w-4 h-4 rounded bg-[#070B14] border-[#1E2D4A] text-cyan-500 focus:ring-cyan-500/20"
              />
            </div>
          </div>
        </Card>

        {/* Notifications */}
        <Card>
          <div className="flex items-center space-x-2 pb-4 border-b border-[#1A2946]">
            <Bell className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white">Notification Thresholds</h3>
          </div>

          <div className="space-y-3 mt-4 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-[#1A2946]/50">
              <div>
                <span className="font-bold text-white block">High AI Match Alerts (&gt;90% Match)</span>
                <span className="text-slate-400">Receive instant notifications when top-fit opportunities open</span>
              </div>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="w-4 h-4 rounded bg-[#070B14] border-[#1E2D4A] text-cyan-500 focus:ring-cyan-500/20"
              />
            </div>

            <div className="flex items-center justify-between py-2">
              <div>
                <span className="font-bold text-white block">Interview Schedule Reminders</span>
                <span className="text-slate-400">24-hour and 1-hour pre-interview preparation briefings</span>
              </div>
              <input
                type="checkbox"
                checked={interviewReminders}
                onChange={(e) => setInterviewReminders(e.target.checked)}
                className="w-4 h-4 rounded bg-[#070B14] border-[#1E2D4A] text-cyan-500 focus:ring-cyan-500/20"
              />
            </div>
          </div>
        </Card>

        {/* System & Architecture Integration Telemetry */}
        <Card>
          <div className="flex items-center space-x-2 pb-4 border-b border-[#1A2946]">
            <Database className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white">System Architecture Telemetry</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-xs font-mono">
            <div className="p-3 bg-[#070B14] rounded-xl border border-[#1E2D4A]">
              <span className="text-slate-500 block text-[10px]">API Server Binding</span>
              <span className="text-cyan-400 font-semibold">FastAPI on 0.0.0.0:8000</span>
            </div>
            <div className="p-3 bg-[#070B14] rounded-xl border border-[#1E2D4A]">
              <span className="text-slate-500 block text-[10px]">ORM &amp; Database</span>
              <span className="text-emerald-400 font-semibold">PostgreSQL (SQLAlchemy 2.0)</span>
            </div>
          </div>
        </Card>

        {/* Submit Action */}
        <div className="flex justify-end">
          <Button variant="primary" size="md" type="submit" icon={<Save className="w-4 h-4" />}>
            Save Preferences
          </Button>
        </div>
      </form>
    </div>
  )
}
