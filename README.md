# Nexora AI &mdash; Enterprise Career Management Platform

Nexora AI is an enterprise-grade, full-stack AI-powered Career Management Platform designed to orchestrate career trajectories, intelligent resume matching, AI mock interviews, job market intelligence, and automated application tracking.

This repository contains both the **Phase 1: Project Foundation** baseline (FastAPI + PostgreSQL + SQLAlchemy 2.0) and the **Phase 2: Modern SaaS Dashboard & Platform UI** (React 18 + TypeScript + Vite + Tailwind CSS).

---

## 🎨 Design Direction (Phase 2 UI)

- **Deep Blue Canvas**: `#0B1220` primary canvas background.
- **Card & Elevated Surfaces**: `#0F182A` surface cards, `#142038` hover states, with `#1A2946` borders.
- **Cyan Primary Accents**: `#06B6D4` (`primary`), with soft glows (`box-shadow: 0 0 25px -4px rgba(6, 182, 212, 0.25)`).
- **Light Blue Interactive Highlights**: `#38BDF8` (`sky-400`), `#22D3EE` (`cyan-light`) for active badges, vectors, and interactive controls.
- **Typography & Accessibility**: Clean hierarchy with high-contrast text (`slate-100`, `slate-300`), responsive grids, and touch-friendly controls.

---

## 🏗️ Technology Stack

| Component | Technology | Version / Standard |
| :--- | :--- | :--- |
| **Frontend Framework** | React 18 with TypeScript | Vite 5.x |
| **Routing** | React Router DOM | v6.x |
| **Frontend Styling** | Tailwind CSS with PostCSS | Tailwind 3.4.x |
| **Icons & UI** | Lucide React | Modern SVG |
| **Backend Framework** | Python & FastAPI | FastAPI 0.115+ / ASGI |
| **Database** | PostgreSQL | PostgreSQL 15+ |
| **ORM & Pooling** | SQLAlchemy 2.0 | `psycopg` v3 Driver |
| **Data Validation** | Pydantic v2 & Pydantic-Settings | Type-safe environment validation |
| **Observability** | Structured Python Logging & Starlette Middleware | Request-ID tracing & Security headers |

---

## 📁 Project Structure

