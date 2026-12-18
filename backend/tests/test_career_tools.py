from datetime import date, timedelta
from io import BytesIO
import json
import uuid
from docx import Document
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from backend.app.ai.base import BaseLLMProvider
from backend.app.core.config import settings
from backend.app.database.session import SessionLocal
from backend.app.main import app
from backend.app.models.application import Application
from backend.app.models.career_tools import (
    CoverLetter,
    InterviewPrepSession,
    NotificationRead,
)
from backend.app.models.job import Job, SavedJob
from backend.app.models.resume import JobMatchResult, Resume
from backend.app.models.user import User

AUTH_PREFIX = f"{settings.API_V1_STR}/auth"
JOBS_PREFIX = f"{settings.API_V1_STR}/jobs"
MATCH_PREFIX = f"{settings.API_V1_STR}/matching"
APPS_PREFIX = f"{settings.API_V1_STR}/applications"
TOOLS_PREFIX = f"{settings.API_V1_STR}/career-tools"


def _unique_email(tag: str = "tools") -> str:
    return f"{tag}-{uuid.uuid4().hex[:10]}@test.careerpilot.local"


def _register_client(email: str, name: str = "Tools Tester") -> TestClient:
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


class _StubLLMProvider(BaseLLMProvider):
    async def generate_completion(
        self, prompt: str, system_instruction=None, temperature: float = 0.4, **kwargs
    ) -> str:
        if "JSON" in (system_instruction or ""):
            return json.dumps(
                {
                    "technical_questions": [
                        {
                            "question": "How do you structure async FastAPI endpoints?",
                            "suggested_answer": "Use dependency injection and pooled SQLAlchemy sessions.",
                        }
                    ],
                    "hr_questions": [
                        {
                            "question": "Tell me about a challenging backend migration.",
                            "suggested_answer": "Led PostgreSQL schema migrations with Alembic.",
                        }
                    ],
                    "preparation_tips": ["Review FastAPI async patterns and PostgreSQL indexing."],
                }
            )
        return "Dear Hiring Team, I bring experience in Python and FastAPI as detailed in my resume."


@pytest.fixture(autouse=True)
def cleanup_test_records():
    created_emails: list[str] = []
    created_job_ids: list[str] = []
    yield created_emails, created_job_ids
    with SessionLocal() as db:
        if created_emails:
            user_ids = [
                u.id
                for u in db.query(User).filter(User.email.in_(created_emails)).all()
            ]
            if user_ids:
                db.execute(delete(NotificationRead).where(NotificationRead.user_id.in_(user_ids)))
                db.execute(delete(InterviewPrepSession).where(InterviewPrepSession.user_id.in_(user_ids)))
                db.execute(delete(CoverLetter).where(CoverLetter.user_id.in_(user_ids)))
                db.execute(delete(Application).where(Application.user_id.in_(user_ids)))
                db.execute(delete(JobMatchResult).where(JobMatchResult.user_id.in_(user_ids)))
                db.execute(delete(SavedJob).where(SavedJob.user_id.in_(user_ids)))
                db.execute(delete(Resume).where(Resume.user_id.in_(user_ids)))
        if created_job_ids:
            db.execute(delete(Job).where(Job.id.in_(created_job_ids)))
        if created_emails:
            db.execute(delete(User).where(User.email.in_(created_emails)))
        db.commit()


def test_career_tools_require_authentication():
    with TestClient(app, base_url="https://testserver") as client:
        assert client.get(f"{TOOLS_PREFIX}/ai-status").status_code == 401
        assert client.get(f"{TOOLS_PREFIX}/analytics").status_code == 401
        assert client.get(f"{TOOLS_PREFIX}/skill-gaps").status_code == 401
        assert client.get(f"{TOOLS_PREFIX}/notifications").status_code == 401
        assert client.get(f"{TOOLS_PREFIX}/cover-letters").status_code == 401
        assert client.get(f"{TOOLS_PREFIX}/interviews").status_code == 401


