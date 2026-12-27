import asyncio
import uuid
import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from backend.app.core.config import settings
from backend.app.database.session import SessionLocal
from backend.app.integrations.jobs.base import (
    ArbeitnowJobProvider,
    ExternalJobDTO,
    RemotiveJobProvider,
    job_provider_registry,
)
from backend.app.main import app
from backend.app.models.job import Job, SavedJob
from backend.app.models.user import User

AUTH_PREFIX = f"{settings.API_V1_STR}/auth"
JOBS_PREFIX = f"{settings.API_V1_STR}/jobs"


def _unique_email() -> str:
    return f"sync-test-{uuid.uuid4().hex[:10]}@test.nexora.local"


def _register_client(email: str) -> TestClient:
    client = TestClient(app, base_url="https://testserver")
    resp = client.post(
        f"{AUTH_PREFIX}/register",
        json={"full_name": "Sync Tester", "email": email, "password": "StrongPassword123!"},
    )
    assert resp.status_code == 201, resp.text
    return client


@pytest.fixture(autouse=True)
def cleanup_sync_records():
    created_emails: list[str] = []
    created_job_ids: list[str] = []
    yield created_emails, created_job_ids
    with SessionLocal() as db:
        if created_job_ids:
            db.execute(delete(SavedJob).where(SavedJob.job_id.in_(created_job_ids)))
            db.execute(delete(Job).where(Job.id.in_(created_job_ids)))
        if created_emails:
            db.execute(delete(User).where(User.email.in_(created_emails)))
        db.commit()


def test_sync_requires_authentication():
    with TestClient(app, base_url="https://testserver") as client:
        resp = client.post(f"{JOBS_PREFIX}/sync", json={})
        assert resp.status_code == 401


def test_providers_include_free_public_adapters(cleanup_sync_records):
    created_emails, _ = cleanup_sync_records
    email = _unique_email()
    created_emails.append(email)

    with _register_client(email) as client:
        resp = client.get(f"{JOBS_PREFIX}/providers")
        assert resp.status_code == 200, resp.text
        by_name = {item["name"]: item for item in resp.json()}
        assert by_name["remotive"]["configured"] is True
        assert by_name["arbeitnow"]["configured"] is True
        assert "adzuna" in by_name


def test_remotive_and_arbeitnow_normalization(monkeypatch):
    class _FakeResponse:
        def __init__(self, payload: dict):
            self._payload = payload

        def raise_for_status(self) -> None:
            return None

        def json(self) -> dict:
            return self._payload

    async def fake_get(self, url: str, params=None, **kwargs):
        if "remotive.com" in url:
            return _FakeResponse(
                {
                    "jobs": [
                        {
                            "id": 901,
                            "title": "Senior Python Backend Engineer",
                            "company_name": "CloudNova",
                            "candidate_required_location": "Worldwide",
                            "job_type": "full_time",
                            "salary": "$140,000 - $170,000",
                            "description": "<p>Build <strong>FastAPI</strong> and PostgreSQL services.</p>",
                            "tags": ["Python", "FastAPI", "PostgreSQL"],
                            "url": "https://remotive.com/jobs/901",
                        }
                    ]
                }
            )
        return _FakeResponse(
            {
                "data": [
                    {
                        "slug": "staff-react-engineer-1",
                        "title": "Staff React Engineer",
                        "company_name": "EuroTech GmbH",
                        "location": "Berlin, Germany",
                        "remote": False,
                        "job_types": ["contract"],
                        "description": "<div>Lead TypeScript frontend architecture.</div>",
                        "tags": ["React", "TypeScript"],
                        "url": "https://www.arbeitnow.com/jobs/staff-react-engineer-1",
                    }
                ]
            }
        )

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)

    remotive_jobs = asyncio.run(RemotiveJobProvider().fetch_jobs(query="Python", limit=5))
    assert len(remotive_jobs) == 1
    assert isinstance(remotive_jobs[0], ExternalJobDTO)
    assert remotive_jobs[0].source == "remotive"
    assert remotive_jobs[0].external_id == "901"
    assert remotive_jobs[0].employment_type == "Full-time"
    assert remotive_jobs[0].workplace_type == "Remote"
    assert remotive_jobs[0].experience_level == "Senior"
    assert remotive_jobs[0].description == "Build FastAPI and PostgreSQL services."

    arbeitnow_jobs = asyncio.run(ArbeitnowJobProvider().fetch_jobs(query="React", limit=5))
    assert len(arbeitnow_jobs) == 1
    assert arbeitnow_jobs[0].source == "arbeitnow"
    assert arbeitnow_jobs[0].external_id == "staff-react-engineer-1"
    assert arbeitnow_jobs[0].employment_type == "Contract"
    assert arbeitnow_jobs[0].workplace_type == "On-site"
    assert arbeitnow_jobs[0].experience_level == "Lead"


