import uuid
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from backend.app.core.config import settings
from backend.app.database.session import SessionLocal
from backend.app.main import app
from backend.app.models.application import Application
from backend.app.models.job import Job
from backend.app.models.user import User

AUTH_PREFIX = f"{settings.API_V1_STR}/auth"
JOBS_PREFIX = f"{settings.API_V1_STR}/jobs"
APPS_PREFIX = f"{settings.API_V1_STR}/applications"


def _unique_email(tag: str = "apptest") -> str:
    return f"{tag}-{uuid.uuid4().hex[:10]}@test.careerpilot.local"


def _register_client(email: str, name: str = "App Tester") -> TestClient:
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
        if created_emails:
            user_ids = [
                u.id
                for u in db.query(User).filter(User.email.in_(created_emails)).all()
            ]
            if user_ids:
                db.execute(delete(Application).where(Application.user_id.in_(user_ids)))
        if created_job_ids:
            db.execute(delete(Job).where(Job.id.in_(created_job_ids)))
        if created_emails:
            db.execute(delete(User).where(User.email.in_(created_emails)))
        db.commit()


def test_applications_require_authentication():
    with TestClient(app, base_url="https://testserver") as client:
        assert client.get(APPS_PREFIX).status_code == 401
        assert (
            client.post(
                APPS_PREFIX,
                json={"job_title": "Backend Engineer", "company": "Acme", "status": "Applied"},
            ).status_code
            == 401
        )
        assert client.get(f"{APPS_PREFIX}/some-id").status_code == 401
        assert (
            client.patch(f"{APPS_PREFIX}/some-id/status", json={"status": "Offer"}).status_code
            == 401
        )
        assert client.delete(f"{APPS_PREFIX}/some-id").status_code == 401


def test_crud_status_transitions_and_duplicate_prevention(cleanup_test_records):
    created_emails, created_job_ids = cleanup_test_records
    email = _unique_email("crud")
    created_emails.append(email)
    tag = uuid.uuid4().hex[:6]

    with _register_client(email) as client:
        # Create manual application
        create_resp = client.post(
            APPS_PREFIX,
            json={
                "job_title": f"Backend Engineer {tag}",
                "company": f"Acme {tag}",
                "location": "Remote",
                "status": "Wishlist",
                "job_url": "https://acme.example.com/jobs/1",
                "notes": "Strong FastAPI fit",
                "follow_up_date": "2026-12-18",
            },
        )
        assert create_resp.status_code == 201, create_resp.text
        app_data = create_resp.json()
        app_id = app_data["id"]
        assert app_data["status"] == "Wishlist"
        assert app_data["follow_up_date"] == "2026-12-18"

        # Duplicate manual application rejected
        dup_manual = client.post(
            APPS_PREFIX,
            json={
                "job_title": f"backend engineer {tag}",
                "company": f"acme {tag}",
                "status": "Applied",
            },
        )
        assert dup_manual.status_code == 409

        # Edit details
        edit_resp = client.put(
            f"{APPS_PREFIX}/{app_id}",
            json={
                "notes": "Updated notes with recruiter contact",
                "interview_date": "2026-12-22",
            },
        )
        assert edit_resp.status_code == 200
        assert edit_resp.json()["notes"] == "Updated notes with recruiter contact"
        assert edit_resp.json()["interview_date"] == "2026-12-22"

        # Transition through all remaining statuses
        for next_status in ["Applied", "Assessment", "Interview", "Offer", "Rejected"]:
            st_resp = client.patch(
                f"{APPS_PREFIX}/{app_id}/status",
                json={"status": next_status},
            )
            assert st_resp.status_code == 200
            assert st_resp.json()["status"] == next_status

        # Create job-linked application and prevent duplicate job_id
        job_resp = client.post(
            JOBS_PREFIX,
            json={
                "title": f"Platform Engineer {tag}",
                "company": f"CloudCo {tag}",
                "location": "New York, NY",
                "employment_type": "Full-time",
                "workplace_type": "Hybrid",
                "experience_level": "Senior",
                "description": "Build resilient Python and PostgreSQL cloud services.",
                "requirements": ["Python", "PostgreSQL"],
            },
        )
        assert job_resp.status_code == 201
        job_id = job_resp.json()["id"]
        created_job_ids.append(job_id)

        linked_resp = client.post(
            APPS_PREFIX,
            json={"job_id": job_id, "status": "Applied"},
        )
        assert linked_resp.status_code == 201
        assert linked_resp.json()["job_id"] == job_id
        assert linked_resp.json()["company"] == f"CloudCo {tag}"

        dup_linked = client.post(
            APPS_PREFIX,
            json={"job_id": job_id, "status": "Wishlist"},
        )
        assert dup_linked.status_code == 409

        # Delete manual application
        del_resp = client.delete(f"{APPS_PREFIX}/{app_id}")
        assert del_resp.status_code == 200
        assert client.get(f"{APPS_PREFIX}/{app_id}").status_code == 404


def test_search_filter_sort_and_user_isolation(cleanup_test_records):
    created_emails, _ = cleanup_test_records
    email_a = _unique_email("appa")
    email_b = _unique_email("appb")
    created_emails.extend([email_a, email_b])
    tag = uuid.uuid4().hex[:6]

    with _register_client(email_a, "User A") as client_a, _register_client(email_b, "User B") as client_b:
        a1 = client_a.post(
            APPS_PREFIX,
            json={
                "job_title": f"Alpha Backend {tag}",
                "company": "Alpha Corp",
                "location": "Austin, TX",
                "status": "Applied",
                "application_date": "2026-12-01",
            },
        ).json()
        a2 = client_a.post(
            APPS_PREFIX,
            json={
                "job_title": f"Zeta Frontend {tag}",
                "company": "Zeta Labs",
                "location": "Remote",
                "status": "Interview",
                "application_date": "2026-12-05",
            },
        ).json()

        # Search & filter for User A
        search_res = client_a.get(APPS_PREFIX, params={"q": "Zeta"}).json()
        assert search_res["total"] == 2
        assert len(search_res["items"]) == 1
        assert search_res["items"][0]["id"] == a2["id"]
        assert search_res["counts_by_status"]["Applied"] == 1
        assert search_res["counts_by_status"]["Interview"] == 1

        status_res = client_a.get(APPS_PREFIX, params={"status": "Applied"}).json()
        assert len(status_res["items"]) == 1
        assert status_res["items"][0]["id"] == a1["id"]

        sorted_res = client_a.get(
            APPS_PREFIX, params={"sort_by": "company", "sort_order": "asc"}
        ).json()
        assert [item["company"] for item in sorted_res["items"]] == ["Alpha Corp", "Zeta Labs"]

        # Strict User Isolation: User B sees 0 and cannot read/update/delete User A's records
        b_list = client_b.get(APPS_PREFIX).json()
        assert b_list["total"] == 0
        assert b_list["items"] == []
        assert client_b.get(f"{APPS_PREFIX}/{a1['id']}").status_code == 404
        assert (
            client_b.put(f"{APPS_PREFIX}/{a1['id']}", json={"notes": "Hijack"}).status_code
            == 404
        )
        assert (
            client_b.patch(f"{APPS_PREFIX}/{a1['id']}/status", json={"status": "Offer"}).status_code
            == 404
        )
        assert client_b.delete(f"{APPS_PREFIX}/{a1['id']}").status_code == 404
