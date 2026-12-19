from dataclasses import dataclass
import re
from typing import Iterable

ACTION_VERB_GROUPS: tuple[tuple[str, ...], ...] = (
    ("achieve", "achieved", "achieving"),
    ("analyze", "analyzed", "analyzing", "analyse", "analysed"),
    ("architect", "architected", "architecting"),
    ("automate", "automated", "automating"),
    ("build", "built", "building"),
    ("collaborate", "collaborated", "collaborating"),
    ("coordinate", "coordinated", "coordinating"),
    ("create", "created", "creating"),
    ("decrease", "decreased", "decreasing"),
    ("deliver", "delivered", "delivering"),
    ("design", "designed", "designing"),
    ("develop", "developed", "developing"),
    ("direct", "directed", "directing"),
    ("engineer", "engineered", "engineering"),
    ("establish", "established", "establishing"),
    ("expand", "expanded", "expanding"),
    ("implement", "implemented", "implementing"),
    ("improve", "improved", "improving"),
    ("increase", "increased", "increasing"),
    ("launch", "launched", "launching"),
    ("lead", "led", "leading"),
    ("manage", "managed", "managing"),
    ("migrate", "migrated", "migrating"),
    ("negotiate", "negotiated", "negotiating"),
    ("optimize", "optimized", "optimizing"),
    ("orchestrate", "orchestrated", "orchestrating"),
    ("reduce", "reduced", "reducing"),
    ("refactor", "refactored", "refactoring"),
    ("scale", "scaled", "scaling"),
    ("ship", "shipped", "shipping"),
    ("spearhead", "spearheaded", "spearheading"),
    ("streamline", "streamlined", "streamlining"),
)

STANDARD_SECTIONS: dict[str, tuple[str, ...]] = {
    "Summary": ("summary", "professional summary", "profile", "objective", "about me"),
    "Experience": (
        "experience",
        "work experience",
        "professional experience",
        "employment",
        "employment history",
        "work history",
        "career history",
    ),
    "Skills": (
        "skills",
        "technical skills",
        "core competencies",
        "competencies",
        "technologies",
        "tech stack",
    ),
    "Education": ("education", "academic background", "academic history"),
    "Projects": ("projects", "key projects", "selected projects", "portfolio"),
}

# Avoid matching decades (e.g., 1990s, 2020s) by requiring full unit words like sec/seconds
METRIC_PATTERN = re.compile(
    r"(\d+(?:\.\d+)?\s*%|\$\s*\d+(?:,\d{3})*(?:\.\d+)?[kKmMbB]?|\b\d+(?:\.\d+)?\s*(?:x|ms|secs?|seconds?|hrs?|hours?|days?|weeks?|months?|years?|users?|customers?|clients?|patients?|requests?|rps|qps|k|m|million|billion)\b|\b\d+\+)",
    re.IGNORECASE,
)

BULLET_PREFIX_PATTERN = re.compile(r"^\s*(?:[-*•–—]|\d+[.)])\s+")


@dataclass
class ATSAnalysisMetrics:
    overall_score: int
    keyword_score: int
    impact_score: int
    structure_score: int
    readability_score: int
    word_count: int
    readability_grade: str
    matched_keywords: list[str]
    detected_sections: list[str]
    missing_sections: list[str]
    quantified_bullets_count: int
    total_bullets_count: int
    suggestions: list[dict[str, str]]


def _is_section_heading(line: str, keywords: tuple[str, ...]) -> bool:
    """Return True if a short standalone line looks like a resume section heading."""
    cleaned = re.sub(r"[:|\-–—•]+", " ", line).strip().lower()
    cleaned = re.sub(r"\s+", " ", cleaned)
    if not cleaned or len(cleaned) > 45 or len(cleaned.split()) > 5:
        return False
    return any(
        cleaned == kw or cleaned.startswith(f"{kw} ") or cleaned.endswith(f" {kw}")
        for kw in keywords
    )


