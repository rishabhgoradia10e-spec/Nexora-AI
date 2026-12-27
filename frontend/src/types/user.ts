export interface WorkExperience {
  id: string
  company: string
  role: string
  location: string
  startDate: string
  endDate: string
  current: boolean
  description: string[]
}

export interface Education {
  id: string
  institution: string
  degree: string
  field: string
  graduationYear: string
}

export interface SkillItem {
  name: string
  category: 'technical' | 'soft' | 'domain'
  level: 'Expert' | 'Advanced' | 'Intermediate'
  endorsedByAI: boolean
}

export interface UserProfile {
  id: string
  name: string
  email: string
  headline: string
  location: string
  bio: string
  avatarUrl?: string
  openToWork: boolean
  targetRoles?: string[]
  targetSalary?: string
  experienceYears?: number
  skills: SkillItem[]
  experience: WorkExperience[]
  education: Education[]
  socialLinks?: {
    github?: string
    linkedin?: string
    portfolio?: string
  }
}

export interface UserSettings {
  minSalary: string
  targetSeniority: string
  remoteOnly: boolean
  emailAlerts: boolean
  interviewReminders: boolean
}
