from io import BytesIO
import uuid
from docx import Document
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from backend.app.ai.matcher import extract_skills_from_text
from backend.app.ai.resume_analyzer import analyze_resume_ats
from backend.app.core.config import settings
from backend.app.database.session import SessionLocal
from backend.app.main import app
from backend.app.models.resume import JobMatchResult, Resume, ResumeAnalysis
from backend.app.models.user import User

AUTH_PREFIX = f"{settings.API_V1_STR}/auth"
ANALYZER_PREFIX = f"{settings.API_V1_STR}/resume-analyzer"


def _unique_email(tag: str = "analyzer") -> str:
    return f"{tag}-{uuid.uuid4().hex[:10]}@test.careerpilot.local"


def _register_client(email: str, name: str = "Analyzer Tester") -> TestClient:
    client = TestClient(app, base_url="https://testserver")
    resp = client.post(
        f"{AUTH_PREFIX}/register",
        json={"full_name": name, "email": email, "password": "StrongPassword123!"},
    )
    assert resp.status_code == 201, resp.text
    return client


def _build_docx_bytes(text: str) -> bytes:
    doc = Document()
    for line in text.splitlines():
        doc.add_paragraph(line)
    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _build_pdf_bytes(text: str) -> bytes:
    escaped = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    stream_data = f"BT /F1 12 Tf 72 720 Td ({escaped}) Tj ET".encode("latin-1")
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


@pytest.fixture(autouse=True)
def cleanup_test_records():
    created_emails: list[str] = []
    yield created_emails
    with SessionLocal() as db:
        if created_emails:
            user_ids = [
                u.id for u in db.query(User).filter(User.email.in_(created_emails)).all()
            ]
            if user_ids:
                db.execute(delete(ResumeAnalysis).where(ResumeAnalysis.user_id.in_(user_ids)))
                db.execute(delete(JobMatchResult).where(JobMatchResult.user_id.in_(user_ids)))
                db.execute(delete(Resume).where(Resume.user_id.in_(user_ids)))
            db.execute(delete(User).where(User.email.in_(created_emails)))
        db.commit()


def test_resume_analyzer_requires_authentication():
    with TestClient(app, base_url="https://testserver") as client:
        assert client.get(f"{ANALYZER_PREFIX}/current").status_code == 401
        assert client.post(f"{ANALYZER_PREFIX}/reanalyze").status_code == 401
        assert client.get(f"{ANALYZER_PREFIX}/export-pdf").status_code == 401
        assert (
            client.post(
                f"{ANALYZER_PREFIX}/upload",
                files={"file": ("r.txt", b"Python FastAPI developer", "text/plain")},
            ).status_code
            == 401
        )


def test_validation_invalid_mime_empty_and_oversized(cleanup_test_records):
    created_emails = cleanup_test_records
    email = _unique_email("val")
    created_emails.append(email)

    with _register_client(email) as client:
        # Invalid extension
        bad_ext = client.post(
            f"{ANALYZER_PREFIX}/upload",
            files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
        )
        assert bad_ext.status_code == 400

        # Invalid MIME type for PDF
        bad_mime = client.post(
            f"{ANALYZER_PREFIX}/upload",
            files={"file": ("resume.pdf", _build_pdf_bytes("Python Engineer"), "image/png")},
        )
        assert bad_mime.status_code == 400

        # Empty file
        empty = client.post(
            f"{ANALYZER_PREFIX}/upload",
            files={"file": ("empty.txt", b"", "text/plain")},
        )
        assert empty.status_code == 400

        # Oversized (> 10 MB)
        oversized_bytes = b"A" * (10 * 1024 * 1024 + 10)
        oversized = client.post(
            f"{ANALYZER_PREFIX}/upload",
            files={"file": ("huge.txt", oversized_bytes, "text/plain")},
        )
        assert oversized.status_code == 400


