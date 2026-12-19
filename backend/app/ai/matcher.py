from dataclasses import dataclass
from io import BytesIO
import re
from typing import Iterable, Optional

from docx import Document
from pypdf import PdfReader

MAX_RESUME_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

ALLOWED_MIME_BY_TYPE: dict[str, set[str]] = {
    "pdf": {"application/pdf", "application/x-pdf", "application/octet-stream"},
    "docx": {
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/octet-stream",
    },
    "txt": {"text/plain", "application/octet-stream"},
}

# Canonical skill -> list of regex aliases (case-insensitive, word-boundary safe)
SKILL_TAXONOMY: dict[str, list[str]] = {
    "Python": [r"python", r"py"],
    "TypeScript": [r"typescript", r"ts"],
    "JavaScript": [r"javascript", r"js", r"ecmascript"],
    "Java": [r"java"],
    "Go": [r"golang", r"go"],
    "Rust": [r"rust"],
    "C++": [r"c\+\+", r"cpp"],
    "C#": [r"c#", r"csharp", r"\.net"],
    "SQL": [r"sql"],
    "FastAPI": [r"fastapi"],
    "Django": [r"django"],
    "Flask": [r"flask"],
    "React": [r"react", r"reactjs", r"react\.js"],
    "Next.js": [r"next\.js", r"nextjs"],
    "Vue.js": [r"vue", r"vuejs", r"vue\.js"],
    "Angular": [r"angular"],
    "Node.js": [r"node\.js", r"nodejs", r"node"],
    "Express": [r"express\.js", r"expressjs"],
    "Tailwind CSS": [r"tailwind", r"tailwindcss", r"tailwind css"],
    "HTML": [r"html", r"html5"],
    "CSS": [r"css", r"css3"],
    "PostgreSQL": [r"postgresql", r"postgres", r"psql"],
    "MySQL": [r"mysql"],
    "MongoDB": [r"mongodb", r"mongo"],
    "Redis": [r"redis"],
    "Elasticsearch": [r"elasticsearch"],
    "SQLAlchemy": [r"sqlalchemy"],
    "Alembic": [r"alembic"],
    "Docker": [r"docker"],
    "Kubernetes": [r"kubernetes", r"k8s"],
    "AWS": [r"aws", r"amazon web services"],
    "GCP": [r"gcp", r"google cloud"],
    "Azure": [r"azure", r"microsoft azure"],
    "Terraform": [r"terraform"],
    "CI/CD": [r"ci/cd", r"ci-cd", r"continuous integration"],
    "GitHub Actions": [r"github actions"],
    "Git": [r"git", r"github", r"gitlab"],
    "Linux": [r"linux", r"ubuntu"],
    "REST API": [r"rest api", r"restful", r"rest apis"],
    "GraphQL": [r"graphql"],
    "Microservices": [r"microservices", r"microservice"],
    "PyTorch": [r"pytorch"],
    "TensorFlow": [r"tensorflow"],
    "Scikit-learn": [r"scikit-learn", r"sklearn"],
    "Pandas": [r"pandas"],
    "NumPy": [r"numpy"],
    "NLP": [r"nlp", r"natural language processing"],
    "LLM": [r"llm", r"llms", r"large language models"],
    "Machine Learning": [r"machine learning", r"ml"],
    "Data Analysis": [r"data analysis", r"data analytics"],
    "Sales": [r"sales", r"b2b sales"],
    "CRM": [r"crm", r"salesforce", r"hubspot"],
    "Cold Outreach": [r"cold outreach", r"outbound", r"lead generation"],
    "Account Management": [r"account management", r"customer success"],
    "Product Management": [r"product management", r"product roadmap"],
    "Agile": [r"agile", r"scrum", r"kanban"],
    "Figma": [r"figma"],
    "Jest": [r"jest"],
    "Pytest": [r"pytest"],
    "Playwright": [r"playwright"],
    "Cypress": [r"cypress"],
    "Kafka": [r"kafka", r"apache kafka"],
    "RabbitMQ": [r"rabbitmq"],
    # Cross-industry competencies (Finance, Marketing, Design, Healthcare, Operations, HR)
    "Project Management": [r"project management", r"pmp", r"prince2"],
    "Stakeholder Management": [r"stakeholder management", r"cross-functional"],
    "Financial Modeling": [r"financial modeling", r"financial analysis", r"valuation"],
    "Excel": [r"excel", r"microsoft excel", r"vlookup", r"pivot tables"],
    "Budgeting": [r"budgeting", r"forecasting", r"p&l"],
    "Accounting": [r"accounting", r"gaap", r"ifrs", r"auditing"],
    "SEO": [r"seo", r"search engine optimization", r"sem"],
    "Google Analytics": [r"google analytics", r"ga4"],
    "Content Strategy": [r"content strategy", r"copywriting"],
    "UI/UX": [r"ui/ux", r"ux design", r"ui design", r"user research"],
    "Supply Chain": [r"supply chain", r"logistics", r"procurement"],
    "Operations": [r"operations management", r"process improvement", r"six sigma", r"lean"],
    "Recruiting": [r"recruiting", r"talent acquisition", r"onboarding"],
    "HIPAA": [r"hipaa", r"ehr", r"clinical research", r"patient care"],
    "Communication": [r"public speaking", r"executive reporting", r"presentations"],
}