def analyze_resume_ats(text: str, skills: Iterable[str]) -> ATSAnalysisMetrics:
    """Compute deterministic, transparent ATS compatibility metrics from real resume text."""
    clean_skills = [s.strip() for s in skills if s and s.strip()]
    words = re.findall(r"\b\w+\b", text)
    word_count = len(words)
    lower_text = text.lower()
    raw_lines = [ln.strip() for ln in text.splitlines() if ln.strip()]

    # 1. Keyword Optimization & Action Verbs (35% weight)
    found_verb_groups = [
        group[0]
        for group in ACTION_VERB_GROUPS
        if any(re.search(rf"\b{form}\b", lower_text) for form in group)
    ]
    matched_keywords = list(dict.fromkeys(clean_skills))
    skill_pts = min(70, len(matched_keywords) * 7)
    verb_pts = min(30, len(found_verb_groups) * 5)
    keyword_score = min(100, skill_pts + verb_pts)

    # 2. Measurable Achievements & Impact (25% weight)
    explicit_bullets = [
        ln for ln in raw_lines if BULLET_PREFIX_PATTERN.match(ln) and len(ln) >= 15
    ]
    if len(explicit_bullets) >= 2:
        bullet_lines = explicit_bullets
    else:
        bullet_lines = [
            ln
            for ln in raw_lines
            if len(ln) >= 15
            and len(ln.split()) >= 6
            and not any(_is_section_heading(ln, kws) for kws in STANDARD_SECTIONS.values())
        ]

    total_bullets = max(len(bullet_lines), 1)
    quantified_bullets = sum(1 for ln in bullet_lines if METRIC_PATTERN.search(ln))
    metric_ratio = quantified_bullets / total_bullets
    impact_score = min(
        100, round(min(metric_ratio / 0.45, 1.0) * 85 + min(quantified_bullets, 5) * 3)
    )

    # 3. Structure & Machine Parsability (25% weight; only place word_count length is scored)
    detected_sections: list[str] = []
    missing_sections: list[str] = []
    for section, keywords in STANDARD_SECTIONS.items():
        if any(_is_section_heading(ln, keywords) for ln in raw_lines):
            detected_sections.append(section)
        else:
            missing_sections.append(section)

    has_email = bool(re.search(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}", text))
    section_pts = round((len(detected_sections) / len(STANDARD_SECTIONS)) * 75)
    contact_pts = 15 if has_email else 0
    length_pts = 10 if 150 <= word_count <= 1400 else (5 if word_count >= 60 else 0)
    structure_score = min(100, section_pts + contact_pts + length_pts)

    # 4. Readability & Conciseness (15% weight; smooth continuous scale up to 100, no duplicate word_count penalty)
    sentences = [s.strip() for s in re.split(r"[.!?\n]+", text) if len(s.strip().split()) >= 3]
    avg_words = (sum(len(s.split()) for s in sentences) / len(sentences)) if sentences else float(word_count)
    if 8 <= avg_words <= 18:
        readability_score = 100
        readability_grade = f"Clear ({avg_words:.0f} words/line)"
    elif avg_words < 8:
        readability_score = max(60, round(100 - (8 - avg_words) * 6))
        readability_grade = f"Concise ({avg_words:.0f} words/line)"
    elif avg_words <= 28:
        readability_score = max(65, round(100 - (avg_words - 18) * 3.5))
        readability_grade = f"Moderate ({avg_words:.0f} words/line)"
    else:
        readability_score = max(45, round(65 - min(20.0, (avg_words - 28) * 1.5)))
        readability_grade = f"Dense ({avg_words:.0f} words/line)"

    # 5. Overall Weighted ATS Score (0.35 + 0.25 + 0.25 + 0.15 = 1.00; 100/100 achievable)
    overall_score = round(
        0.35 * keyword_score
        + 0.25 * impact_score
        + 0.25 * structure_score
        + 0.15 * readability_score
    )

    # 6. Actionable Improvement Suggestions derived from real gaps
    suggestions: list[dict[str, str]] = []
    if len(matched_keywords) < 6:
        suggestions.append(
            {
                "category": "Keywords & Skills",
                "priority": "High",
                "title": "Add more role-specific skills and tools",
                "detail": f"Only {len(matched_keywords)} canonical skills were detected. Explicitly list your core domain competencies, tools, and methods in a dedicated Skills section.",
            }
        )
    if quantified_bullets < 3:
        suggestions.append(
            {
                "category": "Measurable Impact",
                "priority": "High",
                "title": "Quantify achievements with numbers and percentages",
                "detail": f"Detected {quantified_bullets} quantified line(s) out of {len(bullet_lines)}. Add concrete metrics (e.g., latency %, revenue $, users served, or time saved).",
            }
        )
    if missing_sections:
        suggestions.append(
            {
                "category": "ATS Structure",
                "priority": "Medium",
                "title": f"Add missing standard section(s): {', '.join(missing_sections)}",
                "detail": "Enterprise ATS parsers look for clear standalone headings such as Summary, Experience, Skills, Education, and Projects.",
            }
        )
    if not has_email:
        suggestions.append(
            {
                "category": "Contact Info",
                "priority": "Medium",
                "title": "Include a visible email address in the header",
                "detail": "No email address was detected in the extracted text; ensure contact details are plain text rather than inside an image.",
            }
        )
    if len(found_verb_groups) < 4:
        suggestions.append(
            {
                "category": "Action Verbs",
                "priority": "Low",
                "title": "Start bullets with strong action verbs",
                "detail": "Use verbs such as Engineered, Architected, Automated, Reduced, Managed, or Led to highlight ownership.",
            }
        )
    if not suggestions:
        suggestions.append(
            {
                "category": "Optimization",
                "priority": "Low",
                "title": "Tailor keywords per target job description",
                "detail": "Your resume covers standard ATS structure, action verbs, and metrics. Use AI Job Matching to align missing keywords for each role.",
            }
        )

    return ATSAnalysisMetrics(
        overall_score=overall_score,
        keyword_score=keyword_score,
        impact_score=impact_score,
        structure_score=structure_score,
        readability_score=readability_score,
        word_count=word_count,
        readability_grade=readability_grade,
        matched_keywords=matched_keywords,
        detected_sections=detected_sections,
        missing_sections=missing_sections,
        quantified_bullets_count=quantified_bullets,
        total_bullets_count=len(bullet_lines),
        suggestions=suggestions,
    )


def _pdf_escape(text: str) -> str:
    ascii_text = text.encode("latin-1", errors="replace").decode("latin-1")
    return ascii_text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def build_ats_report_pdf(
    file_name: str,
    overall_score: int,
    keyword_score: int,
    impact_score: int,
    structure_score: int,
    readability_score: int,
    word_count: int,
    readability_grade: str,
    matched_keywords: list[str],
    missing_sections: list[str],
    suggestions: list[dict[str, str]],
) -> bytes:
    """Generate a valid single-page PDF ATS report from persisted analysis metrics."""
    lines: list[str] = [
        "Nexora AI - ATS Resume Analysis Report",
        f"Resume File: {file_name}",
        f"Overall ATS Score: {overall_score}/100",
        f"Keyword Optimization: {keyword_score}% | Impact & Metrics: {impact_score}%",
        f"Structure & Parsability: {structure_score}% | Readability: {readability_score}% ({readability_grade})",
        f"Word Count: {word_count}",
        f"Detected Skills ({len(matched_keywords)}): {', '.join(matched_keywords[:18]) or 'None'}",
        f"Missing Sections: {', '.join(missing_sections) or 'None'}",
        "",
        "Actionable Improvement Suggestions:",
    ]
    for idx, item in enumerate(suggestions[:6], start=1):
        lines.append(f"{idx}. [{item.get('priority', 'Medium')}] {item.get('title', '')}")
        detail = item.get("detail", "")
        if detail:
            lines.append(f"   {detail[:92]}")

    stream_cmds = ["BT", "/F1 11 Tf", "50 750 Td", "16 TL"]
    for i, ln in enumerate(lines):
        if i == 0:
            stream_cmds.append(f"({_pdf_escape(ln)}) Tj")
        else:
            stream_cmds.append(f"T* ({_pdf_escape(ln)}) Tj")
    stream_cmds.append("ET")
    stream_data = "\n".join(stream_cmds).encode("latin-1")

    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
        f"4 0 obj\n<< /Length {len(stream_data)} >>\nstream\n".encode("latin-1")
        + stream_data
        + b"\nendstream\nendobj\n",
        b"5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(out))
        out.extend(obj)
    xref_pos = len(out)
    out.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    out.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode("latin-1"))
    out.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode(
            "latin-1"
        )
    )
    return bytes(out)
