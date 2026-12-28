import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { DashboardLayout } from './pages/dashboard/DashboardLayout'
import { OverviewPage } from './pages/dashboard/OverviewPage'
import { ResumeAnalyzerPage } from './pages/dashboard/ResumeAnalyzerPage'
import { FindJobsPage } from './pages/dashboard/FindJobsPage'
import { JobMatchingPage } from './pages/dashboard/JobMatchingPage'
import { ApplicationsPage } from './pages/dashboard/ApplicationsPage'
import { InterviewsPage } from './pages/dashboard/InterviewsPage'
import { CareerAnalyticsPage } from './pages/dashboard/CareerAnalyticsPage'
import { SettingsPage } from './pages/dashboard/SettingsPage'
import { CoverLettersPage } from './pages/dashboard/CoverLettersPage'
import { UserProfilePage } from './pages/profile/UserProfilePage'
import { PrivacyPolicyPage } from './pages/legal/PrivacyPolicyPage'
import { TermsAndConditionsPage } from './pages/legal/TermsAndConditionsPage'
import { RequireAuth } from './components/common/RequireAuth'

export const App: React.FC = () => {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
      <Route path="/terms-and-conditions" element={<TermsAndConditionsPage />} />

      {/* Main SaaS Dashboard */}
      <Route
        path="/dashboard"
        element={
          <RequireAuth>
            <DashboardLayout />
          </RequireAuth>
        }
      >
        <Route index element={<OverviewPage />} />
        <Route path="resume-analyzer" element={<ResumeAnalyzerPage />} />
        <Route path="jobs" element={<FindJobsPage />} />
        <Route path="job-matching" element={<JobMatchingPage />} />
        <Route path="applications" element={<ApplicationsPage />} />
        <Route path="interviews" element={<InterviewsPage />} />
        <Route path="cover-letters" element={<CoverLettersPage />} />
        <Route path="analytics" element={<CareerAnalyticsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="profile" element={<UserProfilePage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