_ALIAS_TO_CANONICAL: dict[str, str] = {}
for _canonical, _aliases in SKILL_TAXONOMY.items():
    _ALIAS_TO_CANONICAL[_canonical.lower()] = _canonical
    for _alias in _aliases:
        plain = _alias.replace(r"\+", "+").replace(r"\.", ".")
        _ALIAS_TO_CANONICAL[plain.lower()] = _canonical

LEVEL_RANK = {"Entry": 1, "Mid": 2, "Senior": 3, "Lead": 4}


def _compile_skill_pattern(alias: str) -> re.Pattern[str]:
    # Use lookarounds instead of \b so symbols like C++, C#, .NET match accurately
    return re.compile(rf"(?<![A-Za-z0-9_]){alias}(?![A-Za-z0-9_])", re.IGNORECASE)


_COMPILED_PATTERNS: list[tuple[str, list[re.Pattern[str]]]] = [
    (canonical, [_compile_skill_pattern(alias) for alias in aliases])
    for canonical, aliases in SKILL_TAXONOMY.items()
]


def canonicalize_skill(raw: str) -> str:
    """Normalize a user-provided or job-provided skill label while preserving custom skills."""
    cleaned = re.sub(r"\s+", " ", raw.strip())
    if not cleaned:
        return ""
    return _ALIAS_TO_CANONICAL.get(cleaned.lower(), cleaned)


def extract_text_from_upload(
    filename: str, content: bytes, content_type: Optional[str] = None
) -> tuple[str, str]:
    """Validate file size, extension, MIME type and extract plain text from PDF, DOCX, or TXT."""
    if not filename:
        raise ValueError("Missing filename.")
    lower = filename.lower()
    if lower.endswith(".pdf"):
        file_type = "pdf"
    elif lower.endswith(".docx"):
        file_type = "docx"
    elif lower.endswith(".txt"):
        file_type = "txt"
    else:
        raise ValueError("Unsupported file format. Please upload a PDF, DOCX, or TXT resume.")

    if content_type:
        mime_clean = content_type.split(";")[0].strip().lower()
        if mime_clean and mime_clean not in ALLOWED_MIME_BY_TYPE[file_type]:
            raise ValueError(
                f"Invalid MIME type '{mime_clean}' for {file_type.upper()} file."
            )

    if len(content) == 0:
        raise ValueError("Uploaded file is empty.")
    if len(content) > MAX_RESUME_SIZE_BYTES:
        raise ValueError("Resume file exceeds the 10 MB size limit.")

    try:
        if file_type == "pdf":
            reader = PdfReader(BytesIO(content))
            pages = [page.extract_text() or "" for page in reader.pages]
            text = "\n".join(pages)
        elif file_type == "docx":
            doc = Document(BytesIO(content))
            parts = [p.text for p in doc.paragraphs if p.text.strip()]
            for table in doc.tables:
                for row in table.rows:
                    for cell in row.cells:
                        if cell.text.strip():
                            parts.append(cell.text.strip())
            text = "\n".join(parts)
        else:
            try:
                text = content.decode("utf-8")
            except UnicodeDecodeError:
                text = content.decode("latin-1")
    except Exception as exc:
        raise ValueError(f"Could not read {file_type.upper()} file: {exc}") from exc

    normalized_text = re.sub(r"\s+", " ", text).strip()
    if len(normalized_text) < 20:
        raise ValueError(
            "No readable text could be extracted from the resume. Ensure it is not a scanned image."
        )
    return text.strip(), file_type


def extract_skills_from_text(text: str) -> list[str]:
    """Extract canonical technical and domain skills from unstructured text."""
    found: list[str] = []
    for canonical, patterns in _COMPILED_PATTERNS:
        if any(pattern.search(text) for pattern in patterns):
            found.append(canonical)
    return found