def test_sync_imports_jobs_and_prevents_duplicates(monkeypatch, cleanup_sync_records):
    created_emails, created_job_ids = cleanup_sync_records
    email = _unique_email()
    created_emails.append(email)
    tag = uuid.uuid4().hex[:6]

    remotive_provider = job_provider_registry.get("remotive")
    arbeitnow_provider = job_provider_registry.get("arbeitnow")
    assert remotive_provider is not None and arbeitnow_provider is not None

    async def fake_remotive_fetch(query=None, location=None, limit=20):
        return [
            ExternalJobDTO(
                external_id=f"rem-{tag}",
                source="remotive",
                title=f"AI Platform Engineer {tag}",
                company="Nexora External Co",
                location="Worldwide",
                employment_type="Full-time",
                workplace_type="Remote",
                experience_level="Senior",
                description="Design scalable Python and PostgreSQL pipelines.",
                requirements=["Python", "PostgreSQL"],
                apply_url="https://remotive.com/example",
            )
        ]

    async def fake_arbeitnow_fetch(query=None, location=None, limit=20):
        # Includes one duplicate of the same job plus one unique job
        return [
            ExternalJobDTO(
                external_id=f"arb-dup-{tag}",
                source="arbeitnow",
                title=f"AI Platform Engineer {tag}",
                company="Nexora External Co",
                location="Worldwide",
                employment_type="Full-time",
                workplace_type="Remote",
                experience_level="Senior",
                description="Duplicate listing across boards.",
                requirements=["Python"],
                apply_url="https://arbeitnow.com/dup",
            ),
            ExternalJobDTO(
                external_id=f"arb-uniq-{tag}",
                source="arbeitnow",
                title=f"Frontend Architect {tag}",
                company="Berlin Systems",
                location="Berlin",
                employment_type="Full-time",
                workplace_type="Hybrid",
                experience_level="Lead",
                description="Build React + TypeScript career tools.",
                requirements=["React", "TypeScript"],
                apply_url="https://arbeitnow.com/uniq",
            ),
        ]

    monkeypatch.setattr(remotive_provider, "fetch_jobs", fake_remotive_fetch)
    monkeypatch.setattr(arbeitnow_provider, "fetch_jobs", fake_arbeitnow_fetch)

    with _register_client(email) as client:
        first_sync = client.post(f"{JOBS_PREFIX}/sync", json={"limit": 10})
        assert first_sync.status_code == 200, first_sync.text
        first_data = first_sync.json()
        assert first_data["fetched_count"] == 3
        assert first_data["imported_count"] == 2
        assert first_data["skipped_duplicates"] == 1
        assert set(first_data["providers_used"]) == {"remotive", "arbeitnow"}
        for job in first_data["jobs"]:
            created_job_ids.append(job["id"])
            assert job["source"] in {"remotive", "arbeitnow"}

        # Re-syncing the exact same batch must skip all duplicates
        second_sync = client.post(f"{JOBS_PREFIX}/sync", json={"limit": 10})
        assert second_sync.status_code == 200, second_sync.text
        second_data = second_sync.json()
        assert second_data["fetched_count"] == 3
        assert second_data["imported_count"] == 0
        assert second_data["skipped_duplicates"] == 3


def test_provider_failures_do_not_break_manual_jobs(monkeypatch, cleanup_sync_records):
    created_emails, created_job_ids = cleanup_sync_records
    email = _unique_email()
    created_emails.append(email)
    tag = uuid.uuid4().hex[:6]

    remotive_provider = job_provider_registry.get("remotive")
    arbeitnow_provider = job_provider_registry.get("arbeitnow")
    assert remotive_provider is not None and arbeitnow_provider is not None

    with _register_client(email) as client:
        manual = client.post(
            f"{JOBS_PREFIX}",
            json={
                "title": f"Manual Backend Role {tag}",
                "company": "Manual Corp",
                "location": "Austin, TX",
                "employment_type": "Full-time",
                "workplace_type": "Hybrid",
                "experience_level": "Mid",
                "description": "Manually added engineering role for resilience verification.",
                "requirements": ["FastAPI"],
            },
        )
        assert manual.status_code == 201, manual.text
        created_job_ids.append(manual.json()["id"])

        async def fail_fetch(*args, **kwargs):
            raise httpx.ConnectError("Simulated upstream outage")

        async def ok_arbeitnow(*args, **kwargs):
            return [
                ExternalJobDTO(
                    external_id=f"arb-ok-{tag}",
                    source="arbeitnow",
                    title=f"Resilient Engineer {tag}",
                    company="Steady GmbH",
                    location="Munich",
                    employment_type="Full-time",
                    workplace_type="On-site",
                    experience_level="Mid",
                    description="Partial sync still succeeds when one provider fails.",
                    requirements=["Python"],
                )
            ]

        monkeypatch.setattr(remotive_provider, "fetch_jobs", fail_fetch)
        monkeypatch.setattr(arbeitnow_provider, "fetch_jobs", ok_arbeitnow)

        partial = client.post(f"{JOBS_PREFIX}/sync", json={"limit": 5})
        assert partial.status_code == 200, partial.text
        partial_data = partial.json()
        assert partial_data["imported_count"] == 1
        assert partial_data["providers_used"] == ["arbeitnow"]
        assert len(partial_data["errors"]) == 1
        assert partial_data["errors"][0]["provider"] == "remotive"
        created_job_ids.extend(j["id"] for j in partial_data["jobs"])

        # Total failure returns 502, while manual job search remains unaffected
        monkeypatch.setattr(arbeitnow_provider, "fetch_jobs", fail_fetch)
        total_fail = client.post(f"{JOBS_PREFIX}/sync", json={"limit": 5})
        assert total_fail.status_code == 502

        manual_search = client.get(f"{JOBS_PREFIX}", params={"q": f"Manual Backend Role {tag}"})
        assert manual_search.status_code == 200
        assert manual_search.json()["total"] == 1
