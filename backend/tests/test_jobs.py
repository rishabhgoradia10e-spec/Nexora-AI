import uuid
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from backend.app.core.config import settings
from backend.app.database.session import SessionLocal
from backend.app.main import app
from backend.app.models.job import Job, SavedJob
from backend.app.models.user import User

AUTH_PREFIX = f"{settings.API_V1_STR}/auth"
JOBS_PREFIX = f"{settings.API_V1_STR}/jobs"


def _unique_email(tag: str = "jobtest") -> str:
    return f"{tag}-{uuid.uuid4().hex[:10]}@test.careerpilot.local"


def _register_client(email: str, name: str = "Job Tester") -> TestClient:
    client = TestClient(app, base_url="https://testserver")
    resp = client.post(
        f"{AUTH_PREFIX}/register",
        json={"full_name": name, "email": email, "password": "StrongPassword123!"},
    )
    assert resp.status_code == 201, resp.text
    return client


@pytest.fixture(autouse=True)
def cleanup_test_records():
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


def test_jobs_require_authentication():
    with TestClient(app, base_url="https://testserver") as client:
        assert client.get(JOBS_PREFIX).status_code == 401
        assert client.get(f"{JOBS_PREFIX}/saved").status_code == 401
        assert client.get(f"{JOBS_PREFIX}/providers").status_code == 401
        assert (
            client.post(
                JOBS_PREFIX,
                json={
                    "title": "Backend Engineer",
                    "company": "Acme Corp",
                    "location": "Remote",
                    "employment_type": "Full-time",
                    "workplace_type": "Remote",
                    "experience_level": "Senior",
                    "description": "Build scalable Python APIs with FastAPI and PostgreSQL.",
                },
            ).status_code
            == 401
        )


def test_create_job_validation_and_duplicate_detection(cleanup_test_records):
    created_emails, created_job_ids = cleanup_test_records
    email = _unique_email("creator")
    created_emails.append(email)
    tag = uuid.uuid4().hex[:6]

    with _register_client(email) as client:
        bad_url = client.post(
            JOBS_PREFIX,
            json={
                "title": f"Backend Engineer {tag}",
                "company": "Acme Corp",
                "location": "San Francisco, CA",
                "employment_type": "Full-time",
                "workplace_type": "Hybrid",
                "experience_level": "Senior",
                "description": "Build scalable Python APIs with FastAPI and PostgreSQL.",
                "apply_url": "ftp://invalid.example.com",
            },
        )
        assert bad_url.status_code == 422

        payload = {
            "title": f"Backend Engineer {tag}",
            "company": "Acme Corp",
            "location": "San Francisco, CA",
            "employment_type": "Full-time",
            "workplace_type": "Hybrid",
            "experience_level": "Senior",
            "salary_range": "$150k - $180k",
            "description": "Build scalable Python APIs with FastAPI and PostgreSQL.",
            "requirements": ["Python", "FastAPI", "PostgreSQL"],
            "apply_url": "https://acme.example.com/jobs/backend",
        }
        created = client.post(JOBS_PREFIX, json=payload)
        assert created.status_code == 201, created.text
        job = created.json()
        created_job_ids.append(job["id"])
        assert job["title"] == payload["title"]
        assert job["source"] == "manual"
        assert job["is_saved"] is False

        # Duplicate detection (case/whitespace insensitive)
        dup_payload = {
            **payload,
            "title": f"  backend   engineer {tag} ",
            "company": "acme corp",
        }
        dup = client.post(JOBS_PREFIX, json=dup_payload)
        assert dup.status_code == 409