def extract_experience_profile(text: str) -> tuple[Optional[float], str]:
    """Estimate years of experience and seniority level from resume text."""
    matches = re.findall(
        r"(\d{1,2}(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:[a-z]+\s+){0,2}(?:experience|exp)",
        text,
        flags=re.IGNORECASE,
    )
    years: Optional[float] = None
    if matches:
        parsed = [float(m) for m in matches if 0 <= float(m) <= 50]
        if parsed:
            years = max(parsed)

    lower = text.lower()
    if years is not None:
        if years < 2:
            level = "Entry"
        elif years < 5:
            level = "Mid"
        elif years < 8:
            level = "Senior"
        else:
            level = "Lead"
    elif any(k in lower for k in ["principal", "staff engineer", "tech lead", "director"]):
        level = "Lead"
    elif "senior" in lower:
        level = "Senior"
    elif any(k in lower for k in ["junior", "intern", "entry-level", "graduate"]):
        level = "Entry"
    else:
        level = "Mid"

    return years, level


def extract_job_skills(
    requirements: Iterable[str], title: str, description: str
) -> list[str]:
    """Combine explicit job requirements with skills detected in title and description."""
    ordered: list[str] = []
    seen_lower: set[str] = set()

    for req in requirements:
        canon = canonicalize_skill(req)
        if canon and canon.lower() not in seen_lower:
            seen_lower.add(canon.lower())
            ordered.append(canon)

    for detected in extract_skills_from_text(f"{title}\n{description}"):
        if detected.lower() not in seen_lower:
            seen_lower.add(detected.lower())
            ordered.append(detected)

    return ordered


@dataclass
class ExplainableMatchScore:
    overall_score: int
    skills_score: int
    experience_score: int
    matched_skills: list[str]
    missing_skills: list[str]
    extracted_job_skills: list[str]
    experience_alignment: str
    reasons: list[str]


def score_resume_against_job(
    resume_skills: list[str],
    resume_years: Optional[float],
    resume_level: str,
    job_requirements: Iterable[str],
    job_title: str,
    job_description: str,
    job_experience_level: str,
) -> ExplainableMatchScore:
    """Compute a deterministic, explainable match score between a resume and a job."""
    job_skills = extract_job_skills(job_requirements, job_title, job_description)
    resume_norm = {canonicalize_skill(s).lower() for s in resume_skills if s.strip()}

    matched_skills = [s for s in job_skills if s.lower() in resume_norm]
    missing_skills = [s for s in job_skills if s.lower() not in resume_norm]

    reasons: list[str] = []
    if job_skills:
        skills_score = round((len(matched_skills) / len(job_skills)) * 100)
        if matched_skills:
            reasons.append(
                f"Matched {len(matched_skills)} of {len(job_skills)} required skills: {', '.join(matched_skills)}."
            )
        else:
            reasons.append(
                f"Matched 0 of {len(job_skills)} required skills for this role."
            )
        if missing_skills:
            reasons.append(
                f"Missing {len(missing_skills)} skill(s): {', '.join(missing_skills)}."
            )
    else:
        skills_score = 0
        reasons.append(
            "No specific technical or domain skills were detected in this job listing."
        )

    user_rank = LEVEL_RANK.get(resume_level, 2)
    job_rank = LEVEL_RANK.get(job_experience_level, 2)
    diff = user_rank - job_rank
    years_label = f"{resume_years:g} yrs" if resume_years is not None else f"{resume_level} level"

    if diff >= 0:
        experience_score = 100
        experience_alignment = (
            f"Aligned ({years_label} meets or exceeds {job_experience_level} requirement)"
        )
    elif diff == -1:
        experience_score = 70
        experience_alignment = (
            f"Close fit ({years_label} is one tier below {job_experience_level})"
        )
    elif diff == -2:
        experience_score = 40
        experience_alignment = (
            f"Stretch role ({years_label} vs {job_experience_level} requirement)"
        )
    else:
        experience_score = 20
        experience_alignment = (
            f"Significant gap ({years_label} vs {job_experience_level} requirement)"
        )

    reasons.append(f"Experience alignment: {experience_alignment}.")

    overall_score = round((0.75 * skills_score) + (0.25 * experience_score))

    return ExplainableMatchScore(
        overall_score=overall_score,
        skills_score=skills_score,
        experience_score=experience_score,
        matched_skills=matched_skills,
        missing_skills=missing_skills,
        extracted_job_skills=job_skills,
        experience_alignment=experience_alignment,
        reasons=reasons,
    )
