import React, { useEffect } from 'react'
import { LegalDocumentLayout, LegalSection } from '../../components/legal/LegalDocumentLayout'

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'introduction',
    title: '1. Introduction and Platform Description',
    content: (
      <>
        <p>
          Nexora AI (&ldquo;Platform&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;) is a web-based career management
          application offering resume parsing, Applicant Tracking System (ATS) compatibility scoring,
          job discovery, job matching, application tracking, and optional AI-assisted cover letter
          and interview preparation tools.
        </p>
        <p>
          This Privacy Policy describes how personal data is collected, stored, processed, shared,
          and protected when you visit or create an account on Nexora AI. It is drafted to align
          with transparent data practices and principles under applicable Indian law, including the{' '}
          <strong className="text-white">Digital Personal Data Protection Act, 2023 (DPDPA)</strong>,
          as and when its provisions and rules are brought into force.
        </p>
      </>
    ),
  },
  {
    id: 'information-collected',
    title: '2. Information We Collect',
    content: (
      <>
        <p>Based on the features implemented in Nexora AI, we collect the following categories of data:</p>
        <ul className="list-disc list-inside space-y-1.5 text-slate-300">
          <li>
            <strong className="text-white">Account &amp; Consent Details:</strong> Full name, email
            address, securely hashed password (PBKDF2-HMAC-SHA256; plain-text passwords are never
            stored), account active status, timestamps, and timestamps/version of your acceptance of
            these legal terms.
          </li>
          <li>
            <strong className="text-white">Profile &amp; Settings Data:</strong> Professional
            headline, location, executive bio, open-to-work status, skills, work experience,
            education history, target minimum salary, target seniority, remote preference, and
            notification preferences.
          </li>
          <li>
            <strong className="text-white">Uploaded Resumes &amp; Extracted Content:</strong>{' '}
            Resume files you upload (PDF, DOCX, or TXT up to 10 MB), binary file contents stored in
            PostgreSQL, extracted plain text, detected and user-edited skills, inferred experience
            level/years, ATS scores, category breakdowns, keyword matches, and improvement
            suggestions.
          </li>
          <li>
            <strong className="text-white">Job Search, Bookmarks &amp; Applications:</strong>{' '}
            Manually created job listings, synced public job listings, saved job bookmarks, job
            application records (company, job title, location, status, dates, job URL, follow-up
            notes), and notification read status.
          </li>
          <li>
            <strong className="text-white">User Prompts &amp; AI Outputs:</strong> When you request
            a cover letter or interview preparation session, your resume text/skills and selected job
            details are used to construct a prompt, and the resulting cover letters or interview Q&amp;A
            sessions are stored in your account.
          </li>
          <li>
            <strong className="text-white">Technical &amp; Session Data:</strong> An HttpOnly
            authentication cookie (<code className="font-mono text-cyan-300">access_token</code>),
            request correlation headers (<code className="font-mono text-cyan-300">X-Request-ID</code>,{' '}
            <code className="font-mono text-cyan-300">X-Process-Time-Ms</code>), and standard server
            logs (HTTP method, path, status code, latency, and AI provider call duration). Nexora AI
            does <strong className="text-white">not</strong> use Google Analytics, Sentry, or
            third-party advertising trackers.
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
        or preferences, upload a resume, add or bookmark job listings, track job applications, or
        trigger AI generation tools. Technical session cookies and request logs are generated
        automatically by our FastAPI backend when your browser communicates with the API.
      </p>
    ),
  },
  {
    id: 'why-collected',
    title: '4. Why Information Is Collected and How It Is Used',
    content: (
      <ul className="list-disc list-inside space-y-1.5">
        <li>To authenticate your account and isolate your personal workspace from other users.</li>
        <li>To parse resumes, compute deterministic ATS compatibility scores, and export ATS PDF reports.</li>
        <li>To match your extracted or edited skills against stored job listings.</li>
        <li>To manage your saved jobs, application pipeline, interview reminders, and skill-gap insights.</li>
        <li>To generate job-specific cover letters and interview preparation sessions when you explicitly request them.</li>
        <li>To maintain service reliability, rate-limit protection, and security diagnostics.</li>
      </ul>
    ),
  },
  {
    id: 'resume-storage',
    title: '5. Resume Storage, Processing, Access, and Deletion',
    content: (
      <>
        <p>
          Uploaded resumes (PDF, DOCX, TXT) are validated for file type, MIME type, and size (max
          10 MB), parsed on our backend server, and persisted in our PostgreSQL database linked to
          your <code className="font-mono text-cyan-300">user_id</code>. Uploading a new resume
          replaces your previous resume record and triggers updated analysis.
        </p>
        <p>
          Access to your resume, extracted text, ATS analysis, and match results is strictly scoped
          to your authenticated session. At present, self-serve one-click account or resume deletion
          is not available in the dashboard UI; you may request deletion of your resume and account
          data by contacting the Privacy / Grievance Contact listed in Section 17.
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
          <strong className="text-white">Local Deterministic Processing:</strong> Resume text
          extraction, ATS compatibility scoring, skill extraction, and job match scoring are
          performed directly by Nexora AI&rsquo;s backend algorithms without sending your resume to
          external LLM APIs.
        </p>
        <p>
          <strong className="text-white">External Generative AI Processing:</strong> Only when you
          explicitly click to generate a Cover Letter or Interview Preparation session, Nexora AI
          sends compacted excerpts of your resume text, skills, and the selected job&rsquo;s
          description/requirements to the configured external AI provider to generate text or
          structured Q&amp;A.
        </p>
      </>
    ),
  },
  {
    id: 'third-party-providers',
    title: '7. Third-Party AI Providers and External Job APIs',
    content: (
      <>
        <p>Depending on server configuration, Nexora AI integrates with:</p>
        <ul className="list-disc list-inside space-y-1.5">
          <li>
            <strong className="text-white">Google Gemini API</strong> (primary configured AI
            provider, <code className="font-mono text-cyan-300">generativelanguage.googleapis.com</code>),
            and optionally <strong className="text-white">OpenAI</strong> (
            <code className="font-mono text-cyan-300">api.openai.com</code>) or{' '}
            <strong className="text-white">Anthropic</strong> (
            <code className="font-mono text-cyan-300">api.anthropic.com</code>) if fallback keys are
            configured by the operator. Once transmitted, data is also subject to the respective
            provider&rsquo;s API terms and privacy policies. Depending on the operator&rsquo;s API tier
            (such as free-tier vs. paid commercial API plans), Google or other providers may log,
            retain, or use API inputs in accordance with their own terms; Nexora AI does not control
            third-party provider retention policies.
          </li>
          <li>
            <strong className="text-white">Public Job Board APIs:</strong> When syncing external job
            listings, the backend fetches public job feeds from{' '}
            <strong className="text-white">Remotive</strong> and{' '}
            <strong className="text-white">Arbeitnow</strong> (and optionally Adzuna if configured).
            Your personal profile and resume data are <strong className="text-white">not</strong>{' '}
            sent to these job APIs.
          </li>
          <li>
            <strong className="text-white">Cloud Hosting:</strong> Frontend assets are served via{' '}
            <strong className="text-white">Vercel</strong>, and the backend API and PostgreSQL
            database are hosted on <strong className="text-white">Render</strong>.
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
        We do not sell your personal data or share your resume with recruiters, employers, or ad
        networks. Your data is disclosed only: (a) to the external AI provider you trigger via Cover
        Letter or Interview Prep generation, (b) to our cloud infrastructure providers (Vercel and
        Render) solely to host and operate the service, or (c) when required by applicable law,
        court order, or valid legal process.
      </p>
    ),
  },
  {
    id: 'retention',
    title: '9. Data Retention and Deletion Procedures',
    content: (
      <p>
        We retain your account, profile, resume, application records, and generated outputs for as
        long as your account remains active so your career workspace persists across sessions. You
        can update your profile/settings or delete individual cover letters, interview sessions,
        saved jobs, and applications directly in the dashboard. Upon a verified deletion request, we
        will delete your account and associated records (cascading across user-owned tables) within
        a reasonable timeframe, subject to any legal retention obligations.
      </p>
    ),
  },
  {
    id: 'account-deletion',
    title: '10. Account Deletion and User Data Deletion Rights',
    content: (
      <p>
        You have the right to request erasure of your personal account, uploaded resume, and
        associated career records. To submit an account or data deletion request, email{' '}
        <span className="font-mono text-amber-300">[INSERT PRIVACY / GRIEVANCE EMAIL]</span> from
        your registered email address with the subject line &ldquo;Nexora AI Data Deletion Request&rdquo;.
      </p>
    ),
  },
  {
    id: 'security-measures',
    title: '11. Data Security Measures',
    content: (
      <ul className="list-disc list-inside space-y-1.5">
        <li>Passwords are hashed using salted PBKDF2-HMAC-SHA256 (200,000 iterations).</li>
        <li>Authentication sessions use signed HS256 JWTs stored in HttpOnly cookies.</li>
        <li>HTTPS transport with <code className="font-mono text-cyan-300">Secure</code> and <code className="font-mono text-cyan-300">SameSite=None</code> cookie attributes in production, explicit CORS origin allowlisting, and security response headers (<code className="font-mono text-cyan-300">X-Content-Type-Options</code>, <code className="font-mono text-cyan-300">X-Frame-Options</code>, <code className="font-mono text-cyan-300">Referrer-Policy</code>).</li>
        <li>API keys and database credentials are stored in environment variables and never exposed to the frontend or application logs.</li>
        <li>No online system is 100% immune to risk; please use a strong, unique password for your account.</li>
      </ul>
    ),
  },
  {
    id: 'cookies',
    title: '12. Cookies and Authentication Sessions',
    content: (
      <p>
        Nexora AI uses a strictly necessary authentication cookie (
        <code className="font-mono text-cyan-300">access_token</code>, 24-hour expiration) to keep
        you signed in across page refreshes and protect API requests. We do not use advertising,
        analytics, or cross-site tracking cookies. Note that cross-origin authentication between our
        Vercel frontend and Render backend requires your browser to allow the session cookie for
        API requests.
      </p>
    ),
  },
  {
    id: 'international-processing',
    title: '13. International Data Processing',
    content: (
      <p>
        Because Nexora AI uses cloud hosting (Vercel and Render) and external AI APIs (such as
        Google Gemini, OpenAI, or Anthropic), your data may be processed on servers located outside
        India, including the United States or European data centers, depending on provider routing
        and deployment region. By using those features, you acknowledge such cross-border
        processing, subject to applicable restrictions under Indian law.
      </p>
    ),
  },
  {
    id: 'childrens-privacy',
    title: '14. Children’s Privacy',
    content: (
      <p>
        Nexora AI is intended for individuals who are at least 18 years of age (or the age of
        digital consent in their jurisdiction). We do not knowingly collect personal data from
        children under 18. If you believe a minor has registered an account, please contact us so we
        can remove the data.
      </p>
    ),
  },
  {
    id: 'user-rights',
    title: '15. Your Privacy Rights',
    content: (
      <>
        <p>Subject to applicable law (including India&rsquo;s DPDPA, 2023 when effective), you may:</p>
        <ul className="list-disc list-inside space-y-1.5">
          <li>Access and review your personal profile, resume analysis, and stored records.</li>
          <li>Correct or update inaccurate profile, skill, or application information.</li>
          <li>Withdraw consent for future optional AI processing or request account/data erasure.</li>
          <li>Register a grievance with our designated contact below.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'policy-changes',
    title: '16. Changes to This Privacy Policy',
    content: (
      <p>
        We may update this Privacy Policy from time to time to reflect changes in features,
        providers, or legal requirements. Updates will be posted on this page with a revised
        &ldquo;Last Updated&rdquo; date and version identifier.
      </p>
    ),
  },
  {
    id: 'contact',
    title: '17. Contact Information and Grievance Redressal',
    content: (
      <div className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-1.5 text-xs">
        <p>
          <strong className="text-white">Platform Operator:</strong>{' '}
          <span className="font-mono text-amber-300">[INSERT LEGAL ENTITY / OPERATOR NAME]</span>
        </p>
        <p>
          <strong className="text-white">Registered / Contact Address:</strong>{' '}
          <span className="font-mono text-amber-300">[INSERT REGISTERED ADDRESS]</span>
        </p>
        <p>
          <strong className="text-white">Privacy / Grievance Email:</strong>{' '}
          <span className="font-mono text-amber-300">[INSERT PRIVACY / GRIEVANCE EMAIL]</span>
        </p>
        <p>
          <strong className="text-white">Grievance Officer:</strong>{' '}
          <span className="font-mono text-amber-300">[INSERT GRIEVANCE OFFICER NAME]</span>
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