def test_ai_unconfigured_returns_503_and_configured_persists_with_isolation(
    cleanup_test_records, monkeypatch
):
    created_emails, created_job_ids = cleanup_test_records
    email_a = _unique_email("aia")
    email_b = _unique_email("aib")
    created_emails.extend([email_a, email_b])
    tag = uuid.uuid4().hex[:6]

    with _register_client(email_a, "User A") as client_a, _register_client(email_b, "User B") as client_b:
        job = client_a.post(
            JOBS_PREFIX,
            json={
                "title": f"Backend Engineer {tag}",
                "company": f"Acme {tag}",
                "location": "Remote",
                "employment_type": "Full-time",
                "workplace_type": "Remote",
                "experience_level": "Senior",
                "description": "Build APIs with Python, FastAPI, PostgreSQL, and Docker.",
                "requirements": ["Python", "FastAPI", "PostgreSQL", "Docker"],
            },
        ).json()
        created_job_ids.append(job["id"])

        docx_bytes = _build_docx_bytes(
            "Senior Engineer with 6 years of experience in Python and FastAPI."
        )
        assert (
            client_a.post(
                f"{MATCH_PREFIX}/resume",
                files={
                    "file": (
                        "a.docx",
                        docx_bytes,
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    )
                },
            ).status_code
            == 201
        )

        # Unconfigured AI must return ai_configured=False and 503 (never fake content)
        monkeypatch.setattr(
            "backend.app.services.career_tools.get_configured_llm_provider",
            lambda: (None, None),
        )
        monkeypatch.setattr(
            "backend.app.api.v1.endpoints.career_tools.get_configured_llm_provider",
            lambda: (None, None),
        )
        status_resp = client_a.get(f"{TOOLS_PREFIX}/ai-status").json()
        assert status_resp["ai_configured"] is False
        assert (
            client_a.post(
                f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job["id"]}
            ).status_code
            == 503
        )
        assert (
            client_a.post(
                f"{TOOLS_PREFIX}/interviews/generate", json={"job_id": job["id"]}
            ).status_code
            == 503
        )

        # Configured AI provider stub -> generates, persists, allows edit & user isolation
        monkeypatch.setattr(
            "backend.app.services.career_tools.get_configured_llm_provider",
            lambda: (_StubLLMProvider(), "gemini"),
        )
        cl_resp = client_a.post(
            f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job["id"]}
        )
        assert cl_resp.status_code == 201, cl_resp.text
        cl_id = cl_resp.json()["id"]
        assert cl_resp.json()["provider"] == "gemini"

        edit_cl = client_a.put(
            f"{TOOLS_PREFIX}/cover-letters/{cl_id}",
            json={"content": "Updated tailored cover letter body with concrete details."},
        )
        assert edit_cl.status_code == 200
        assert "Updated tailored" in edit_cl.json()["content"]

        prep_resp = client_a.post(
            f"{TOOLS_PREFIX}/interviews/generate", json={"job_id": job["id"]}
        )
        assert prep_resp.status_code == 201, prep_resp.text
        prep_id = prep_resp.json()["id"]
        assert len(prep_resp.json()["technical_questions"]) == 1
        assert len(prep_resp.json()["hr_questions"]) == 1

        # User B isolation
        assert client_b.get(f"{TOOLS_PREFIX}/cover-letters").json() == []
        assert client_b.get(f"{TOOLS_PREFIX}/interviews").json() == []
        assert (
            client_b.put(
                f"{TOOLS_PREFIX}/cover-letters/{cl_id}", json={"content": "Hijack attempt"}
            ).status_code
            == 404
        )
        assert client_b.delete(f"{TOOLS_PREFIX}/interviews/{prep_id}").status_code == 404

        assert client_a.delete(f"{TOOLS_PREFIX}/cover-letters/{cl_id}").status_code == 200
        assert client_a.delete(f"{TOOLS_PREFIX}/interviews/{prep_id}").status_code == 200


