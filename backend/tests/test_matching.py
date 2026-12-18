from io import BytesIO
import uuid
import pytest
from docx import Document
from fastapi.testclient import TestClient
from sqlalchemy import delete

from backend.app.core.config import settings
from backend.app.database.session import SessionLocal
from backend.app.main import app
from backend.app.models.job import Job, SavedJob
from backend.app.models.resume import JobMatchResult, Resume
from backend.app.models.user import User

AUTH_PREFIX = f"{settings.API_V1_STR}/auth"
JOBS_PREFIX = f"{settings.API_V1_STR}/jobs"
MATCH_PREFIX = f"{settings.API_V1_STR}/matching"


def _unique_email(tag: str = "matchtest") -> str:
    return f"{tag}-{uuid.uuid4().hex[:10]}@test.careerpilot.local"


def _register_client(email: str, name: str = "Match Tester") -> TestClient:
    client = TestClient(app, base_url="https://testserver")
    resp = client.post(
        f"{AUTH_PREFIX}/register",
        json={"full_name": name, "email": email, "password": "StrongPassword123!"},
    )
    assert resp.status_code == 201, resp.text
    return client


def _build_docx_bytes(text: str) -> bytes:
    doc = Document()
    doc.add_paragraph(text)
    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _build_pdf_bytes(text: str) -> bytes:
    """Build a minimal valid single-page PDF with Helvetica text."""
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
    created_job_ids: list[str] = []
    yield created_emails, created_job_ids
    with SessionLocal() as db:
        if created_job_ids:
            db.execute(delete(JobMatchResult).where(JobMatchResult.job_id.in_(created_job_ids)))
            db.execute(delete(SavedJob).where(SavedJob.job_id.in_(created_job_ids)))
            db.execute(delete(Job).where(Job.id.in_(created_job_ids)))
        if created_emails:
            user_ids = [
                u.id
                for u in db.query(User).filter(User.email.in_(created_emails)).all()
            ]
            if user_ids:
                db.execute(delete(JobMatchResult).where(JobMatchResult.user_id.in_(user_ids)))
                db.execute(delete(Resume).where(Resume.user_id.in_(user_ids)))
            db.execute(delete(User).where(User.email.in_(created_emails)))
        db.commit()


def test_matching_requires_authentication():
    with TestClient(app, base_url="https://testserver") as client:
        assert client.get(f"{MATCH_PREFIX}/resume").status_code == 401
        assert client.get(f"{MATCH_PREFIX}/jobs").status_code == 401
        assert (
            client.put(f"{MATCH_PREFIX}/resume/skills", json={"skills": ["Python"]}).status_code
            == 401
        )