def test_full_upload_parse_analyze_persist_reanalyze_export_and_isolation(cleanup_test_records):
    created_emails = cleanup_test_records
    email_a = _unique_email("usera")
    email_b = _unique_email("userb")
    created_emails.extend([email_a, email_b])

    sample_txt = (
        "Jane Doe | jane@example.com\n"
        "Summary: Senior Software Engineer with 6 years of experience.\n"
        "Skills: Python, FastAPI, PostgreSQL, Docker, React, TypeScript\n"
        "Experience:\n"
        "- Engineered FastAPI microservices reducing p99 latency by 42% for 200k users.\n"
        "- Automated PostgreSQL migrations with Alembic and saved 12 hours weekly.\n"
        "Education: B.S. Computer Science\n"
    )

    with _register_client(email_a, "User A") as client_a, _register_client(email_b, "User B") as client_b:
        # 1. TXT upload
        txt_resp = client_a.post(
            f"{ANALYZER_PREFIX}/upload",
            files={"file": ("jane_resume.txt", sample_txt.encode("utf-8"), "text/plain")},
        )
        assert txt_resp.status_code == 201, txt_resp.text
        data = txt_resp.json()
        assert data["file_type"] == "txt"
        assert data["overall_score"] > 0
        assert data["keyword_score"] > 0
        assert data["impact_score"] > 0
        assert data["structure_score"] > 0
        assert data["readability_score"] > 0
        assert {"Python", "FastAPI", "PostgreSQL", "Docker"}.issubset(set(data["matched_keywords"]))
        assert data["quantified_bullets_count"] >= 2

        # 2. Verify PostgreSQL persistence (including binary file_content)
        with SessionLocal() as db:
            user_a = db.query(User).filter(User.email == email_a).first()
            assert user_a is not None
            db_resume = db.query(Resume).filter(Resume.user_id == user_a.id).first()
            assert db_resume is not None
            assert db_resume.file_content == sample_txt.encode("utf-8")
            db_analysis = db.query(ResumeAnalysis).filter(ResumeAnalysis.user_id == user_a.id).first()
            assert db_analysis is not None
            assert db_analysis.overall_score == data["overall_score"]

        # 3. Retrieval & Re-analyze
        current_resp = client_a.get(f"{ANALYZER_PREFIX}/current")
        assert current_resp.status_code == 200
        assert current_resp.json()["file_name"] == "jane_resume.txt"

        reanalyze_resp = client_a.post(f"{ANALYZER_PREFIX}/reanalyze")
        assert reanalyze_resp.status_code == 200
        assert reanalyze_resp.json()["overall_score"] == data["overall_score"]

        # 4. Export ATS PDF
        pdf_export = client_a.get(f"{ANALYZER_PREFIX}/export-pdf")
        assert pdf_export.status_code == 200
        assert pdf_export.headers["content-type"] == "application/pdf"
        assert pdf_export.content.startswith(b"%PDF-1.4")

        # 5. DOCX & PDF uploads also succeed
        docx_resp = client_a.post(
            f"{ANALYZER_PREFIX}/upload",
            files={
                "file": (
                    "jane.docx",
                    _build_docx_bytes(sample_txt),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert docx_resp.status_code == 201
        assert docx_resp.json()["file_type"] == "docx"

        pdf_resp = client_a.post(
            f"{ANALYZER_PREFIX}/upload",
            files={
                "file": (
                    "jane.pdf",
                    _build_pdf_bytes("Senior Python FastAPI PostgreSQL Developer with 5 years experience"),
                    "application/pdf",
                )
            },
        )
        assert pdf_resp.status_code == 201
        assert pdf_resp.json()["file_type"] == "pdf"

        # 6. Strict User B isolation
        assert client_b.get(f"{ANALYZER_PREFIX}/current").status_code == 404
        assert client_b.post(f"{ANALYZER_PREFIX}/reanalyze").status_code == 404
        assert client_b.get(f"{ANALYZER_PREFIX}/export-pdf").status_code == 404


def test_ats_100_achievable_determinism_and_edge_cases():
    perfect_resume = (
        "Alex Rivera | alex@example.com\n"
        "Summary\n"
        "Senior platform engineer building scalable cloud APIs, distributed data pipelines, and developer tooling for enterprise teams.\n"
        "Experience\n"
        "- Engineered Python and FastAPI microservices reducing latency by 45% across 250k users.\n"
        "- Architected PostgreSQL and Redis caching layers saving $120k annually in compute.\n"
        "- Automated CI/CD pipelines with Docker and Kubernetes cutting deploy time by 60%.\n"
        "- Leading cross-functional teams to deliver TypeScript and React dashboards on schedule.\n"
        "- Managing cloud infrastructure on AWS and Terraform with 99.9% uptime SLA.\n"
        "- Streamlined SQLAlchemy queries improving throughput by 3x for enterprise clients.\n"
        "Skills\n"
        "Python, FastAPI, PostgreSQL, Redis, Docker, Kubernetes, TypeScript, React, AWS, Terraform, SQLAlchemy, CI/CD\n"
        "Projects\n"
        "- Built an open-source distributed task scheduler supporting 50k+ daily jobs with automated retries.\n"
        "- Designed a real-time observability collector processing 10k+ events per second.\n"
        "Education\n"
        "B.S. in Computer Science, State University (Graduated with Honors, Dean's List, 2018-2022)\n"
        "Coursework: Distributed Systems, Algorithms, Database Internals, Cloud Computing\n"
    )
    skills = extract_skills_from_text(perfect_resume)
    first = analyze_resume_ats(perfect_resume, skills)
    second = analyze_resume_ats(perfect_resume, skills)

    # Deterministic
    assert first == second
    # 100/100 achievable & weighted math exact
    assert first.keyword_score == 100
    assert first.impact_score == 100
    assert first.structure_score == 100
    assert first.readability_score == 100
    assert first.overall_score == 100

    # Prose mentioning section words & decades ("1990s", "2020s") should not falsely trigger sections or metrics
    prose_only = (
        "I have a strong profile and love talking about my university days in the 1990s and 2020s. "
        "My skills are varied and I read many projects online without formal headings."
    )
    prose_metrics = analyze_resume_ats(prose_only, [])
    assert prose_metrics.detected_sections == []
    assert prose_metrics.quantified_bullets_count == 0

    # Cross-industry (Finance / Operations) skill detection & scoring
    finance_resume = (
        "Taylor Chen | taylor@finance.example.com\n"
        "Summary\n"
        "Finance manager with 7 years of experience in budgeting and forecasting.\n"
        "Experience\n"
        "- Leading quarterly financial modeling and P&L budgeting across $45M business units.\n"
        "- Managing GAAP accounting close and improving reporting accuracy by 25%.\n"
        "- Collaborating with executive leadership on supply chain procurement saving $300k.\n"
        "Skills\n"
        "Financial Modeling, Microsoft Excel, Budgeting, GAAP, Accounting, Stakeholder Management, Project Management, Supply Chain\n"
        "Education\n"
        "MBA in Finance\n"
    )
    fin_skills = extract_skills_from_text(finance_resume)
    assert {"Financial Modeling", "Excel", "Budgeting", "Accounting", "Supply Chain"}.issubset(
        set(fin_skills)
    )
    fin_metrics = analyze_resume_ats(finance_resume, fin_skills)
    assert fin_metrics.keyword_score == 69
    assert fin_metrics.overall_score >= 75
