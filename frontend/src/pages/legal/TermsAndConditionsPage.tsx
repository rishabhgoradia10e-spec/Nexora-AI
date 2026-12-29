import React, { useEffect } from 'react'
import { LegalDocumentLayout, LegalSection } from '../../components/legal/LegalDocumentLayout'

const TERMS_SECTIONS: LegalSection[] = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    content: (
      <p>
        By accessing or using Nexora AI, or by affirmatively accepting these Terms &amp; Conditions
        (&ldquo;Terms&rdquo;) and acknowledging our Privacy Policy during registration, you agree to
        be bound by these Terms. If you do not agree, do not register for or use the Platform.
      </p>
    ),
  },
  {
    id: 'platform-eligibility',
    title: '2. Platform Description and Eligibility',
    content: (
      <>
        <p>
          Nexora AI is an independently operated career management and productivity tool operated by{' '}
          <strong className="text-white">Rishabh</strong> (an individual operator). It provides
          resume parsing, ATS compatibility scoring, job discovery, job matching, application
          tracking, and AI-assisted cover letter and interview preparation drafts.
        </p>
        <p>
          You must be at least <strong className="text-white">18 years of age</strong> and legally
          capable of entering into a binding contract under applicable law (including the Indian
          Contract Act, 1872) to register and use Nexora AI.
        </p>
      </>
    ),
  },
  {
    id: 'account-security',
    title: '3. Account Registration and Security',
    content: (
      <p>
        You agree to provide accurate registration information and safeguard your account password.
        You are responsible for activity occurring under your account. Notify us immediately at{' '}
        <a href="mailto:r0809527@gmail.com" className="text-cyan-400 hover:text-cyan-300 underline">
          r0809527@gmail.com
        </a>{' '}
        if you suspect unauthorized access.
      </p>
    ),
  },
  {
    id: 'user-responsibilities',
    title: '4. User Responsibilities',
    content: (
      <p>
        You are solely responsible for the accuracy, truthfulness, legality, and authorization of
        all resumes, skills, employment history, job entries, notes, and applications you upload or
        manage on Nexora AI.
      </p>
    ),
  },
  {
    id: 'prohibited-use',
    title: '5. Acceptable and Prohibited Use',
    content: (
      <ul className="list-disc list-inside space-y-1.5">
        <li>Do not upload malware, executable payloads, or files exceeding the 10 MB limit.</li>
        <li>Do not attempt to bypass authentication, per-user AI cooldowns, rate limits, or user-isolation controls.</li>
        <li>Do not scrape, overload, reverse-engineer, or disrupt Nexora AI or upstream public APIs.</li>
        <li>Do not use the Platform to fabricate credentials, impersonate others, or violate any applicable law.</li>
      </ul>
    ),
  },
  {
    id: 'user-content',
    title: '6. Resume Uploads and Ownership of User Content',
    content: (
      <p>
        You retain full ownership of your uploaded resumes, profile details, and career records.
        Nexora AI claims no ownership over your resumes. You grant Nexora AI only the limited
        permission needed to store, parse, analyze, and—when you explicitly trigger Cover Letter or
        Interview Preparation generation—transmit relevant excerpts to the Google Gemini API solely
        to provide the requested features to you.
      </p>
    ),
  },
  {
    id: 'ats-ai-content',
    title: '7. ATS Scores, Resume Analysis, and AI-Generated Content',
    content: (
      <p>
        ATS compatibility scores and job match percentages are heuristic estimates computed by
        Nexora AI&rsquo;s own evaluation rules. Employers use varied ATS software and hiring
        criteria; a high score on Nexora AI does not guarantee compatibility with any specific
        employer&rsquo;s ATS or shortlisting outcome.
      </p>
    ),
  },
  {
    id: 'ai-accuracy',
    title: '8. AI Output Accuracy Limitations',
    content: (
      <p>
        AI-generated cover letters and interview preparation answers are generated via the Google
        Gemini API and may contain errors, omissions, or wording that does not accurately reflect
        your experience. AI outputs are informational drafts only and do not constitute
        professional career, HR, or legal advice.
      </p>
    ),
  },
  {
    id: 'job-listings',
    title: '9. Job Listings and External Job Data',
    content: (
      <p>
        External job listings synced into Nexora AI are retrieved from public third-party APIs
        (Remotive and Arbeitnow) or entered manually by users. Job postings may become outdated,
        filled, or inaccurate; you must independently verify all job details, compensation, and
        terms directly with the relevant employer or source platform.
      </p>
    ),
  },
  {
    id: 'no-guarantee',
    title: '10. No Guarantee of Employment or Job Placement',
    content: (
      <p>
        <strong className="text-white">
          Nexora AI is a career management and assistance tool — it is NOT a recruitment agency,
          staffing firm, employer, or job placement service.
        </strong>{' '}
        We make no guarantee of interviews, job offers, salary outcomes, recruitment results, or
        employment.
      </p>
    ),
  },
  {
    id: 'user-verification',
    title: '11. User Responsibility for Verifying AI Output',
    content: (
      <p>
        You must carefully review, fact-check, and edit all AI-generated cover letters, resume
        suggestions, and interview preparation answers before submitting them to any employer or
        relying on them in an interview.
      </p>
    ),
  },
  {
    id: 'third-party-sites',
    title: '12. Third-Party Websites and Services',
    content: (
      <p>
        Nexora AI integrates with the Google Gemini API and public job APIs (Remotive and Arbeitnow)
        and may display external application or documentation links. We do not control and are not
        responsible for the content, availability, or practices of third-party websites or
        services.
      </p>
    ),
  },
  {
    id: 'intellectual-property',
    title: '13. Intellectual Property and Platform Ownership',
    content: (
      <p>
        Excluding your user content and third-party public job data, all Nexora AI software, UI
        design, branding, logos, and scoring logic remain the intellectual property of Rishabh
        (Platform Operator).
      </p>
    ),
  },
  {
    id: 'availability',
    title: '14. Service Availability, Maintenance, and Interruptions',
    content: (
      <p>
        Nexora AI is provided without any uptime guarantee. Cloud hosting cold starts, scheduled
        maintenance, upstream Google Gemini quota or rate limits, and third-party API outages may
        cause delays or temporary service interruptions.
      </p>
    ),
  },
  {
    id: 'termination',
    title: '15. Account Suspension and Termination',
    content: (
      <p>
        We may suspend or terminate access if we reasonably believe you have violated these Terms,
        abused API endpoints, or posed a security risk to Nexora AI or other users.
      </p>
    ),
  },
  {
    id: 'deletion-closure',
    title: '16. Data Deletion and Account Closure',
    content: (
      <p>
        Self-service account deletion is not currently available in the dashboard UI. To request
        account closure and deletion of your stored resume and career data, email{' '}
        <a href="mailto:r0809527@gmail.com" className="text-cyan-400 hover:text-cyan-300 underline">
          r0809527@gmail.com
        </a>{' '}
        from your registered email address with the subject &ldquo;Nexora AI Data Deletion
        Request&rdquo;, in accordance with Section 10 of our Privacy Policy.
      </p>
    ),
  },
  {
    id: 'disclaimers',
    title: '17. Disclaimer of Warranties',
    content: (
      <p>
        To the maximum extent permitted by applicable law, Nexora AI is provided &ldquo;AS IS&rdquo;
        and &ldquo;AS AVAILABLE&rdquo; without warranties of any kind, whether express, implied, or
        statutory, including merchantability, fitness for a particular purpose, accuracy, or
        non-infringement.
      </p>
    ),
  },
  {
    id: 'liability',
    title: '18. Limitation of Liability',
    content: (
      <p>
        To the fullest extent permitted by applicable law, Rishabh (as individual operator of
        Nexora AI) shall not be liable for any indirect, incidental, consequential, special, or
        punitive damages, or any loss of employment opportunity, data, or profits arising from your
        use of the Platform or reliance on AI-generated outputs. Nothing in these Terms excludes
        liability that cannot lawfully be excluded under applicable Indian law.
      </p>
    ),
  },
  {
    id: 'indemnification',
    title: '19. Indemnification',
    content: (
      <p>
        To the extent permitted by applicable law, you agree to indemnify and hold harmless the
        Platform operator from third-party claims arising out of your misuse of Nexora AI, your
        uploaded content, or your breach of these Terms.
      </p>
    ),
  },
  {
    id: 'changes',
    title: '20. Changes to Services and Terms',
    content: (
      <p>
        We may update these Terms or modify Platform features from time to time. When material
        changes are made, we will update the version and date on this page and prompt existing
        users for renewed acceptance where required before continued use of protected features.
      </p>
    ),
  },
  {
    id: 'governing-law',
    title: '21. Governing Law and Jurisdiction',
    content: (
      <p>
        These Terms are governed by the laws of India. Subject to any mandatory consumer protection
        or statutory rights that cannot be waived under applicable law, disputes arising out of or
        in connection with these Terms shall be subject to the jurisdiction of the courts in{' '}
        <strong className="text-white">Mumbai, Maharashtra, India</strong>.
      </p>
    ),
  },
  {
    id: 'contact',
    title: '22. Contact Information',
    content: (
      <div className="p-4 rounded-xl bg-[#070B14] border border-[#1E2D4A] space-y-1.5 text-xs">
        <p>
          <strong className="text-white">Operator:</strong> Rishabh (Individual Operator)
        </p>
        <p>
          <strong className="text-white">Support &amp; Grievance Email:</strong>{' '}
          <a href="mailto:r0809527@gmail.com" className="text-cyan-400 hover:text-cyan-300 underline">
            r0809527@gmail.com
          </a>
        </p>
      </div>
    ),
  },
]

export const TermsAndConditionsPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Terms & Conditions – Nexora AI'
  }, [])

  return (
    <LegalDocumentLayout
      title="Terms & Conditions"
      subtitle="Terms governing your access to and use of Nexora AI’s resume analysis, job discovery, application tracking, and AI career tools."
      lastUpdated="December 28, 2026"
      version="2026-12-28"
      documentType="terms"
      sections={TERMS_SECTIONS}
    />
  )
}
