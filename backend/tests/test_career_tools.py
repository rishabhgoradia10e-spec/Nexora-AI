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


def test_llm_provider_selection_gemini_primary_and_key_sanitization(monkeypatch):
    import asyncio
    import httpx
    from backend.app.ai.llm_provider import (
        AIProviderError,
        AnthropicLLMProvider,
        GeminiLLMProvider,
        OpenAILLMProvider,
        get_configured_llm_provider,
    )

    monkeypatch.setattr(settings, "AI_PROVIDER", "auto")
    monkeypatch.setattr(settings, "AI_MODEL", "")
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "fake-gemini-secret")
    monkeypatch.setattr(settings, "OPENAI_API_KEY", "fake-openai-secret")
    monkeypatch.setattr(settings, "ANTHROPIC_API_KEY", "fake-anthropic-secret")

    provider, name = get_configured_llm_provider()
    assert name == "gemini"
    assert isinstance(provider, GeminiLLMProvider)

    monkeypatch.setattr(settings, "AI_PROVIDER", "openai")
    provider, name = get_configured_llm_provider()
    assert name == "openai"
    assert isinstance(provider, OpenAILLMProvider)

    monkeypatch.setattr(settings, "AI_PROVIDER", "anthropic")
    provider, name = get_configured_llm_provider()
    assert name == "anthropic"
    assert isinstance(provider, AnthropicLLMProvider)

    # Ensure Gemini sends API key via header (not URL) and sanitizes 401 errors
    captured: dict[str, object] = {}

    class _FakeUnauthorizedResp:
        status_code = 401

        def raise_for_status(self):
            req = httpx.Request("POST", "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent")
            raise httpx.HTTPStatusError("401 Unauthorized", request=req, response=httpx.Response(401, request=req))

    async def fake_post(self, url, headers=None, json=None, **kwargs):
        captured["url"] = url
        captured["headers"] = headers or {}
        return _FakeUnauthorizedResp()

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_post)
    gemini = GeminiLLMProvider(api_key="super-secret-gemini-key")
    with pytest.raises(AIProviderError) as exc_info:
        asyncio.run(gemini.generate_completion("hello"))

    assert "?key=" not in str(captured["url"])
    assert captured["headers"]["x-goog-api-key"] == "super-secret-gemini-key"
    assert exc_info.value.status_code == 503
    assert "super-secret-gemini-key" not in str(exc_info.value)


