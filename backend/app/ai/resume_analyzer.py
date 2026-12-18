from dataclasses import dataclass
import re
from typing import Iterable

ACTION_VERBS = {
    "achieved",
    "architected",
    "automated",
    "built",
    "created",
    "decreased",
    "delivered",
    "designed",
    "developed",
    "directed",
    "engineered",
    "established",
    "expanded",
    "implemented",
    "improved",
    "increased",
    "launched",
    "led",
    "managed",
    "migrated",
    "optimized",
    "orchestrated",
    "reduced",
    "refactored",
    "scaled",
    "shipped",
    "spearheaded",
    "streamlined",
}

STANDARD_SECTIONS: dict[str, tuple[str, ...]] = {
    "Summary": ("summary", "profile", "objective", "about"),
    "Experience": ("experience", "employment", "work history", "career history"),
    "Skills": ("skills", "technologies", "technical skills", "competencies", "stack"),
    "Education": ("education", "academic", "university", "degree", "bachelor", "master"),
    "Projects": ("projects", "portfolio", "key projects"),
}

METRIC_PATTERN = re.compile(
    r"(\d+(?:\.\d+)?\s*%|\$\s*\d+(?:,\d{3})*(?:\.\d+)?[kKmMbB]?|\b\d+(?:\.\d+)?\s*(?:x|ms|s|hrs?|hours?|days?|users?|customers?|requests?|rps|qps|k|m|million|billion)\b|\b\d+\+)",
    re.IGNORECASE,
)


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


def analyze_resume_ats(text: str, skills: Iterable[str]) -> ATSAnalysisMetrics:
    """Compute deterministic, transparent ATS compatibility metrics from real resume text."""
    clean_skills = [s.strip() for s in skills if s and s.strip()]
    words = re.findall(r"\b\w+\b", text)
    word_count = len(words)
    lower_text = text.lower()

    # 1. Keyword Optimization & Density (skills + strong action verbs)
    found_verbs = [v for v in ACTION_VERBS if re.search(rf"\b{v}\b", lower_text)]
    matched_keywords = list(dict.fromkeys(clean_skills))
    skill_pts = min(70, len(matched_keywords) * 7)
    verb_pts = min(30, len(found_verbs) * 5)
    keyword_score = min(100, skill_pts + verb_pts)

    # 2. Measurable Achievements & Impact
    raw_lines = [ln.strip() for ln in text.splitlines() if len(ln.strip()) >= 15]
    bullet_lines = [
        ln for ln in raw_lines if ln.startswith(("-", "*", "•")) or len(ln.split()) >= 6
    ]
    total_bullets = max(len(bullet_lines), 1)
    quantified_bullets = sum(1 for ln in bullet_lines if METRIC_PATTERN.search(ln))
    metric_ratio = quantified_bullets / total_bullets
    impact_score = min(100, round(min(metric_ratio / 0.45, 1.0) * 85 + min(quantified_bullets, 5) * 3))

    # 3. Structure & Machine Parsability
    detected_sections: list[str] = []
    missing_sections: list[str] = []
    for section, keywords in STANDARD_SECTIONS.items():
        if any(re.search(rf"\b{re.escape(kw)}\b", lower_text) for kw in keywords):
            detected_sections.append(section)
        else:
            missing_sections.append(section)

    has_email = bool(re.search(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}", text))
    section_pts = round((len(detected_sections) / len(STANDARD_SECTIONS)) * 75)
    contact_pts = 15 if has_email else 0
    length_pts = 10 if 150 <= word_count <= 1400 else (5 if word_count >= 60 else 0)
    structure_score = min(100, section_pts + contact_pts + length_pts)

    # 4. Readability & Brevity
    sentences = [s.strip() for s in re.split(r"[.!?\n]+", text) if len(s.strip().split()) >= 3]
    avg_words = (sum(len(s.split()) for s in sentences) / len(sentences)) if sentences else word_count
    if 8 <= avg_words <= 20 and word_count >= 120:
        readability_score = 92
        readability_grade = f"Clear ({avg_words:.0f} words/line)"
    elif avg_words <= 28 and word_count >= 60:
        readability_score = 78
        readability_grade = f"Moderate ({avg_words:.0f} words/line)"
    else:
        readability_score = 58
        readability_grade = (
            f"Too Brief ({word_count} words)" if word_count < 60 else f"Dense ({avg_words:.0f} words/line)"
        )

    # 5. Overall Weighted ATS Score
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
                "title": "Add more role-specific technical skills",
                "detail": f"Only {len(matched_keywords)} canonical skills were detected. Explicitly list your core languages, frameworks, and tools in a dedicated Skills section.",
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
                "detail": "Enterprise ATS parsers look for clear headings such as Summary, Experience, Skills, Education, and Projects.",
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
    if len(found_verbs) < 4:
        suggestions.append(
            {
                "category": "Action Verbs",
                "priority": "Low",
                "title": "Start bullets with strong action verbs",
                "detail": "Use verbs such as Engineered, Architected, Automated, Reduced, or Led to highlight ownership.",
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
