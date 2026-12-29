import React, { useEffect } from 'react'
import { LegalDocumentLayout, LegalSection } from '../../components/legal/LegalDocumentLayout'

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'introduction',
    title: '1. Introduction and Platform Description',
    content: (
      <>
        <p>
          Nexora AI (&ldquo;Platform&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;) is an independently
          operated web-based career management platform operated by <strong className="text-white">Rishabh</strong> (an
          individual operator). Nexora AI provides resume parsing, Applicant Tracking System (ATS)
          compatibility scoring, job discovery, job matching, job application tracking, and
          AI-assisted cover letter and interview preparation tools.
        </p>
        <p>
          This Privacy Policy explains what personal data Nexora AI actually collects, how it is
          stored and processed, when data is transmitted to external services, and how you can
          exercise your rights. It is drafted with reference to applicable Indian law, including
          the <strong className="text-white">Information Technology Act, 2000</strong> (and
          applicable rules thereunder) and the phased commencement of India&rsquo;s{' '}
          <strong className="text-white">Digital Personal Data Protection Act, 2023 (DPDPA)</strong>{' '}
          and <strong className="text-white">Digital Personal Data Protection Rules, 2025</strong>{' '}
          (notified via G.S.R. 846(E)).
        </p>
      </>
    ),
  },
  {
    id: 'information-collected',
    title: '2. Information We Collect',
    content: (
      <>
        <p>Based on the implemented features and PostgreSQL database schema of Nexora AI, we collect:</p>
        <ul className="list-disc list-inside space-y-1.5 text-slate-300">
          <li>
            <strong className="text-white">Account &amp; Legal Acceptance Details:</strong> Full name,
            normalized email address, salted PBKDF2-HMAC-SHA256 password hash (plain-text passwords
            are never stored), account active flag, timestamps, and timestamps/version of your Terms
            &amp; Conditions acceptance and Privacy Policy acknowledgement.
          </li>
          <li>
            <strong className="text-white">Profile &amp; Settings Information:</strong> Professional
            headline, location, bio, open-to-work status, skills, work experience, education
            entries, target minimum salary, target seniority, remote-only preference, and
            notification preferences.
          </li>
          <li>
            <strong className="text-white">Uploaded Resumes &amp; Extracted Content:</strong>{' '}
            Uploaded resume filename, file type, file size, binary file content stored in
            PostgreSQL, extracted plain text, detected and user-edited skills, inferred experience
            years/level, ATS compatibility scores, category sub-scores, matched keywords, detected
            and missing sections, quantified bullet counts, and improvement suggestions.
          </li>
          <li>
            <strong className="text-white">Job Listings, Bookmarks &amp; Applications:</strong>{' '}
            Manually created job listings, synced public job listings, saved job bookmarks, job
            application records (company, job title, location, status, application/follow-up/interview
            dates, job URL, notes), and notification read states.
          </li>
          <li>
            <strong className="text-white">User Prompts &amp; AI Outputs:</strong> When you
            explicitly trigger Cover Letter or Interview Preparation generation, compacted excerpts of
            your resume text, skills, and selected job details are sent to Google Gemini, and the
            generated cover letters or interview Q&amp;A sessions are saved in your account.
          </li>
          <li>
            <strong className="text-white">Authentication Cookies &amp; Server Logs:</strong> An
            HttpOnly authentication cookie (<code className="font-mono text-cyan-300">access_token</code>)
            for session persistence, request correlation headers (
            <code className="font-mono text-cyan-300">X-Request-ID</code>,{' '}
            <code className="font-mono text-cyan-300">X-Process-Time-Ms</code>), and standard server
            request logs (HTTP method, path, status code, duration, and AI provider call latency).
            Nexora AI does not include Google Analytics, Sentry, or third-party advertising trackers
            in its frontend or backend dependencies.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'how-collected',
    title: '3. How Information Is Collected',
    content: (
      <p>
        We collect information directly from you when you register an account, edit your profile
        or preferences, upload a resume, create or bookmark job listings, track job applications,
        or request AI-assisted Cover Letter or Interview Preparation generation. Authentication
        cookies and technical server logs are generated automatically when your browser communicates
        with our FastAPI backend.
      </p>
    ),
  },
  {
    id: 'why-collected',
    title: '4. Why Information Is Collected and How It Is Used',
    content: (
      <ul className="list-disc list-inside space-y-1.5">
        <li>To authenticate your account and isolate your personal workspace from other users.</li>
        <li>To parse resumes, calculate deterministic ATS compatibility scores, and generate downloadable ATS PDF reports.</li>
        <li>To compare your extracted or edited skills against job listings and rank job matches.</li>
        <li>To persist your saved jobs, application pipeline, interview reminders, and skill-gap insights.</li>
        <li>To generate job-specific cover letters and interview preparation drafts when you explicitly request them.</li>
        <li>To enforce rate limits, per-user AI cooldowns, security protections, and operational diagnostics.</li>
      </ul>
    ),
  },
  {
    id: 'resume-storage',
    title: '5. Resume Storage, Processing, Access, and Deletion',
    content: (
      <>
        <p>
          Resumes are uploaded to our FastAPI backend server (not processed solely on your local
          device). The backend validates file extension, MIME type, and file size (maximum{' '}
          <strong className="text-white">10 MB</strong> for <code className="font-mono text-cyan-300">PDF</code>,{' '}
          <code className="font-mono text-cyan-300">DOCX</code>, and{' '}
          <code className="font-mono text-cyan-300">TXT</code> files), extracts text on the server,
          and stores the resume binary file and extracted data in PostgreSQL linked to your{' '}
          <code className="font-mono text-cyan-300">user_id</code>. Uploading a new resume replaces
          your previous stored resume and updates your analysis.
        </p>
        <p>
          Access to your stored resume, ATS analysis, and match results is restricted to your
          authenticated session. Self-service one-click account or resume deletion is not currently
          implemented in the dashboard UI; you may request deletion by emailing{' '}
          <a href="mailto:r0809527@gmail.com" className="text-cyan-400 hover:text-cyan-300 underline">
            r0809527@gmail.com
          </a>{' '}
          as explained in Section 10.
        </p>
      </>
    ),
  },
  {
    id: 'ats-ai-processing',
    title: '6. ATS Analysis and AI-Powered Processing',
    content: (
      <>
        <p>
          <strong className="text-white">Internal Deterministic Processing:</strong> Resume text
          extraction, skill extraction, ATS compatibility scoring, and job match scoring run
          internally on the Nexora AI backend using rule-based and local NLP logic without calling
          external LLM APIs.
        </p>
        <p>
          <strong className="text-white">External AI Processing (Google Gemini):</strong> Only when
          you explicitly request a Cover Letter or Interview Preparation session does Nexora AI
          transmit compacted excerpts of your resume text, skills, detected experience level, and the
          selected job&rsquo;s title, company, location, requirements, and description to the{' '}
          <strong className="text-white">Google Gemini API</strong>.
        </p>
      </>
    ),
  },
  {
    id: 'third-party-providers',
    title: '7. Third-Party AI Provider, Job APIs, and Hosting',
    content: (
      <>
        <p>Nexora AI relies on the following external services:</p>
        <ul className="list-disc list-inside space-y-1.5">
          <li>
            <strong className="text-white">Google Gemini API (Sole Active External AI Provider):</strong>{' '}
            Used via <code className="font-mono text-cyan-300">generativelanguage.googleapis.com</code>{' '}
            for Cover Letter and Interview Preparation generation. Once transmitted, submitted content
            is also governed by Google&rsquo;s API terms and privacy practices. Depending on the
            applicable Google API tier (such as free-tier vs. paid commercial API terms), Google may
            log, retain, or process submitted prompts in accordance with its own policies; Nexora AI
            does not promise that Google never retains or uses submitted API data.
          </li>
          <li>
            <strong className="text-white">Public Job Board APIs (Remotive &amp; Arbeitnow):</strong>{' '}
            When job sync is triggered, Nexora AI sends job-search query parameters to public job
            APIs (<strong className="text-white">Remotive</strong> and{' '}
            <strong className="text-white">Arbeitnow</strong>) to fetch public job listings. Your
            personal profile, email, and resume data are <strong className="text-white">not</strong>{' '}
            sent to these job APIs.
          </li>
          <li>
            <strong className="text-white">Cloud Hosting (Vercel &amp; Render):</strong> Frontend
            assets are hosted on <strong className="text-white">Vercel</strong>, and the backend API
            and PostgreSQL database are hosted on <strong className="text-white">Render</strong>.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'data-sharing',
    title: '8. Data Sharing and Disclosure',
    content: (
      <p>
        Nexora AI does not sell personal data and does not share your resume or profile with
        recruiters or employers as a platform feature. Information is disclosed only: (a) to the
        Google Gemini API when you explicitly trigger Cover Letter or Interview Preparation
        generation, (b) to our hosting providers (Vercel and Render) as necessary to operate the
        service, or (c) where required by applicable law, court order, or lawful government request.
      </p>
    ),
  },
  {
    id: 'retention',
    title: '9. Data Retention and Deletion Procedures',
    content: (
      <p>
        Your account, profile, resume, application records, and generated AI outputs are retained for
        as long as your account remains active. You can edit your profile/settings or delete
        individual applications, saved job bookmarks, cover letters, and interview preparation
        sessions directly in the dashboard. Upon a verified deletion request, we delete your user
        account in PostgreSQL, which cascades to delete all user-owned tables (profiles, settings,
        resumes, ATS analyses, job match results, applications, saved jobs, cover letters,
        interview prep sessions, and notification read records), while any shared job listings you
        created have their creator reference anonymized (<code className="font-mono text-cyan-300">SET NULL</code>).
      </p>
    ),
  },
  {
    id: 'account-deletion',
    title: '10. Account and Resume Deletion Requests',
    content: (
      <>
        <p>
          To request deletion of your Nexora AI account, uploaded resume, and associated personal
          data, email{' '}
          <a href="mailto:r0809527@gmail.com" className="text-cyan-400 hover:text-cyan-300 underline">
            r0809527@gmail.com
          </a>{' '}
          from your registered email address with the subject line{' '}
          <strong className="text-white">&ldquo;Nexora AI Data Deletion Request&rdquo;</strong>.
        </p>
        <p>
          The operator will verify that the request originates from your registered account email and
          process verified deletion requests within a reasonable timeframe (typically within 15
          days), subject to any retention required by applicable law. Please note that deleting your
          data from Nexora AI&rsquo;s PostgreSQL database does not delete data already transmitted to
          and processed by Google Gemini under Google&rsquo;s own retention policies.
        </p>
      </>
    ),
  },
  {
    id: 'security-measures',
    title: '11. Data Security Measures',
    content: (
      <ul className="list-disc list-inside space-y-1.5">
        <li>
          Passwords are hashed using salted PBKDF2-HMAC-SHA256 with{' '}
          <strong className="text-white">200,000 iterations</strong>.
        </li>
        <li>
          Sessions use signed HS256 JWTs stored in HttpOnly{' '}
          <code className="font-mono text-cyan-300">access_token</code> cookies (24-hour expiry),
          with <code className="font-mono text-cyan-300">Secure</code> and{' '}
          <code className="font-mono text-cyan-300">SameSite=None</code> in production HTTPS.
        </li>
        <li>
          API protections include explicit CORS origin allowlisting, security headers (
          <code className="font-mono text-cyan-300">X-Content-Type-Options</code>,{' '}
          <code className="font-mono text-cyan-300">X-Frame-Options</code>,{' '}
          <code className="font-mono text-cyan-300">X-XSS-Protection</code>,{' '}
          <code className="font-mono text-cyan-300">Referrer-Policy</code>,{' '}
          <code className="font-mono text-cyan-300">Permissions-Policy</code>), and environment-based
          secret management (API keys are never sent to the frontend or printed in logs).
        </li>
        <li>
          While reasonable technical safeguards are implemented, no internet service is completely
          secure, and Nexora AI does not represent that all database columns are individually
          encrypted at rest beyond infrastructure defaults.
        </li>
      </ul>
    ),
  },
  {
    id: 'cookies',
    title: '12. Cookies and Authentication Sessions',
    content: (
      <p>
        Nexora AI sets a strictly necessary authentication cookie named{' '}
        <code className="font-mono text-cyan-300">access_token</code> (HttpOnly, 24-hour expiry)
        to authenticate your requests and keep you signed in across refreshes. In production, because
        the frontend (Vercel) and backend (Render) run on different origins, the cookie uses{' '}
        <code className="font-mono text-cyan-300">Secure</code> and{' '}
        <code className="font-mono text-cyan-300">SameSite=None</code>. Nexora AI does not set
        advertising or analytics tracking cookies.
      </p>
    ),
  },
  {
    id: 'international-processing',
    title: '13. International Data Processing',
    content: (
      <p>
        Depending on the infrastructure and routing of our cloud hosting providers (Vercel and
        Render) and the Google Gemini API, your data may be processed on servers located outside
        India. Nexora AI does not guarantee a specific country of storage or processing. Where
        applicable law requires specific notice or consent for a particular processing activity or
        cross-border transfer, continued use alone is not relied upon as a substitute for that
        legal requirement.
      </p>
    ),
  },
  {
    id: 'childrens-privacy',
    title: '14. Age Restriction (18+)',
    content: (
      <p>
        Nexora AI is intended solely for individuals who are at least{' '}
        <strong className="text-white">18 years of age</strong>. We do not knowingly collect
        personal data from anyone under 18. If you believe a person under 18 has registered an
        account, please email{' '}
        <a href="mailto:r0809527@gmail.com" className="text-cyan-400 hover:text-cyan-300 underline">
          r0809527@gmail.com
        </a>{' '}
        so the account can be removed.
      </p>
    ),
  },
  {
    id: 'user-rights',
    title: '15. Indian Data Protection Law & Your Rights',
    content: (
      <>
        <p>
          India&rsquo;s <strong className="text-white">Digital Personal Data Protection Act, 2023 (DPDPA)</strong>{' '}
          and <strong className="text-white">DPDP Rules, 2025</strong> (G.S.R. 846(E)) follow a
          phased commencement schedule: institutional provisions establishing the Data Protection
          Board of India commenced on November 13, 2025 (Phase 1) and Consent Manager registration
          provisions on November 13, 2026 (Phase 2), while core Data Fiduciary obligations and
          statutory Data Principal rights (Sections 3–4, 8, and 11–15) are scheduled to commence on{' '}
          <strong className="text-white">May 13, 2027</strong> (Phase 3). Until those provisions
          commence, applicable provisions of the Information Technology Act, 2000 and rules
          thereunder apply, and Nexora AI does not claim formal DPDPA certification.
        </p>
        <p>Today, you may exercise the following controls and requests:</p>
        <ul className="list-disc list-inside space-y-1.5">
          <li>Access and view your stored profile, resume analysis, applications, and AI outputs in the dashboard.</li>
          <li>Correct or update your profile, skills, preferences, and application records.</li>
          <li>Decline optional AI generation features (Cover Letters and Interview Prep) while continuing to use local ATS scoring and job tracking.</li>
          <li>Request account and data deletion or submit a privacy grievance via <a href="mailto:r0809527@gmail.com" className="text-cyan-400 hover:text-cyan-300 underline">r0809527@gmail.com</a>.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'policy-changes',
    title: '16. Changes to This Privacy Policy',
    content: (
      <p>
        We may update this Privacy Policy from time to time. Any updates will be published on this
        page with a revised &ldquo;Last Updated&rdquo; date and version identifier. Where material
        changes require renewed acceptance or acknowledgement, we will prompt you in the application
        rather than treating passive browsing alone as acceptance.
      </p>
    ),
  },
  {
    id: 'contact',
    title: '17. Contact Information and Grievance Redressal',
    content: (
      <div className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-1.5 text-xs">
        <p>
          <strong className="text-white">Platform Operator:</strong> Rishabh (Individual Operator)
        </p>
        <p>
          <strong className="text-white">Privacy &amp; Support Email:</strong>{' '}
          <a href="mailto:r0809527@gmail.com" className="text-cyan-400 hover:text-cyan-300 underline">
            r0809527@gmail.com
          </a>
        </p>
        <p>
          <strong className="text-white">Grievance Contact:</strong> Rishabh (Individual Operator —{' '}
          <a href="mailto:r0809527@gmail.com" className="text-cyan-400 hover:text-cyan-300 underline">
            r0809527@gmail.com
          </a>
          )
        </p>
      </div>
    ),
  },
]

export const PrivacyPolicyPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Privacy Policy – Nexora AI'
  }, [])

  return (
    <LegalDocumentLayout
      title="Privacy Policy"
      subtitle="How Nexora AI collects, stores, processes, and protects your account, resume, job search, and AI-assisted career data."
      lastUpdated="December 28, 2026"
      version="2026-12-28"
      documentType="privacy"
      sections={PRIVACY_SECTIONS}
    />
  )
}
