export interface ScheduledInterview {
  id: string
  company: string
  role: string
  round: 'Recruiter Screen' | 'Technical Round 1' | 'System Design' | 'Hiring Manager' | 'Cultural Fit'
  scheduledAt: string
  interviewerName: string
  interviewerTitle: string
  platform: 'Google Meet' | 'Zoom' | 'Microsoft Teams'
  link: string
  preparationStatus: 'ready' | 'in-progress' | 'needs-review'
}

export interface MockQuestion {
  id: string
  category: 'System Design' | 'Behavioral' | 'Technical Coding' | 'Leadership'
  question: string
  difficulty: 'Medium' | 'Hard' | 'Expert'
  recommendedKeyPoints: string[]
  sampleStrongAnswer: string
}