def test_cover_letter_and_interview_with_gemini_provider_and_invalid_key_handling(
    monkeypatch, cleanup_test_records
):
    import httpx
    from backend.app.ai.llm_provider import GeminiLLMProvider

    created_emails, created_job_ids = cleanup_test_records
    email = _unique_email("gemini-flow")
    created_emails.append(email)

    monkeypatch.setattr(settings, "AI_PROVIDER", "gemini")
    monkeypatch.setattr(settings, "AI_MODEL", "")
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "test-only-gemini-key")

    class _FakeSuccessResp:
        def __init__(self, text: str):
            self._text = text

        def raise_for_status(self):
            return None

        def json(self):
            return {"candidates": [{"content": {"parts": [{"text": self._text}]}}]}

    async def fake_gemini_post(self, url, headers=None, json=None, **kwargs):
        assert "?key=" not in url
        assert (headers or {}).get("x-goog-api-key") == "test-only-gemini-key"
        sys_parts = (json or {}).get("systemInstruction", {}).get("parts", [])
        sys_text = sys_parts[0]["text"] if sys_parts else ""
        if "JSON" in sys_text:
            return _FakeSuccessResp(
                '{"technical_questions":[{"question":"Explain FastAPI DI","suggested_answer":"Use Depends()"}],"hr_questions":[{"question":"Describe ownership","suggested_answer":"Built PostgreSQL modules"}],"preparation_tips":["Review FastAPI"]}'
            )
        return _FakeSuccessResp("Dear Team, I am excited to apply using my Python and FastAPI background.")

    monkeypatch.setattr(httpx.AsyncClient, "post", fake_gemini_post)

    with _register_client(email, "Gemini Candidate") as client:
        status_resp = client.get(f"{TOOLS_PREFIX}/ai-status")
        assert status_resp.status_code == 200
        assert status_resp.json()["ai_configured"] is True
        assert status_resp.json()["provider"] == "gemini"

        upload = client.post(
            f"{MATCH_PREFIX}/resume",
            files={
                "file": (
                    "resume.docx",
                    _build_docx_bytes("Senior Engineer with Python, FastAPI, PostgreSQL"),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert upload.status_code == 201, upload.text

        job_resp = client.post(
            JOBS_PREFIX,
            json={
                "title": "Backend Engineer",
                "company": "GeminiTest Corp",
                "location": "Remote",
                "employment_type": "Full-time",
                "workplace_type": "Remote",
                "experience_level": "Senior",
                "description": "Build FastAPI and PostgreSQL APIs.",
                "requirements": ["Python", "FastAPI", "PostgreSQL"],
            },
        )
        assert job_resp.status_code == 201, job_resp.text
        job_id = job_resp.json()["id"]
        created_job_ids.append(job_id)

        cl = client.post(f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job_id})
        assert cl.status_code == 201, cl.text
        assert cl.json()["provider"] == "gemini"
        assert "Python and FastAPI" in cl.json()["content"]

        prep = client.post(f"{TOOLS_PREFIX}/interviews/generate", json={"job_id": job_id})
        assert prep.status_code == 201, prep.text
        assert prep.json()["provider"] == "gemini"
        assert len(prep.json()["technical_questions"]) == 1

        # Simulate upstream 401 invalid API key: must return clean 503 without crashing or leaking key
        class _Fake401Resp:
            def raise_for_status(self):
                req = httpx.Request("POST", "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent")
                raise httpx.HTTPStatusError("401", request=req, response=httpx.Response(401, request=req))

        async def fake_invalid_post(self, url, headers=None, json=None, **kwargs):
            return _Fake401Resp()

        monkeypatch.setattr(httpx.AsyncClient, "post", fake_invalid_post)
        err_resp = client.post(f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job_id})
        assert err_resp.status_code == 503
        assert "test-only-gemini-key" not in err_resp.text


def test_gemini_transient_timeout_recovers_and_persistent_timeout_returns_504(
    monkeypatch, cleanup_test_records
):
    import httpx
    from backend.app.ai import llm_provider

    created_emails, created_job_ids = cleanup_test_records
    email = _unique_email("gemini-timeout")
    created_emails.append(email)

    monkeypatch.setattr(settings, "AI_PROVIDER", "gemini")
    monkeypatch.setattr(settings, "AI_MODEL", "")
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "timeout-test-gemini-key")
    monkeypatch.setattr(llm_provider, "LLM_RETRY_DELAYS", (0.0, 0.0))

    class _FakeOkResp:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "candidates": [
                    {"content": {"parts": [{"text": "Recovered after transient timeout."}]}}
                ]
            }

    attempts = {"count": 0}

    async def fake_flaky_post(self, url, headers=None, json=None, **kwargs):
        attempts["count"] += 1
        if attempts["count"] == 1:
            raise httpx.ReadTimeout("Simulated transient read timeout")
        return _FakeOkResp()

    with _register_client(email, "Timeout Tester") as client:
        upload = client.post(
            f"{MATCH_PREFIX}/resume",
            files={
                "file": (
                    "resume.docx",
                    _build_docx_bytes("Backend Engineer with Python and FastAPI"),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert upload.status_code == 201, upload.text

        job_resp = client.post(
            JOBS_PREFIX,
            json={
                "title": "Python Engineer",
                "company": "RetryCorp",
                "location": "Remote",
                "employment_type": "Full-time",
                "workplace_type": "Remote",
                "experience_level": "Mid",
                "description": "FastAPI backend engineering.",
                "requirements": ["Python", "FastAPI"],
            },
        )
        assert job_resp.status_code == 201, job_resp.text
        job_id = job_resp.json()["id"]
        created_job_ids.append(job_id)

        # Transient timeout on attempt 1 recovers on attempt 2
        monkeypatch.setattr(httpx.AsyncClient, "post", fake_flaky_post)
        ok_resp = client.post(f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job_id})
        assert ok_resp.status_code == 201, ok_resp.text
        assert attempts["count"] == 2
        assert "Recovered after transient timeout." in ok_resp.json()["content"]

        # Persistent timeout across all bounded attempts returns 504 without leaking secret
        attempts["count"] = 0

        async def fake_always_timeout(self, url, headers=None, json=None, **kwargs):
            attempts["count"] += 1
            raise httpx.ReadTimeout("Simulated persistent read timeout")

        monkeypatch.setattr(httpx.AsyncClient, "post", fake_always_timeout)
        timeout_resp = client.post(f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job_id})
        assert timeout_resp.status_code == 504
        assert attempts["count"] == llm_provider.LLM_MAX_ATTEMPTS
        assert "timed out" in timeout_resp.text.lower()
        assert "timeout-test-gemini-key" not in timeout_resp.text


def test_gemini_intermittent_429_recovers_and_25_disables_thinking(
    monkeypatch, cleanup_test_records
):
    import httpx
    from backend.app.ai import llm_provider

    created_emails, created_job_ids = cleanup_test_records
    email = _unique_email("gemini-429")
    created_emails.append(email)

    monkeypatch.setattr(settings, "AI_PROVIDER", "gemini")
    monkeypatch.setattr(settings, "AI_MODEL", "gemini-2.5-flash")
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "rate-limit-test-key")
    monkeypatch.setattr(llm_provider, "LLM_RETRY_DELAYS", (0.0, 0.0))

    class _Fake429Resp:
        status_code = 429
        headers = {"retry-after": "0"}

        def raise_for_status(self):
            req = httpx.Request("POST", "https://generativelanguage.googleapis.com")
            raise httpx.HTTPStatusError("429", request=req, response=httpx.Response(429, request=req))

    class _FakeOkResp:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "candidates": [
                    {"content": {"parts": [{"text": "Generated after 429 retry."}]}}
                ]
            }

    state = {"count": 0, "last_body": None}

    async def fake_rate_limited_once(self, url, headers=None, json=None, **kwargs):
        state["count"] += 1
        state["last_body"] = json
        if state["count"] == 1:
            return _Fake429Resp()
        return _FakeOkResp()

    with _register_client(email, "Rate Limit Tester") as client:
        upload = client.post(
            f"{MATCH_PREFIX}/resume",
            files={
                "file": (
                    "resume.docx",
                    _build_docx_bytes("Engineer with Python and PostgreSQL"),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert upload.status_code == 201, upload.text

        job_resp = client.post(
            JOBS_PREFIX,
            json={
                "title": "Platform Engineer",
                "company": "LimitCorp",
                "location": "Remote",
                "employment_type": "Full-time",
                "workplace_type": "Remote",
                "experience_level": "Senior",
                "description": "Python and PostgreSQL systems.",
                "requirements": ["Python", "PostgreSQL"],
            },
        )
        assert job_resp.status_code == 201, job_resp.text
        job_id = job_resp.json()["id"]
        created_job_ids.append(job_id)

        monkeypatch.setattr(httpx.AsyncClient, "post", fake_rate_limited_once)
        ok_resp = client.post(f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job_id})
        assert ok_resp.status_code == 201, ok_resp.text
        assert state["count"] == 2
        assert state["last_body"]["generationConfig"]["thinkingConfig"] == {"thinkingBudget": 0}
        assert "Generated after 429 retry." in ok_resp.json()["content"]

        # Persistent 429 returns 429 cleanly without leaking secret
        async def fake_always_429(self, url, headers=None, json=None, **kwargs):
            return _Fake429Resp()

        monkeypatch.setattr(httpx.AsyncClient, "post", fake_always_429)
        err_resp = client.post(f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job_id})
        assert err_resp.status_code == 429
        assert "rate-limit-test-key" not in err_resp.text


def test_quota_exhaustion_cooldown_network_error_and_configured_fallback(
    monkeypatch, cleanup_test_records
):
    import httpx
    from backend.app.ai import llm_provider
    from backend.app.services import career_tools as career_tools_service

    created_emails, created_job_ids = cleanup_test_records
    email = _unique_email("gemini-fallback")
    created_emails.append(email)

    monkeypatch.setattr(settings, "AI_PROVIDER", "gemini")
    monkeypatch.setattr(settings, "AI_MODEL", "gemini-3.5-flash-lite")
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "quota-gemini-key")
    monkeypatch.setattr(settings, "OPENAI_API_KEY", "")
    monkeypatch.setattr(settings, "ANTHROPIC_API_KEY", "")
    monkeypatch.setattr(llm_provider, "LLM_RETRY_DELAYS", (0.0, 0.0))
    career_tools_service._USER_COOLDOWN_UNTIL.clear()

    class _FakeQuota429Resp:
        status_code = 429
        headers = {}
        text = '{"error":{"code":429,"message":"Quota exceeded for quota metric GenerateContentRequestsPerDay"}}'

        def json(self):
            return {
                "error": {
                    "code": 429,
                    "message": "Quota exceeded for quota metric GenerateContentRequestsPerDay",
                }
            }

        def raise_for_status(self):
            req = httpx.Request("POST", "https://generativelanguage.googleapis.com")
            raise httpx.HTTPStatusError(
                "429",
                request=req,
                response=httpx.Response(429, request=req, text=self.text),
            )

    class _FakeOpenAIOkResp:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "choices": [
                    {
                        "message": {
                            "content": "Dear Team, generated via OpenAI fallback."
                        }
                    }
                ]
            }

    calls = {"gemini": 0, "openai": 0}

    async def fake_post_router(self, url, headers=None, json=None, **kwargs):
        if "generativelanguage.googleapis.com" in url:
            calls["gemini"] += 1
            return _FakeQuota429Resp()
        if "api.openai.com" in url:
            calls["openai"] += 1
            return _FakeOpenAIOkResp()
        raise AssertionError(f"Unexpected URL: {url}")

    with _register_client(email, "Fallback Tester") as client:
        upload = client.post(
            f"{MATCH_PREFIX}/resume",
            files={
                "file": (
                    "resume.docx",
                    _build_docx_bytes("Engineer with Python, FastAPI, PostgreSQL"),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert upload.status_code == 201, upload.text

        job_resp = client.post(
            JOBS_PREFIX,
            json={
                "title": "Backend Engineer",
                "company": "QuotaTest Corp",
                "location": "Remote",
                "employment_type": "Full-time",
                "workplace_type": "Remote",
                "experience_level": "Senior",
                "description": "FastAPI and PostgreSQL systems.",
                "requirements": ["Python", "FastAPI"],
            },
        )
        assert job_resp.status_code == 201, job_resp.text
        job_id = job_resp.json()["id"]
        created_job_ids.append(job_id)

        # 1. Exhausted daily quota with no fallback configured: must NOT retry (1 Gemini call) and sets cooldown
        monkeypatch.setattr(httpx.AsyncClient, "post", fake_post_router)
        first_err = client.post(f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job_id})
        assert first_err.status_code == 429
        assert calls["gemini"] == 1
        assert calls["openai"] == 0
        assert "limit reached" in first_err.text.lower()
        assert first_err.headers.get("retry-after") is not None
        assert "quota-gemini-key" not in first_err.text

        # 2. Immediate second call hits local per-user cooldown without calling Gemini again
        second_err = client.post(f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job_id})
        assert second_err.status_code == 429
        assert calls["gemini"] == 1
        assert "wait" in second_err.text.lower()

        # 3. Clear cooldown and enable configured OpenAI fallback -> succeeds via OpenAI
        career_tools_service._USER_COOLDOWN_UNTIL.clear()
        monkeypatch.setattr(settings, "OPENAI_API_KEY", "fallback-openai-key")
        fallback_ok = client.post(f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job_id})
        assert fallback_ok.status_code == 201, fallback_ok.text
        assert fallback_ok.json()["provider"] == "openai"
        assert "OpenAI fallback" in fallback_ok.json()["content"]
        assert calls["openai"] == 1

        # 4. Network failure across all providers returns clean 502 without leaking keys
        monkeypatch.setattr(settings, "OPENAI_API_KEY", "")

        async def fake_connect_error(self, url, headers=None, json=None, **kwargs):
            raise httpx.ConnectError("Network unreachable")

        monkeypatch.setattr(httpx.AsyncClient, "post", fake_connect_error)
        net_err = client.post(f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job_id})
        assert net_err.status_code == 502
        assert "unreachable" in net_err.text.lower()
        assert "quota-gemini-key" not in net_err.text


