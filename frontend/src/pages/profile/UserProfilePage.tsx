import React, { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Briefcase,
  Camera,
  CheckCircle2,
  Edit3,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  Plus,
  Save,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react'
import { Card } from '../../components/common/Card'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { Input } from '../../components/common/Input'
import { useAuth } from '../../context/AuthContext'
import { Education, SkillItem, WorkExperience } from '../../types/user'

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
}

export const UserProfilePage: React.FC = () => {
  const { user, isLoading, updateProfile, refreshProfile } = useAuth()

  const [editing, setEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isUpdatingPhoto, setIsUpdatingPhoto] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [name, setName] = useState('')
  const [headline, setHeadline] = useState('')
  const [location, setLocation] = useState('')
  const [bio, setBio] = useState('')
  const [openToWork, setOpenToWork] = useState(true)
  const [skills, setSkills] = useState<SkillItem[]>([])
  const [experience, setExperience] = useState<WorkExperience[]>([])
  const [education, setEducation] = useState<Education[]>([])

  // New Skill draft inputs
  const [newSkillName, setNewSkillName] = useState('')
  const [newSkillCategory, setNewSkillCategory] = useState<SkillItem['category']>('technical')
  const [newSkillLevel, setNewSkillLevel] = useState<SkillItem['level']>('Intermediate')

  const syncFromUser = () => {
    if (!user) return
    setName(user.name)
    setHeadline(user.headline)
    setLocation(user.location)
    setBio(user.bio)
    setOpenToWork(user.openToWork)
    setSkills(user.skills || [])
    setExperience(user.experience || [])
    setEducation(user.education || [])
  }

  useEffect(() => {
    refreshProfile().catch(() => {
      // Initial session profile already loaded by AuthProvider
    })
  }, [])

  useEffect(() => {
    if (!editing) {
      syncFromUser()
    }
  }, [user, editing])

  const handleToggleEdit = () => {
    setError(null)
    if (editing) {
      syncFromUser()
      setEditing(false)
    } else {
      syncFromUser()
      setEditing(true)
    }
  }

  const handleAddSkill = () => {
    const cleaned = newSkillName.trim()
    if (!cleaned) return
    if (skills.some((s) => s.name.toLowerCase() === cleaned.toLowerCase())) {
      setError(`Skill "${cleaned}" is already listed.`)
      return
    }
    setError(null)
    setSkills((prev) => [
      ...prev,
      {
        name: cleaned,
        category: newSkillCategory,
        level: newSkillLevel,
        endorsedByAI: false,
      },
    ])
    setNewSkillName('')
  }

  const handleRemoveSkill = (skillName: string) => {
    setSkills((prev) => prev.filter((s) => s.name !== skillName))
  }

  const handleAddExperience = () => {
    setExperience((prev) => [
      ...prev,
      {
        id: createId('exp'),
        company: '',
        role: '',
        location: '',
        startDate: '',
        endDate: 'Present',
        current: true,
        description: [],
      },
    ])
  }

  const handleUpdateExperience = (id: string, patch: Partial<WorkExperience>) => {
    setExperience((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    )
  }

  const handleRemoveExperience = (id: string) => {
    setExperience((prev) => prev.filter((item) => item.id !== id))
  }

  const handleAddEducation = () => {
    setEducation((prev) => [
      ...prev,
      {
        id: createId('edu'),
        institution: '',
        degree: '',
        field: '',
        graduationYear: '',
      },
    ])
  }

  const handleUpdateEducation = (id: string, patch: Partial<Education>) => {
    setEducation((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    )
  }

  const handleRemoveEducation = (id: string) => {
    setEducation((prev) => prev.filter((item) => item.id !== id))
  }

  const handleSaveProfile = async () => {
    setError(null)
    const trimmedName = name.trim()
    if (trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.')
      return
    }

    for (const exp of experience) {
      if (!exp.role.trim() || !exp.company.trim() || !exp.startDate.trim()) {
        setError('Each work experience entry must include Role, Company, and Start Date.')
        return
      }
    }

    for (const edu of education) {
      if (!edu.institution.trim() || !edu.degree.trim()) {
        setError('Each education entry must include Institution and Degree.')
        return
      }
    }

    setIsSaving(true)
    try {
      await updateProfile({
        name: trimmedName,
        headline: headline.trim(),
        location: location.trim(),
        bio: bio.trim(),
        openToWork,
        skills,
        experience: experience.map((exp) => ({
          ...exp,
          company: exp.company.trim(),
          role: exp.role.trim(),
          location: exp.location.trim(),
          startDate: exp.startDate.trim(),
          endDate: exp.current ? 'Present' : exp.endDate.trim() || 'Present',
          description: exp.description.map((d) => d.trim()).filter(Boolean),
        })),
        education: education.map((edu) => ({
          ...edu,
          institution: edu.institution.trim(),
          degree: edu.degree.trim(),
          field: edu.field.trim(),
          graduationYear: edu.graduationYear.trim(),
        })),
      })
      setEditing(false)
      setToast(true)
      setTimeout(() => setToast(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile changes.')
    } finally {
      setIsSaving(false)
    }
  }

  const handlePhotoSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      setError('Please upload a PNG, JPEG, WEBP, or GIF image.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Profile photo must be 2 MB or smaller.')
      return
    }

    setError(null)
    setIsUpdatingPhoto(true)
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const dataUrl = typeof reader.result === 'string' ? reader.result : ''
        if (!dataUrl) {
          throw new Error('Could not read the selected image.')
        }
        await updateProfile({ avatarUrl: dataUrl })
        setToast(true)
        setTimeout(() => setToast(false), 3000)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to upload profile photo.')
      } finally {
        setIsUpdatingPhoto(false)
      }
    }
    reader.onerror = () => {
      setIsUpdatingPhoto(false)
      setError('Could not read the selected image file.')
    }
    reader.readAsDataURL(file)
  }

  const handleRemovePhoto = async () => {
    setError(null)
    setIsUpdatingPhoto(true)
    try {
      await updateProfile({ avatarUrl: '' })
      setToast(true)
      setTimeout(() => setToast(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove profile photo.')
    } finally {
      setIsUpdatingPhoto(false)
    }
  }

  if (isLoading && !user) {
    return (
      <Card className="flex items-center justify-center py-12">
        <div className="flex items-center space-x-3 text-xs text-slate-400">
          <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
          <span>Loading your profile...</span>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-950 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-2 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Profile saved to PostgreSQL!</span>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Profile Header Hero Card */}
      <div className="relative rounded-2xl bg-gradient-to-r from-[#0F182A] via-[#142038] to-[#0F182A] border border-[#1E2D4A] p-6 sm:p-8 overflow-hidden shadow-card-subtle">
        <div className="absolute top-0 right-0 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-5">
            <div className="flex flex-col items-center space-y-2 shrink-0">
              <div className="w-20 h-20 rounded-2xl bg-[#070B14] border-2 border-cyan-500/50 shadow-glow-cyan-sm flex items-center justify-center overflow-hidden">
                {isUpdatingPhoto ? (
                  <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
                ) : user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={`${name || user.name} profile`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-9 h-9 text-cyan-400" />
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handlePhotoSelected}
                className="hidden"
                aria-label="Upload profile photo"
              />

              <div className="flex items-center space-x-2 text-[11px]">
                <button
                  type="button"
                  disabled={isUpdatingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center space-x-1 text-cyan-400 hover:text-cyan-300 font-medium disabled:opacity-50"
                >
                  <Camera className="w-3 h-3" />
                  <span>{user?.avatarUrl ? 'Change' : 'Upload'}</span>
                </button>
                {user?.avatarUrl && (
                  <>
                    <span className="text-slate-600">&bull;</span>
                    <button
                      type="button"
                      disabled={isUpdatingPhoto}
                      onClick={handleRemovePhoto}
                      className="text-rose-400 hover:text-rose-300 font-medium disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-extrabold text-white">{name || user?.name}</h2>
                {openToWork && (
                  <Badge variant="emerald" size="sm" dot>
                    Open to Offers
                  </Badge>
                )}
                <Badge variant="cyan" size="sm">
                  Verified Account
                </Badge>
              </div>

              <p className="text-sm text-cyan-300 font-medium">
                {headline || 'Add a professional headline to highlight your target role'}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                <span className="flex items-center space-x-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  <span>{location || 'Location not set'}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Mail className="w-3.5 h-3.5 text-slate-500" />
                  <span>{user?.email}</span>
                </span>
                <span className="flex items-center space-x-1 font-mono text-cyan-400">
                  <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                  <span>{experience.length} {experience.length === 1 ? 'Role' : 'Roles'} Listed</span>
                </span>
              </div>
            </div>
          </div>

          <Button
            variant={editing ? 'secondary' : 'primary'}
            size="sm"
            onClick={handleToggleEdit}
            icon={<Edit3 className="w-3.5 h-3.5" />}
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </Button>
        </div>
      </div>

      {/* Editing Form */}
      {editing && (
        <Card className="border-cyan-500/40">
          <div className="flex items-center justify-between pb-3 border-b border-[#1A2946] mb-4">
            <h3 className="text-base font-bold text-white">Edit Candidate Details</h3>
            <span className="text-xs text-cyan-400">Saved to your account</span>
          </div>

          <div className="space-y-6 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={255}
              />
              <Input
                label="Headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Senior Full-Stack & AI Platform Engineer"
                maxLength={255}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. San Francisco, CA (Remote)"
                maxLength={255}
              />
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Job Seeking Status
                </label>
                <div className="flex items-center space-x-3 pt-2">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={openToWork}
                      onChange={(e) => setOpenToWork(e.target.checked)}
                      className="w-4 h-4 rounded bg-[#070B14] border-[#1E2D4A] text-cyan-500"
                    />
                    <span className="text-xs text-slate-200">Open to New Job Inquiries</span>
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                Executive Bio / Summary
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Summarize your engineering focus, domain strengths, and career goals..."
                maxLength={5000}
                className="w-full bg-[#070B14] border border-[#1E2D4A] rounded-xl p-3 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Editable Skills */}
            <div className="pt-2 border-t border-[#1A2946] space-y-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Skills
              </label>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <div
                    key={skill.name}
                    className="px-3 py-1.5 rounded-xl bg-[#070B14] border border-[#1E2D4A] text-xs flex items-center space-x-2"
                  >
                    <span className="text-slate-200 font-medium">{skill.name}</span>
                    <span className="text-[10px] text-cyan-400 font-mono">&bull; {skill.level}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill.name)}
                      className="text-slate-500 hover:text-rose-400 transition-colors"
                      aria-label={`Remove ${skill.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddSkill()
                    }
                  }}
                  placeholder="Add skill (e.g. Python, React)"
                  className="sm:col-span-2 bg-[#070B14] border border-[#1E2D4A] rounded-xl py-2 px-3 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                />
                <select
                  value={newSkillCategory}
                  onChange={(e) => setNewSkillCategory(e.target.value as SkillItem['category'])}
                  className="bg-[#070B14] border border-[#1E2D4A] rounded-xl py-2 px-3 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  <option value="technical">Technical</option>
                  <option value="domain">Domain</option>
                  <option value="soft">Soft Skill</option>
                </select>
                <div className="flex gap-2">
                  <select
                    value={newSkillLevel}
                    onChange={(e) => setNewSkillLevel(e.target.value as SkillItem['level'])}
                    className="flex-1 bg-[#070B14] border border-[#1E2D4A] rounded-xl py-2 px-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Expert">Expert</option>
                    <option value="Advanced">Advanced</option>
                    <option value="Intermediate">Intermediate</option>
                  </select>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleAddSkill}
                    icon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Add
                  </Button>
                </div>
              </div>
            </div>

            {/* Editable Work Experience */}
            <div className="pt-2 border-t border-[#1A2946] space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Work Experience
                </label>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAddExperience}
                  icon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Role
                </Button>
              </div>
              <div className="space-y-4">
                {experience.map((exp) => (
                  <div
                    key={exp.id}
                    className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-cyan-400">Experience Entry</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveExperience(exp.id)}
                        className="text-slate-500 hover:text-rose-400 transition-colors flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Role / Title"
                        value={exp.role}
                        onChange={(e) => handleUpdateExperience(exp.id, { role: e.target.value })}
                        placeholder="Senior Software Engineer"
                      />
                      <Input
                        label="Company"
                        value={exp.company}
                        onChange={(e) => handleUpdateExperience(exp.id, { company: e.target.value })}
                        placeholder="Company Name"
                      />
                      <Input
                        label="Location"
                        value={exp.location}
                        onChange={(e) => handleUpdateExperience(exp.id, { location: e.target.value })}
                        placeholder="Remote / City"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          label="Start"
                          value={exp.startDate}
                          onChange={(e) =>
                            handleUpdateExperience(exp.id, { startDate: e.target.value })
                          }
                          placeholder="2022"
                        />
                        <Input
                          label="End"
                          value={exp.current ? 'Present' : exp.endDate}
                          disabled={exp.current}
                          onChange={(e) =>
                            handleUpdateExperience(exp.id, { endDate: e.target.value })
                          }
                          placeholder="2025"
                        />
                      </div>
                    </div>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={exp.current}
                        onChange={(e) =>
                          handleUpdateExperience(exp.id, {
                            current: e.target.checked,
                            endDate: e.target.checked ? 'Present' : '',
                          })
                        }
                        className="w-4 h-4 rounded bg-[#070B14] border-[#1E2D4A] text-cyan-500"
                      />
                      <span className="text-xs text-slate-300">Currently working here</span>
                    </label>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        Highlights (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={exp.description.join('\n')}
                        onChange={(e) =>
                          handleUpdateExperience(exp.id, {
                            description: e.target.value.split('\n'),
                          })
                        }
                        placeholder="Built distributed APIs...&#10;Improved query latency by 35%..."
                        className="w-full bg-[#0B1220] border border-[#1E2D4A] rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Editable Education */}
            <div className="pt-2 border-t border-[#1A2946] space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Education
                </label>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAddEducation}
                  icon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Education
                </Button>
              </div>
              <div className="space-y-4">
                {education.map((edu) => (
                  <div
                    key={edu.id}
                    className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-cyan-400">Education Entry</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveEducation(edu.id)}
                        className="text-slate-500 hover:text-rose-400 transition-colors flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Institution"
                        value={edu.institution}
                        onChange={(e) =>
                          handleUpdateEducation(edu.id, { institution: e.target.value })
                        }
                        placeholder="University Name"
                      />
                      <Input
                        label="Degree"
                        value={edu.degree}
                        onChange={(e) => handleUpdateEducation(edu.id, { degree: e.target.value })}
                        placeholder="B.S. in Computer Science"
                      />
                      <Input
                        label="Field of Study"
                        value={edu.field}
                        onChange={(e) => handleUpdateEducation(edu.id, { field: e.target.value })}
                        placeholder="Software Engineering"
                      />
                      <Input
                        label="Graduation Year"
                        value={edu.graduationYear}
                        onChange={(e) =>
                          handleUpdateEducation(edu.id, { graduationYear: e.target.value })
                        }
                        placeholder="2022"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveProfile}
                disabled={isSaving}
                icon={
                  isSaving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )
                }
              >
                {isSaving ? 'Saving...' : 'Save Profile Updates'}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Bio / Summary */}
      <Card>
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2 font-mono">
          Executive Summary
        </h3>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          {bio || 'No executive summary added yet. Click "Edit Profile" to add your bio.'}
        </p>
      </Card>

      {/* Core Technical & Domain Skills */}
      <Card>
        <div className="flex items-center justify-between pb-3 border-b border-[#1A2946] mb-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
            Core Competencies &amp; Skills
          </h3>
          <Badge variant="cyan" size="sm">{skills.length} Skills</Badge>
        </div>

        {skills.length === 0 ? (
          <p className="text-xs text-slate-400">
            No skills added yet. Click &ldquo;Edit Profile&rdquo; to add your technical and domain skills.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <div
                key={skill.name}
                className="px-3 py-1.5 rounded-xl bg-[#070B14] border border-[#1E2D4A] text-xs flex items-center space-x-2 hover:border-cyan-500/40 transition-colors"
              >
                <span className="text-slate-200 font-medium">{skill.name}</span>
                <span className="text-[10px] text-cyan-400 font-mono font-semibold">
                  &bull; {skill.level}
                </span>
                {skill.endorsedByAI && (
                  <Sparkles className="w-3 h-3 text-cyan-400 shrink-0" />
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Work History */}
      <Card>
        <div className="flex items-center justify-between pb-3 border-b border-[#1A2946] mb-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
            Work Experience
          </h3>
          <span className="text-xs text-slate-400">
            {experience.length} {experience.length === 1 ? 'Entry' : 'Entries'}
          </span>
        </div>

        {experience.length === 0 ? (
          <p className="text-xs text-slate-400">
            No work experience added yet. Click &ldquo;Edit Profile&rdquo; to add your career history.
          </p>
        ) : (
          <div className="space-y-6">
            {experience.map((exp) => (
              <div key={exp.id} className="relative pl-6 border-l border-[#1E2D4A] space-y-2">
                <span className="absolute -left-1.5 top-1.5 w-3 h-3 rounded-full bg-cyan-500 shadow-glow-cyan-sm" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-white">{exp.role}</h4>
                    <span className="text-xs text-cyan-300 font-semibold">{exp.company}</span>
                    {exp.location && (
                      <span className="text-xs text-slate-400"> &bull; {exp.location}</span>
                    )}
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    {exp.startDate} &mdash; {exp.current ? 'Present' : exp.endDate}
                  </span>
                </div>

                {exp.description.length > 0 && (
                  <ul className="space-y-1 list-disc list-inside text-xs text-slate-300 leading-relaxed pt-1">
                    {exp.description.map((bullet, i) => (
                      <li key={i}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Education */}
      <Card>
        <div className="flex items-center justify-between pb-3 border-b border-[#1A2946] mb-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
            Education &amp; Credentials
          </h3>
          <GraduationCap className="w-4 h-4 text-cyan-400" />
        </div>

        {education.length === 0 ? (
          <p className="text-xs text-slate-400">
            No education entries added yet. Click &ldquo;Edit Profile&rdquo; to add your credentials.
          </p>
        ) : (
          <div className="space-y-3">
            {education.map((edu) => (
              <div key={edu.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <h4 className="text-sm font-bold text-white">{edu.degree}</h4>
                  <p className="text-slate-300">
                    {edu.institution}
                    {edu.field ? ` • ${edu.field}` : ''}
                  </p>
                </div>
                {edu.graduationYear && (
                  <span className="font-mono text-slate-400">Graduated {edu.graduationYear}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