```
CareerPilot-AI/
├── .env.example                  # Root environment reference
├── .gitignore                    # Comprehensive Git ignore rules
├── README.md                     # Installation, architecture & run guide
│
├── backend/                      # Python FastAPI application
│   ├── .env                      # Active backend environment
│   ├── .env.example              # Backend environment template
│   ├── requirements.txt          # Python dependencies
│   ├── tests/                    # Backend test suite (4/4 passing)
│   │   ├── __init__.py
│   │   └── test_health.py        # Automated test for health check
│   └── app/
│       ├── __init__.py
│       ├── main.py               # FastAPI factory, lifespan, middleware & routes
│       ├── core/                 # Core cross-cutting concerns (config, logging, security, exceptions)
│       ├── database/             # SQLAlchemy 2.0 connection engine, pooling & health probe
│       ├── models/               # SQLAlchemy ORM database models & mixins
│       ├── schemas/              # Pydantic v2 schemas & DTOs
│       ├── services/             # Domain business logic layer
│       ├── api/v1/               # Versioned API controllers (/api/v1/health)
│       ├── ai/                   # AI & LLM foundational interfaces
│       └── integrations/         # External third-party integrations
│
└── frontend/                     # React + TypeScript + Vite application
    ├── .env                      # Active frontend environment
    ├── .env.example              # Frontend environment template
    ├── index.html                # HTML entry point with Plus Jakarta Sans & JetBrains Mono
    ├── package.json              # NPM dependencies & scripts (react-router-dom, lucide-react)
    ├── postcss.config.js         # PostCSS configuration
    ├── tailwind.config.js        # Custom Tailwind theme: #0B1220 deep blue, #06B6D4 cyan
    ├── tsconfig.json             # Root TypeScript config
    └── src/
        ├── App.tsx               # Client routes & layout orchestration
        ├── main.tsx              # React mounting entry point with BrowserRouter & AuthProvider
        ├── index.css             # Base directives, sleek scrollbars & glassmorphism utilities
        ├── context/
        │   └── AuthContext.tsx   # Client-side candidate state with instant demo login
        ├── types/                # Strongly-typed domain models
        │   ├── health.ts         # Backend health API response types
        │   ├── user.ts           # User profile, work experience & skill types
        │   ├── job.ts            # Job listings & compatibility breakdown
        │   ├── application.ts    # Application stages & pipeline types
        │   ├── interview.ts      # Scheduled interviews & mock question types
        │   ├── analytics.ts      # Funnel & market telemetry types
        │   └── index.ts          # Centralized type exports
        ├── services/
        │   ├── api.ts            # Typed HTTP client querying /api/v1/health
        │   └── mockData.ts       # Domain dataset for jobs, pipeline, interviews & analytics
        ├── components/
        │   ├── common/           # Reusable UI components
        │   │   ├── Button.tsx    # Multi-variant button (primary, secondary, outline, ghost)
        │   │   ├── Badge.tsx     # Color-coded status badge with soft glowing dot
        │   │   ├── Card.tsx      # Deep blue surface card with hover glow
        │   │   ├── Input.tsx     # Form input with icon slots & validation states
        │   │   ├── StatCard.tsx  # Telemetry KPI metric card with trends
        │   │   ├── Modal.tsx     # Accessible modal dialog with backdrop blur
        │   │   └── HealthIndicator.tsx # Live API & PostgreSQL status pill
        │   ├── layout/
        │   │   ├── Navbar.tsx    # Public landing header
        │   │   └── Footer.tsx    # Public footer with architecture tags
        │   └── dashboard/
        │       ├── Sidebar.tsx   # Collapsible & responsive sidebar with 8 navigation tabs
        │       └── TopHeader.tsx # Header with breadcrumbs, search, notifications & health
        └── pages/
            ├── LandingPage.tsx   # SaaS landing page with value props & live API indicator
            ├── auth/
            │   ├── LoginPage.tsx # Candidate login with quick demo credentials
            │   └── RegisterPage.tsx # Candidate registration & onboarding
            ├── dashboard/
            │   ├── DashboardLayout.tsx      # Main layout combining Sidebar + TopHeader
            │   ├── OverviewPage.tsx         # Executive KPI dashboard & recent alerts
            │   ├── ResumeAnalyzerPage.tsx   # ATS score meter & AI bullet-point enhancer
            │   ├── FindJobsPage.tsx         # Job search with workplace filters & detail modal
            │   ├── JobMatchingPage.tsx      # Compatibility vectors & skill gap radar
            │   ├── ApplicationsPage.tsx     # 5-stage Kanban application pipeline board
            │   ├── InterviewsPage.tsx       # Upcoming rounds & AI Mock Interview Studio
            │   ├── CareerAnalyticsPage.tsx  # Application conversion funnel & salary index
            │   └── SettingsPage.tsx         # Candidate preferences & system telemetry
            └── profile/
                └── UserProfilePage.tsx      # Profile, work history & in-memory editor
```

---

## 🧭 Dashboard Navigation Routes

| Navigation Item | Route | Module Overview |
| :--- | :--- | :--- |
| **Overview** | `/dashboard` | Executive KPI cards (Readiness score, active applications, upcoming rounds), priority alerts, and recent pipeline activity. |
| **Resume Analyzer** | `/dashboard/resume-analyzer` | ATS score breakdown (0-100), dimension meters, and AI bullet-point enhancer with Before vs. After suggestions. |
| **Find Jobs** | `/dashboard/jobs` | Curated job listings with search, workplace filters (Remote/Hybrid/Onsite), match scores, and 1-click apply. |
| **AI Job Matching** | `/dashboard/job-matching` | Semantic vector compatibility rating, skill overlaps, and identified fast-track gaps. |
| **Applications** | `/dashboard/applications` | Interactive 5-stage Kanban board (Saved &rarr; Applied &rarr; Screening &rarr; Interview &rarr; Offer) with status advancing. |
| **Interviews** | `/dashboard/interviews` | Scheduled interview calendar with meeting links, and the **AI Mock Interview Studio** with question evaluator. |
| **Career Analytics** | `/dashboard/analytics` | Application conversion funnel telemetry, response velocity tracking, and high-demand skill salary index. |
| **Settings** | `/dashboard/settings` | Notification thresholds, minimum salary filter, remote-only prioritization, and server telemetry. |
| **Candidate Profile** | `/dashboard/profile` | Candidate headline, work experience timeline, verified skills, and in-place profile editor. |

---

## 🚀 Running the Platform

### Terminal 1 — Backend (FastAPI + PostgreSQL):
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```
- API Documentation: [http://localhost:8000/api/v1/docs](http://localhost:8000/api/v1/docs)
- Health Check: [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health)

### Terminal 2 — Frontend (React 18 + Vite):
```powershell
cd frontend
npm run dev
```
- Web Application: [http://localhost:5173](http://localhost:5173)
- Test Production Build: `npm run build`
