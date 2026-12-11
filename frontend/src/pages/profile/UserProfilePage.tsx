import React, { useState } from 'react'
import {
  MapPin,
  Mail,
  Briefcase,
  GraduationCap,
  Sparkles,
  Edit3,
  CheckCircle2,
  Save,
} from 'lucide-react'
import { Card } from '../../components/common/Card'
import { Badge } from '../../components/common/Badge'
import { Button } from '../../components/common/Button'
import { Input } from '../../components/common/Input'
import { SamplePreviewBanner } from '../../components/common/SamplePreviewBanner'
import { useAuth } from '../../context/AuthContext'

export const UserProfilePage: React.FC = () => {
  const { user, updateProfile } = useAuth()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(user?.name || 'Alex Morgan')
  const [headline, setHeadline] = useState(user?.headline || 'Senior Full-Stack & AI Platform Engineer')
  const [location, setLocation] = useState(user?.location || 'San Francisco, CA')
  const [bio, setBio] = useState(
    user?.bio ||
      'Product-minded software architect specializing in distributed cloud services, FastAPI backends, and responsive React/TypeScript interfaces.'
  )
  const [openToWork, setOpenToWork] = useState(user?.openToWork ?? true)
  const [toast, setToast] = useState(false)

  const handleSaveProfile = () => {
    updateProfile({
      name,
      headline,
      location,
      bio,
      openToWork,
    })
    setEditing(false)
    setToast(true)
    setTimeout(() => setToast(false), 3000)
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-950 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-2 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Profile changes saved successfully!</span>
        </div>
      )}

      <SamplePreviewBanner
        moduleName="Extended Profile Sections"
        description="Your name and email come from your PostgreSQL account; work history, skills, and bio edits are session preview only."
      />

      {/* Profile Header Hero Card */}
      <div className="relative rounded-2xl bg-gradient-to-r from-[#0F182A] via-[#142038] to-[#0F182A] border border-[#1E2D4A] p-6 sm:p-8 overflow-hidden shadow-card-subtle">
        <div className="absolute top-0 right-0 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-5">
            <img
              src={
                user?.avatarUrl ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256'
              }
              alt={name}
              className="w-20 h-20 rounded-2xl object-cover border-2 border-cyan-500/50 shadow-glow-cyan-sm"
            />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-extrabold text-white">{name}</h2>
                {openToWork && (
                  <Badge variant="emerald" size="sm" dot>
                    Open to Offers
                  </Badge>
                )}
                <Badge variant="cyan" size="sm">
                  Verified Candidate
                </Badge>
              </div>

              <p className="text-sm text-cyan-300 font-medium">{headline}</p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                <span className="flex items-center space-x-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  <span>{location}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Mail className="w-3.5 h-3.5 text-slate-500" />
                  <span>{user?.email}</span>
                </span>
                <span className="flex items-center space-x-1 font-mono text-cyan-400">
                  <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                  <span>7+ Years Exp</span>
                </span>
              </div>
            </div>
          </div>

          <Button
            variant={editing ? 'secondary' : 'primary'}
            size="sm"
            onClick={() => setEditing(!editing)}
            icon={<Edit3 className="w-3.5 h-3.5" />}
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </Button>
        </div>
      </div>

      {/* Editing Form (if active) */}
      {editing && (
        <Card className="border-cyan-500/40">
          <div className="flex items-center justify-between pb-3 border-b border-[#1A2946] mb-4">
            <h3 className="text-base font-bold text-white">Edit Candidate Details</h3>
            <span className="text-xs text-cyan-400">In-Memory Session Persistence</span>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                label="Headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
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
                className="w-full bg-[#070B14] border border-[#1E2D4A] rounded-xl p-3 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveProfile}
                icon={<Save className="w-3.5 h-3.5" />}
              >
                Save Profile Updates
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
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{bio}</p>
      </Card>

      {/* Core Technical & Domain Skills */}
      <Card>
        <div className="flex items-center justify-between pb-3 border-b border-[#1A2946] mb-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
            Core Competencies &amp; Skills
          </h3>
          <Badge variant="cyan" size="sm">AI Endorsed</Badge>
        </div>

        <div className="flex flex-wrap gap-2">
          {user?.skills.map((skill) => (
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
      </Card>

      {/* Work History */}
      <Card>
        <div className="flex items-center justify-between pb-3 border-b border-[#1A2946] mb-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
            Work Experience
          </h3>
          <span className="text-xs text-slate-400">7 Years Verified</span>
        </div>

        <div className="space-y-6">
          {user?.experience.map((exp) => (
            <div key={exp.id} className="relative pl-6 border-l border-[#1E2D4A] space-y-2">
              <span className="absolute -left-1.5 top-1.5 w-3 h-3 rounded-full bg-cyan-500 shadow-glow-cyan-sm" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-white">{exp.role}</h4>
                  <span className="text-xs text-cyan-300 font-semibold">{exp.company}</span>
                  <span className="text-xs text-slate-400"> &bull; {exp.location}</span>
                </div>
                <span className="text-xs font-mono text-slate-400">
                  {exp.startDate} &mdash; {exp.endDate}
                </span>
              </div>

              <ul className="space-y-1 list-disc list-inside text-xs text-slate-300 leading-relaxed pt-1">
                {exp.description.map((bullet, i) => (
                  <li key={i}>{bullet}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      {/* Education */}
      <Card>
        <div className="flex items-center justify-between pb-3 border-b border-[#1A2946] mb-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
            Education &amp; Credentials
          </h3>
          <GraduationCap className="w-4 h-4 text-cyan-400" />
        </div>

        {user?.education.map((edu) => (
          <div key={edu.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <h4 className="text-sm font-bold text-white">{edu.degree}</h4>
              <p className="text-slate-300">{edu.institution} &bull; {edu.field}</p>
            </div>
            <span className="font-mono text-slate-400">Graduated {edu.graduationYear}</span>
          </div>
        ))}
      </Card>
    </div>
  )
}