def test_gemini_three_attempts_increasing_delay_and_busy_messages(
    monkeypatch, cleanup_test_records
):
    import httpx
    from backend.app.ai import llm_provider

    created_emails, created_job_ids = cleanup_test_records
    email = _unique_email("gemini-3try")
    created_emails.append(email)

    monkeypatch.setattr(settings, "AI_PROVIDER", "gemini")
    monkeypatch.setattr(settings, "AI_MODEL", "")
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "three-try-secret-key")

    sleep_calls: list[float] = []

    async def fake_sleep(seconds: float) -> None:
        sleep_calls.append(seconds)

    monkeypatch.setattr(llm_provider.asyncio, "sleep", fake_sleep)

    class _FakeStatusResp:
        def __init__(self, code: int, msg: str):
            self.status_code = code
            self.headers = {}
            self.text = json.dumps({"error": {"code": code, "message": msg}})
            self._msg = msg

        def json(self):
            return {"error": {"code": self.status_code, "message": self._msg}}

        def raise_for_status(self):
            req = httpx.Request("POST", "https://generativelanguage.googleapis.com")
            raise httpx.HTTPStatusError(
                str(self.status_code),
                request=req,
                response=httpx.Response(self.status_code, request=req, text=self.text),
            )

    class _FakeOkPrepResp:
        status_code = 200

        def raise_for_status(self):
            return None

        def json(self):
            return {
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {
                                    "text": json.dumps(
                                        {
                                            "technical_questions": [
                                                {
                                                    "question": "Explain PostgreSQL indexing.",
                                                    "suggested_answer": "Use B-tree indexes on filtered columns.",
                                                }
                                            ],
                                            "hr_questions": [
                                                {
                                                    "question": "Tell me about a project.",
                                                    "suggested_answer": "Built Nexora AI.",
                                                }
                                            ],
                                            "preparation_tips": ["Review FastAPI async endpoints."],
                                        }
                                    )
                                }
                            ]
                        }
                    }
                ]
            }

    attempts = {"count": 0, "urls": []}

    async def fake_503_then_500_then_ok(self, url, headers=None, json=None, **kwargs):
        attempts["count"] += 1
        attempts["urls"].append(url)
        if attempts["count"] == 1:
            return _FakeStatusResp(503, "Service temporarily overloaded")
        if attempts["count"] == 2:
            return _FakeStatusResp(500, "Internal transient error")
        return _FakeOkPrepResp()

    with _register_client(email, "Three Try Tester") as client:
        upload = client.post(
            f"{MATCH_PREFIX}/resume",
            files={
                "file": (
                    "resume.docx",
                    _build_docx_bytes("Backend Engineer with Python, FastAPI, PostgreSQL"),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert upload.status_code == 201, upload.text

        job_resp = client.post(
            JOBS_PREFIX,
            json={
                "title": "Backend Engineer",
                "company": "RetryLabs",
                "location": "Remote",
                "employment_type": "Full-time",
                "workplace_type": "Remote",
                "experience_level": "Senior",
                "description": "Python and PostgreSQL.",
                "requirements": ["Python", "PostgreSQL"],
            },
        )
        assert job_resp.status_code == 201, job_resp.text
        job_id = job_resp.json()["id"]
        created_job_ids.append(job_id)

        # 503 -> wait 2.0s -> 500 -> wait 4.0s -> 200 OK using gemini-3.5-flash-lite
        monkeypatch.setattr(httpx.AsyncClient, "post", fake_503_then_500_then_ok)
        ok_prep = client.post(f"{TOOLS_PREFIX}/interviews/generate", json={"job_id": job_id})
        assert ok_prep.status_code == 201, ok_prep.text
        assert attempts["count"] == 3
        assert sleep_calls == [2.0, 4.0]
        assert llm_provider.DEFAULT_GEMINI_MODEL in attempts["urls"][0]

        # 400 Bad Request must NOT retry (1 attempt only)
        attempts["count"] = 0
        sleep_calls.clear()

        async def fake_400(self, url, headers=None, json=None, **kwargs):
            attempts["count"] += 1
            return _FakeStatusResp(400, "Invalid prompt payload")

        monkeypatch.setattr(httpx.AsyncClient, "post", fake_400)
        bad_req = client.post(f"{TOOLS_PREFIX}/cover-letters/generate", json={"job_id": job_id})
        assert bad_req.status_code == 502
        assert attempts["count"] == 1
        assert sleep_calls == []

        # Persistent 503 across all 3 attempts returns clear "temporarily busy" message
        attempts["count"] = 0
        sleep_calls.clear()

        async def fake_always_503(self, url, headers=None, json=None, **kwargs):
            attempts["count"] += 1
            return _FakeStatusResp(503, "Model overloaded")

        monkeypatch.setattr(httpx.AsyncClient, "post", fake_always_503)
        busy_resp = client.post(f"{TOOLS_PREFIX}/interviews/generate", json={"job_id": job_id})
        assert busy_resp.status_code == 503
        assert attempts["count"] == 3
        assert sleep_calls == [2.0, 4.0]
        assert "temporarily busy" in busy_resp.text.lower()
        assert "three-try-secret-key" not in busy_resp.text
