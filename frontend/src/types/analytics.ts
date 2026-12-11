export interface ConversionMetric {
  stage: string
  count: number
  conversionRate: string
}

export interface SkillDemandMetric {
  skill: string
  demandIndex: number // 1-100
  averageSalaryIncrease: string
  matchCount: number
}

export interface CareerMetricsSummary {
  careerReadinessScore: number
  readinessChangeWeekly: number
  totalApplications: number
  interviewRate: number
  averageResponseDays: number
  salaryPotentialEstimate: string
  conversionFunnel: ConversionMetric[]
  highDemandSkills: SkillDemandMetric[]
}