def test_upload_validation_pdf_and_docx(cleanup_test_records):
    created_emails, _ = cleanup_test_records
    email = _unique_email("upload")
    created_emails.append(email)

    with _register_client(email) as client:
        # Unsupported file extension
        bad_ext = client.post(
            f"{MATCH_PREFIX}/resume",
            files={"file": ("resume.png", b"PNG image bytes", "image/png")},
        )
        assert bad_ext.status_code == 400

        # Empty / unreadable file
        empty = client.post(
            f"{MATCH_PREFIX}/resume",
            files={"file": ("empty.pdf", b"", "application/pdf")},
        )
        assert empty.status_code == 400

        # Valid DOCX upload
        docx_bytes = _build_docx_bytes(
            "Senior Software Engineer with 6 years of experience in Python, FastAPI, PostgreSQL, and Docker."
        )
        docx_resp = client.post(
            f"{MATCH_PREFIX}/resume",
            files={
                "file": (
                    "candidate.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert docx_resp.status_code == 201, docx_resp.text
        data = docx_resp.json()
        assert data["file_type"] == "docx"
        assert data["detected_level"] == "Senior"
        assert data["experience_years"] == 6.0
        assert {"Python", "FastAPI", "PostgreSQL", "Docker"}.issubset(set(data["extracted_skills"]))

        # Valid PDF upload overwrites active resume cleanly
        pdf_bytes = _build_pdf_bytes(
            "Full Stack Engineer with 3 years of experience in React, TypeScript, and PostgreSQL."
        )
        pdf_resp = client.post(
            f"{MATCH_PREFIX}/resume",
            files={"file": ("candidate.pdf", pdf_bytes, "application/pdf")},
        )
        assert pdf_resp.status_code == 201, pdf_resp.text
        pdf_data = pdf_resp.json()
        assert pdf_data["file_type"] == "pdf"
        assert pdf_data["detected_level"] == "Mid"
        assert {"React", "TypeScript", "PostgreSQL"}.issubset(set(pdf_data["extracted_skills"]))


def test_explainable_matching_skill_edits_filters_and_user_isolation(cleanup_test_records):
    created_emails, created_job_ids = cleanup_test_records
    email_a = _unique_email("usera")
    email_b = _unique_email("userb")
    created_emails.extend([email_a, email_b])
    tag = uuid.uuid4().hex[:6]

    with _register_client(email_a, "User A") as client_a, _register_client(email_b, "User B") as client_b:
        # Create two jobs in PostgreSQL
        job1 = client_a.post(
            JOBS_PREFIX,
            json={
                "title": f"Senior Python Backend Engineer {tag}",
                "company": f"DataCore {tag}",
                "location": "Remote",
                "employment_type": "Full-time",
                "workplace_type": "Remote",
                "experience_level": "Senior",
                "description": "Build backend services with Python, FastAPI, PostgreSQL, and Docker.",
                "requirements": ["Python", "FastAPI", "PostgreSQL", "Docker"],
            },
        ).json()
        job2 = client_a.post(
            JOBS_PREFIX,
            json={
                "title": f"Entry Frontend Developer {tag}",
                "company": f"PixelLab {tag}",
                "location": "Austin, TX",
                "employment_type": "Full-time",
                "workplace_type": "Hybrid",
                "experience_level": "Entry",
                "description": "Build UI components using React and TypeScript.",
                "requirements": ["React", "TypeScript"],
            },
        ).json()
        created_job_ids.extend([job1["id"], job2["id"]])

        # User B has no resume yet -> has_resume is False (strict isolation from User A)
        assert client_b.get(f"{MATCH_PREFIX}/resume").status_code == 404
        assert client_b.get(f"{MATCH_PREFIX}/jobs").json()["has_resume"] is False

        # User A uploads resume matching 3/4 skills of job1 (missing Docker) and Senior level
        docx_bytes = _build_docx_bytes(
            "Backend Engineer with 6 years of experience building APIs using Python, FastAPI, and PostgreSQL."
        )
        up = client_a.post(
            f"{MATCH_PREFIX}/resume",
            files={
                "file": (
                    "user_a.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert up.status_code == 201

        # Verify explainable match score:
        # job1: skills = 3/4 = 75, exp = 100 -> overall = round(0.75*75 + 0.25*100) = 81
        matches_resp = client_a.get(f"{MATCH_PREFIX}/jobs")
        assert matches_resp.status_code == 200
        matches = matches_resp.json()
        assert matches["has_resume"] is True
        j1_match = next(m for m in matches["items"] if m["job_id"] == job1["id"])
        assert j1_match["skills_score"] == 75
        assert j1_match["experience_score"] == 100
        assert j1_match["overall_score"] == 81
        assert set(j1_match["matched_skills"]) == {"Python", "FastAPI", "PostgreSQL"}
        assert j1_match["missing_skills"] == ["Docker"]
        assert len(j1_match["reasons"]) >= 2

        # User A adds "Docker" to custom skills -> job1 becomes 100%
        edit_resp = client_a.put(
            f"{MATCH_PREFIX}/resume/skills",
            json={"skills": ["Python", "FastAPI", "PostgreSQL", "Docker"]},
        )
        assert edit_resp.status_code == 200
        assert "Docker" in edit_resp.json()["custom_skills"]

        after_edit = client_a.get(
            f"{MATCH_PREFIX}/jobs",
            params={"min_score": 90, "experience_level": "Senior"},
        ).json()
        j1_after = next(m for m in after_edit["items"] if m["job_id"] == job1["id"])
        assert j1_after["overall_score"] == 100
        assert j1_after["missing_skills"] == []

        # User B still cannot see User A's resume or match results
        assert client_b.get(f"{MATCH_PREFIX}/resume").status_code == 404
        assert client_b.get(f"{MATCH_PREFIX}/jobs").json()["has_resume"] is False
