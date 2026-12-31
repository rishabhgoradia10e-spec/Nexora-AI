import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Menu,
  Search,
  User,
  Settings,
  LogOut,
  X,
  MapPin,
  Briefcase,
  Bookmark,
  ExternalLink,
  Loader2,
  Bell,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCheck,
} from 'lucide-react'
import { HealthIndicator } from '../common/HealthIndicator'
import { Badge } from '../common/Badge'
import { Button } from '../common/Button'
import { Modal } from '../common/Modal'
import { useAuth } from '../../context/AuthContext'
import { ApiService } from '../../services/api'
import { NotificationItem } from '../../types/careerTools'
import { JobRecord } from '../../types/job'

export interface TopHeaderProps {
  onToggleMobileMenu: () => void
  currentTitle?: string
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  onToggleMobileMenu,
  currentTitle = 'Dashboard',
}) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [showUserDropdown, setShowUserDropdown] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

  // Global search state
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<JobRecord[]>([])
  const [searchTotal, setSearchTotal] = useState(0)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [selectedJob, setSelectedJob] = useState<JobRecord | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)

  const searchContainerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const notifMenuRef = useRef<HTMLDivElement>(null)

  const loadNotifications = async () => {
    try {
      const data = await ApiService.getNotifications()
      setNotifications(data.items)
      setUnreadCount(data.unread_count)
    } catch {
      // Ignore transient notification fetch errors
    }
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setMobileSearchOpen(true)
        setTimeout(() => searchInputRef.current?.focus(), 0)
        if (searchQuery.trim()) setDropdownOpen(true)
      } else if (e.key === 'Escape') {
        setDropdownOpen(false)
        setShowUserDropdown(false)
        setShowNotifications(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [searchQuery])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserDropdown(false)
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setShowNotifications(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const trimmed = searchQuery.trim()
    if (!trimmed) {
      setSearchResults([])
      setSearchTotal(0)
      setSearchError(null)
      setSearching(false)
      return
    }

    let cancelled = false
    setSearching(true)
    setSearchError(null)
    setDropdownOpen(true)

    const timer = setTimeout(async () => {
      try {
        const data = await ApiService.getJobs({ q: trimmed, page: 1, page_size: 8 })
        if (!cancelled) {
          setSearchResults(data.items)
          setSearchTotal(data.total)
        }
      } catch (err) {
        if (!cancelled) {
          setSearchResults([])
          setSearchTotal(0)
          setSearchError(err instanceof Error ? err.message : 'Search failed.')
        }
      } finally {
        if (!cancelled) {
          setSearching(false)
        }
      }
    }, 300)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [searchQuery])

  const handleSelectJob = async (job: JobRecord) => {
    setDropdownOpen(false)
    setMobileSearchOpen(false)
    setSelectedJob(job)
    try {
      const fresh = await ApiService.getJobDetail(job.id)
      setSelectedJob(fresh)
    } catch {
      // Keep summary if detail refresh fails
    }
  }

  const handleToggleSaveSelected = async () => {
    if (!selectedJob) return
    setSavingId(selectedJob.id)
    try {
      const result = selectedJob.is_saved
        ? await ApiService.unsaveJob(selectedJob.id)
        : await ApiService.saveJob(selectedJob.id)
      setSelectedJob((prev) => (prev ? { ...prev, is_saved: result.is_saved } : null))
      setSearchResults((prev) =>
        prev.map((item) =>
          item.id === selectedJob.id ? { ...item, is_saved: result.is_saved } : item
        )
      )
    } finally {
      setSavingId(null)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const renderDropdown = () => {
    if (!dropdownOpen || !searchQuery.trim()) return null
    return (
      <div className="absolute left-0 right-0 mt-2 bg-[#0F182A] border border-[#1E2D4A] rounded-2xl shadow-2xl z-50 overflow-hidden">
        <div className="px-3.5 py-2 border-b border-[#1E2D4A] flex items-center justify-between text-[11px] text-slate-400">
          <span>
            {searching
              ? 'Searching jobs...'
              : `${searchTotal} matching ${searchTotal === 1 ? 'job' : 'jobs'}`}
          </span>
          {searching && <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin" />}
        </div>

        {searchError && <div className="p-4 text-xs text-rose-300">{searchError}</div>}

        {!searching && !searchError && searchResults.length === 0 && (
          <div className="p-5 text-center space-y-1">
            <p className="text-xs font-semibold text-slate-300">No results found</p>
            <p className="text-[11px] text-slate-500">
              No jobs matched &ldquo;{searchQuery.trim()}&rdquo;.
            </p>
          </div>
        )}

        {!searchError && searchResults.length > 0 && (
          <div className="max-h-80 overflow-y-auto divide-y divide-[#1E2D4A]">
            {searchResults.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => handleSelectJob(job)}
                className="w-full text-left px-4 py-3 hover:bg-[#142038] transition-colors flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white truncate">{job.title}</span>
                    <Badge variant="cyan" size="sm">
                      {job.experience_level}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    <span className="text-slate-300 font-medium">{job.company}</span>
                    <span>&bull;</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-500" />
                      {job.location}
                    </span>
                    <span>&bull;</span>
                    <span>{job.workplace_type}</span>
                  </div>
                </div>
                {job.is_saved && (
                  <Bookmark className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#0B1220]/90 backdrop-blur-xl border-b border-[#1E2D4A] px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-3">
          {/* Left: Mobile Toggle & Page Title */}
          <div className="flex items-center space-x-3 min-w-0">
            <button
              onClick={onToggleMobileMenu}
              className="p-2 rounded-xl text-slate-400 hover:text-white bg-[#0F182A] border border-[#1E2D4A] lg:hidden shrink-0"
              title="Toggle Navigation Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
              {currentTitle}
            </h1>
          </div>

          {/* Center: Global Search Bar (Desktop) */}
          <div
            ref={searchContainerRef}
            className="hidden md:flex items-center flex-1 max-w-md mx-4"
          >
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => {
                  if (searchQuery.trim()) setDropdownOpen(true)
                }}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search jobs by title, company, location, or skills..."
                className="w-full bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 focus:ring-2 focus:ring-cyan-500/20 rounded-xl py-2 pl-9 pr-12 text-xs text-slate-100 placeholder-slate-500 transition-colors focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setDropdownOpen(false)
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-400 bg-[#142038] px-1.5 py-0.5 rounded border border-[#1E2D4A]">
                  ⌘K
                </kbd>
              )}
              {renderDropdown()}
            </div>
          </div>

          {/* Right: Mobile Search Toggle, Health Badge & User Menu */}
          <div className="flex items-center space-x-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              className="p-2 rounded-xl text-slate-400 hover:text-white bg-[#0F182A] border border-[#1E2D4A] md:hidden"
              title="Search jobs"
            >
              <Search className="w-4 h-4" />
            </button>

            <HealthIndicator compact />

            {/* Real Notifications & Reminders */}
            <div ref={notifMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !showNotifications
                  setShowNotifications(next)
                  if (next) loadNotifications()
                }}
                className="p-2 rounded-xl text-slate-400 hover:text-white bg-[#0F182A] border border-[#1E2D4A] hover:border-cyan-500/40 relative transition-colors"
                title="Reminders & Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="w-2 h-2 rounded-full bg-cyan-400 absolute top-1.5 right-1.5" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 p-3 bg-[#0F182A] border border-[#1E2D4A] rounded-2xl shadow-2xl z-50 text-xs">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#1E2D4A]">
                    <span className="font-semibold text-white">
                      Reminders ({unreadCount} unread)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          await ApiService.markAllNotificationsRead()
                          await loadNotifications()
                        }}
                        className="text-[11px] text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <div className="py-6 text-center text-slate-400">
                      No upcoming interviews or follow-up reminders.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#1E2D4A] max-h-72 overflow-y-auto mt-1">
                      {notifications.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={async () => {
                            if (!item.is_read) {
                              await ApiService.markNotificationRead(item.key)
                              await loadNotifications()
                            }
                            setShowNotifications(false)
                            navigate('/dashboard/applications')
                          }}
                          className={`w-full text-left py-2.5 px-2 rounded-xl transition-colors flex items-start gap-2.5 hover:bg-[#142038] ${
                            item.is_read ? 'opacity-60' : ''
                          }`}
                        >
                          <div className="mt-0.5 shrink-0">
                            {item.type === 'interview_upcoming' ? (
                              <Calendar className="w-4 h-4 text-cyan-400" />
                            ) : item.type === 'followup_overdue' ? (
                              <AlertTriangle className="w-4 h-4 text-rose-400" />
                            ) : (
                              <Clock className="w-4 h-4 text-amber-400" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-white truncate">
                                {item.title}
                              </span>
                              {!item.is_read && (
                                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                              {item.description}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div ref={userMenuRef} className="relative">
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center space-x-2 px-2.5 py-1.5 rounded-xl bg-[#0F182A] border border-[#1E2D4A] hover:border-cyan-500/40 transition-colors"
              >
                <div className="w-6 h-6 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300 text-xs font-bold overflow-hidden">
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
                <span className="hidden sm:inline-block text-xs font-semibold text-slate-200">
                  {user?.name?.split(' ')[0] || 'Account'}
                </span>
              </button>

              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-56 p-2 bg-[#0F182A] border border-[#1E2D4A] rounded-2xl shadow-2xl z-50 text-xs space-y-1">
                  <div className="px-3 py-2 border-b border-[#1E2D4A]">
                    <p className="font-semibold text-white truncate">{user?.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                  </div>

                  <Link
                    to="/dashboard/profile"
                    onClick={() => setShowUserDropdown(false)}
                    className="flex items-center space-x-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-[#142038] transition-colors"
                  >
                    <User className="w-4 h-4 text-cyan-400" />
                    <span>Profile</span>
                  </Link>

                  <Link
                    to="/dashboard/settings"
                    onClick={() => setShowUserDropdown(false)}
                    className="flex items-center space-x-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-[#142038] transition-colors"
                  >
                    <Settings className="w-4 h-4 text-slate-400" />
                    <span>Settings</span>
                  </Link>

                  <div className="pt-1 border-t border-[#1E2D4A]">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-rose-400 hover:bg-rose-950/30 transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="pb-3 md:hidden relative">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search jobs by title, company, location, or skills..."
                className="w-full bg-[#070B14] border border-[#1E2D4A] focus:border-cyan-500/70 rounded-xl py-2 pl-9 pr-9 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setDropdownOpen(false)
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {renderDropdown()}
            </div>
          </div>
        )}
      </header>

      {/* Global Search Job Detail Modal */}
      {selectedJob && (
        <Modal
          isOpen={!!selectedJob}
          onClose={() => setSelectedJob(null)}
          title={selectedJob.title}
          maxWidth="xl"
        >
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1E2D4A]">
              <div>
                <span className="text-sm font-bold text-white block">{selectedJob.company}</span>
                <span className="text-slate-400 inline-flex items-center gap-1.5 mt-0.5">
                  <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                  {selectedJob.location} &bull; {selectedJob.workplace_type} &bull;{' '}
                  {selectedJob.employment_type}
                </span>
              </div>
              <div className="text-right space-y-1">
                <Badge variant="cyan" size="sm">
                  {selectedJob.experience_level}
                </Badge>
                {selectedJob.salary_range && (
                  <span className="text-cyan-400 font-mono font-semibold block">
                    {selectedJob.salary_range}
                  </span>
                )}
              </div>
            </div>

            <div>
              <h4 className="font-bold text-white uppercase tracking-wider text-[11px] mb-1.5">
                Role Overview
              </h4>
              <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                {selectedJob.description}
              </p>
            </div>

            {selectedJob.requirements.length > 0 && (
              <div>
                <h4 className="font-bold text-white uppercase tracking-wider text-[11px] mb-2">
                  Core Requirements
                </h4>
                <ul className="space-y-1.5 list-disc list-inside text-slate-300">
                  {selectedJob.requirements.map((req, i) => (
                    <li key={i}>{req}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-3 border-t border-[#1E2D4A] flex flex-wrap items-center justify-between gap-3">
              <Button
                variant={selectedJob.is_saved ? 'secondary' : 'outline'}
                size="sm"
                loading={savingId === selectedJob.id}
                icon={<Bookmark className="w-4 h-4" />}
                onClick={handleToggleSaveSelected}
              >
                {selectedJob.is_saved ? 'Remove from Saved' : 'Save Job'}
              </Button>

              <div className="flex items-center space-x-3">
                <Button variant="ghost" size="sm" onClick={() => setSelectedJob(null)}>
                  Close
                </Button>
                {selectedJob.apply_url && (
                  <a
                    href={selectedJob.apply_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors"
                  >
                    <span>Open Application Link</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