def test_search_filters_pagination_and_detail(cleanup_test_records):
    created_emails, created_job_ids = cleanup_test_records
    email = _unique_email("searcher")
    created_emails.append(email)
    tag = uuid.uuid4().hex[:6]

    jobs_to_create = [
        {
            "title": f"Senior Python Engineer {tag}",
            "company": f"Nebula Systems {tag}",
            "location": "Austin, TX",
            "employment_type": "Full-time",
            "workplace_type": "Remote",
            "experience_level": "Senior",
            "description": "Lead backend services in Python and PostgreSQL.",
            "requirements": ["Python", "PostgreSQL"],
        },
        {
            "title": f"Frontend React Developer {tag}",
            "company": f"Vertex Labs {tag}",
            "location": "New York, NY",
            "employment_type": "Contract",
            "workplace_type": "Hybrid",
            "experience_level": "Mid",
            "description": "Build modern TypeScript and React interfaces.",
            "requirements": ["React", "TypeScript"],
        },
        {
            "title": f"Junior Data Analyst {tag}",
            "company": f"Orbit AI {tag}",
            "location": "Seattle, WA",
            "employment_type": "Part-time",
            "workplace_type": "On-site",
            "experience_level": "Entry",
            "description": "Analyze product metrics and SQL dashboards.",
            "requirements": ["SQL", "Python"],
        },
    ]

    with _register_client(email) as client:
        for item in jobs_to_create:
            resp = client.post(JOBS_PREFIX, json=item)
            assert resp.status_code == 201, resp.text
            created_job_ids.append(resp.json()["id"])

        # Search by company / location / title / skills scoped by unique tag
        by_title = client.get(JOBS_PREFIX, params={"q": f"Python Engineer {tag}"})
        assert by_title.status_code == 200
        assert by_title.json()["total"] == 1
        assert by_title.json()["items"][0]["company"] == f"Nebula Systems {tag}"

        by_skill = client.get(JOBS_PREFIX, params={"q": "TypeScript"})
        assert by_skill.status_code == 200
        assert any(j["company"] == f"Vertex Labs {tag}" for j in by_skill.json()["items"])

        by_location = client.get(JOBS_PREFIX, params={"q": "New York", "workplace_type": "Hybrid"})
        assert by_location.status_code == 200
        assert any(j["company"] == f"Vertex Labs {tag}" for j in by_location.json()["items"])

        # Filter by employment_type and experience_level
        filtered = client.get(
            JOBS_PREFIX,
            params={
                "q": tag,
                "employment_type": "Part-time",
                "experience_level": "Entry",
            },
        )
        assert filtered.status_code == 200
        assert filtered.json()["total"] == 1
        assert filtered.json()["items"][0]["title"] == f"Junior Data Analyst {tag}"

        # Pagination
        page1 = client.get(JOBS_PREFIX, params={"q": tag, "page": 1, "page_size": 2})
        page2 = client.get(JOBS_PREFIX, params={"q": tag, "page": 2, "page_size": 2})
        assert page1.status_code == 200 and page2.status_code == 200
        assert page1.json()["total"] == 3
        assert page1.json()["total_pages"] == 2
        assert len(page1.json()["items"]) == 2
        assert len(page2.json()["items"]) == 1

        # Detail view
        target_id = created_job_ids[0]
        detail = client.get(f"{JOBS_PREFIX}/{target_id}")
        assert detail.status_code == 200
        assert detail.json()["id"] == target_id
        assert client.get(f"{JOBS_PREFIX}/nonexistent-id").status_code == 404


def test_save_unsave_and_user_isolation(cleanup_test_records):
    created_emails, created_job_ids = cleanup_test_records
    email_a = _unique_email("usera")
    email_b = _unique_email("userb")
    created_emails.extend([email_a, email_b])
    tag = uuid.uuid4().hex[:6]

    with _register_client(email_a, "User A") as client_a, _register_client(email_b, "User B") as client_b:
        create_resp = client_a.post(
            JOBS_PREFIX,
            json={
                "title": f"Staff Platform Engineer {tag}",
                "company": f"CloudScale {tag}",
                "location": "Remote",
                "employment_type": "Full-time",
                "workplace_type": "Remote",
                "experience_level": "Lead",
                "description": "Design resilient distributed cloud infrastructure.",
                "requirements": ["Kubernetes", "Go", "PostgreSQL"],
            },
        )
        assert create_resp.status_code == 201
        job_id = create_resp.json()["id"]
        created_job_ids.append(job_id)

        # User A saves the job
        save_resp = client_a.post(f"{JOBS_PREFIX}/{job_id}/save")
        assert save_resp.status_code == 200
        assert save_resp.json()["is_saved"] is True

        # User A sees it in /saved; User B does NOT
        saved_a = client_a.get(f"{JOBS_PREFIX}/saved")
        saved_b = client_b.get(f"{JOBS_PREFIX}/saved")
        assert saved_a.status_code == 200 and saved_b.status_code == 200
        assert any(j["id"] == job_id for j in saved_a.json()["items"])
        assert saved_b.json()["total"] == 0

        # User B sees is_saved=False on job detail
        detail_b = client_b.get(f"{JOBS_PREFIX}/{job_id}")
        assert detail_b.status_code == 200
        assert detail_b.json()["is_saved"] is False

        # User B calling unsave does NOT affect User A's saved job
        unsave_b = client_b.delete(f"{JOBS_PREFIX}/{job_id}/save")
        assert unsave_b.status_code == 200
        assert client_a.get(f"{JOBS_PREFIX}/{job_id}").json()["is_saved"] is True

        # User A unsaves the job
        unsave_a = client_a.delete(f"{JOBS_PREFIX}/{job_id}/save")
        assert unsave_a.status_code == 200
        assert unsave_a.json()["is_saved"] is False
        assert client_a.get(f"{JOBS_PREFIX}/saved").json()["total"] == 0

        # Providers endpoint returns adapter registry status
        providers = client_a.get(f"{JOBS_PREFIX}/providers")
        assert providers.status_code == 200
        assert len(providers.json()) >= 1
        assert providers.json()[0]["name"] == "adzuna"