def test_analytics_skill_gaps_and_notifications(cleanup_test_records):
    created_emails, created_job_ids = cleanup_test_records
    email_a = _unique_email("anala")
    email_b = _unique_email("analb")
    created_emails.extend([email_a, email_b])
    tag = uuid.uuid4().hex[:6]

    today = date.today()
    with _register_client(email_a, "User A") as client_a, _register_client(email_b, "User B") as client_b:
        # Create job with Docker & Kubernetes missing from User A's resume
        job = client_a.post(
            JOBS_PREFIX,
            json={
                "title": f"Platform Engineer {tag}",
                "company": f"ScaleCo {tag}",
                "location": "Remote",
                "employment_type": "Full-time",
                "workplace_type": "Remote",
                "experience_level": "Senior",
                "description": "Manage Python services with Docker and Kubernetes.",
                "requirements": ["Python", "Docker", "Kubernetes"],
            },
        ).json()
        created_job_ids.append(job["id"])

        docx_bytes = _build_docx_bytes("Backend Engineer with 5 years of experience in Python.")
        assert (
            client_a.post(
                f"{MATCH_PREFIX}/resume",
                files={
                    "file": (
                        "skills.docx",
                        docx_bytes,
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    )
                },
            ).status_code
            == 201
        )

        # Create 4 applications: 1 Wishlist, 1 Applied (overdue follow-up), 1 Interview (upcoming), 1 Offer
        client_a.post(
            APPS_PREFIX,
            json={"job_title": f"Role1 {tag}", "company": "Co1", "status": "Wishlist"},
        )
        client_a.post(
            APPS_PREFIX,
            json={
                "job_title": f"Role2 {tag}",
                "company": "Co2",
                "status": "Applied",
                "application_date": today.isoformat(),
                "follow_up_date": (today - timedelta(days=2)).isoformat(),
            },
        )
        client_a.post(
            APPS_PREFIX,
            json={
                "job_title": f"Role3 {tag}",
                "company": "Co3",
                "status": "Interview",
                "application_date": today.isoformat(),
                "interview_date": (today + timedelta(days=2)).isoformat(),
            },
        )
        client_a.post(
            APPS_PREFIX,
            json={
                "job_title": f"Role4 {tag}",
                "company": "Co4",
                "status": "Offer",
                "application_date": today.isoformat(),
            },
        )

        analytics = client_a.get(f"{TOOLS_PREFIX}/analytics").json()
        assert analytics["total_applications"] == 4
        assert analytics["submitted_applications"] == 3
        assert analytics["interview_count"] == 1
        assert analytics["offer_count"] == 1
        # 2 of 3 submitted reached Interview or Offer = 66.7%, 1 of 3 reached Offer = 33.3%
        assert analytics["interview_conversion_rate"] == 66.7
        assert analytics["offer_conversion_rate"] == 33.3
        assert len(analytics["activity_over_time"]) >= 1

        # Skill gaps include Docker & Kubernetes with verified official doc URLs
        gaps = client_a.get(f"{TOOLS_PREFIX}/skill-gaps").json()
        assert gaps["has_resume"] is True
        gap_map = {g["skill"]: g for g in gaps["items"]}
        assert "Docker" in gap_map
        assert gap_map["Docker"]["resource_url"] == "https://docs.docker.com/"
        assert "Kubernetes" in gap_map

        # Notifications: 1 overdue follow-up + 1 upcoming interview
        notifs = client_a.get(f"{TOOLS_PREFIX}/notifications").json()
        assert notifs["unread_count"] == 2
        types = {n["type"] for n in notifs["items"]}
        assert types == {"followup_overdue", "interview_upcoming"}

        first_key = notifs["items"][0]["key"]
        assert client_a.post(f"{TOOLS_PREFIX}/notifications/{first_key}/read").status_code == 200
        assert client_a.get(f"{TOOLS_PREFIX}/notifications").json()["unread_count"] == 1

        assert client_a.post(f"{TOOLS_PREFIX}/notifications/read-all").status_code == 200
        assert client_a.get(f"{TOOLS_PREFIX}/notifications").json()["unread_count"] == 0

        # User B isolation
        b_analytics = client_b.get(f"{TOOLS_PREFIX}/analytics").json()
        assert b_analytics["total_applications"] == 0
        assert client_b.get(f"{TOOLS_PREFIX}/notifications").json()["unread_count"] == 0
