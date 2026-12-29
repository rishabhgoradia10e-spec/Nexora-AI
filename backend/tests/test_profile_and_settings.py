import uuid
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from backend.app.core.config import settings
from backend.app.database.session import SessionLocal
from backend.app.main import app
from backend.app.models.user import User

AUTH_PREFIX = f"{settings.API_V1_STR}/auth"
PROFILE_URL = f"{settings.API_V1_STR}/profile"
SETTINGS_URL = f"{settings.API_V1_STR}/settings"


def _unique_email() -> str:
    return f"profile-test-{uuid.uuid4().hex[:12]}@test.nexora.local"


@pytest.fixture(autouse=True)
def cleanup_test_users():
    created_emails: list[str] = []
    yield created_emails
    if created_emails:
        with SessionLocal() as db:
            db.execute(delete(User).where(User.email.in_(created_emails)))
            db.commit()


def _register_client(email: str, full_name: str = "Test Candidate") -> TestClient:
    client = TestClient(app, base_url="https://testserver")
    resp = client.post(
        f"{AUTH_PREFIX}/register",
        json={"full_name": full_name, "email": email, "password": "StrongPassword123!"},
    )
    assert resp.status_code == 201, resp.text
    return client


def test_profile_and_settings_require_authentication():
    with TestClient(app, base_url="https://testserver") as client:
        assert client.get(PROFILE_URL).status_code == 401
        assert client.put(PROFILE_URL, json={"headline": "Engineer"}).status_code == 401
        assert client.get(SETTINGS_URL).status_code == 401
        assert client.put(SETTINGS_URL, json={"remote_only": False}).status_code == 401


def test_profile_persistence_and_validation(cleanup_test_users):
    email = _unique_email()
    cleanup_test_users.append(email)

    with _register_client(email, full_name="Rishabh Dev") as client:
        initial = client.get(PROFILE_URL)
        assert initial.status_code == 200, initial.text
        initial_data = initial.json()
        assert initial_data["full_name"] == "Rishabh Dev"
        assert initial_data["email"] == email
        assert initial_data["skills"] == []
        assert initial_data["experience"] == []
        assert initial_data["education"] == []

        payload = {
            "full_name": "Rishabh Updated",
            "headline": "Senior AI Platform Engineer",
            "location": "Bengaluru, India",
            "bio": "Building FastAPI and React systems.",
            "open_to_work": False,
            "skills": [
                {
                    "name": "Python & FastAPI",
                    "category": "technical",
                    "level": "Expert",
                    "endorsedByAI": True,
                }
            ],
            "experience": [
                {
                    "id": "exp_1",
                    "company": "Nexora Labs",
                    "role": "Staff Engineer",
                    "location": "Remote",
                    "startDate": "2023",
                    "endDate": "Present",
                    "current": True,
                    "description": ["Architected PostgreSQL persistence."],
                }
            ],
            "education": [
                {
                    "id": "edu_1",
                    "institution": "IIT Delhi",
                    "degree": "B.Tech",
                    "field": "Computer Science",
                    "graduationYear": "2020",
                }
            ],
        }
        updated = client.put(PROFILE_URL, json=payload)
        assert updated.status_code == 200, updated.text
        updated_data = updated.json()
        assert updated_data["full_name"] == "Rishabh Updated"
        assert updated_data["headline"] == "Senior AI Platform Engineer"
        assert updated_data["location"] == "Bengaluru, India"
        assert updated_data["bio"] == "Building FastAPI and React systems."
        assert updated_data["open_to_work"] is False
        assert len(updated_data["skills"]) == 1
        assert updated_data["skills"][0]["name"] == "Python & FastAPI"
        assert len(updated_data["experience"]) == 1
        assert updated_data["experience"][0]["company"] == "Nexora Labs"
        assert len(updated_data["education"]) == 1
        assert updated_data["education"][0]["institution"] == "IIT Delhi"

        # Verify persisted on subsequent GET and reflected in /auth/me
        refetched = client.get(PROFILE_URL)
        assert refetched.status_code == 200
        assert refetched.json()["headline"] == "Senior AI Platform Engineer"
        assert refetched.json()["experience"][0]["description"] == [
            "Architected PostgreSQL persistence."
        ]

        me_resp = client.get(f"{AUTH_PREFIX}/me")
        assert me_resp.status_code == 200
        assert me_resp.json()["full_name"] == "Rishabh Updated"

        # Validation check
        invalid = client.put(PROFILE_URL, json={"full_name": "A"})
        assert invalid.status_code == 422


def test_settings_persistence_and_validation(cleanup_test_users):
    email = _unique_email()
    cleanup_test_users.append(email)

    with _register_client(email) as client:
        initial = client.get(SETTINGS_URL)
        assert initial.status_code == 200, initial.text
        assert initial.json()["remote_only"] is True
        assert initial.json()["target_seniority"] == "Senior Full-Stack Engineer"

        updated = client.put(
            SETTINGS_URL,
            json={
                "min_salary": "$190,000",
                "target_seniority": "Staff / Principal Software Engineer",
                "remote_only": False,
                "email_alerts": False,
                "interview_reminders": True,
            },
        )
        assert updated.status_code == 200, updated.text
        data = updated.json()
        assert data["min_salary"] == "$190,000"
        assert data["target_seniority"] == "Staff / Principal Software Engineer"
        assert data["remote_only"] is False
        assert data["email_alerts"] is False
        assert data["interview_reminders"] is True

        refetched = client.get(SETTINGS_URL)
        assert refetched.status_code == 200
        assert refetched.json()["min_salary"] == "$190,000"
        assert refetched.json()["remote_only"] is False

        invalid = client.put(SETTINGS_URL, json={"target_seniority": "   "})
        assert invalid.status_code == 422


def test_profile_and_settings_user_isolation(cleanup_test_users):
    email_a = _unique_email()
    email_b = _unique_email()
    cleanup_test_users.extend([email_a, email_b])

    with _register_client(email_a, "User Alpha") as client_a, _register_client(
        email_b, "User Beta"
    ) as client_b:
        client_a.put(
            PROFILE_URL,
            json={
                "headline": "Alpha Secret Headline",
                "bio": "Alpha bio",
                "skills": [
                    {
                        "name": "Rust",
                        "category": "technical",
                        "level": "Expert",
                        "endorsedByAI": False,
                    }
                ],
            },
        )
        client_a.put(
            SETTINGS_URL,
            json={"min_salary": "$250,000", "remote_only": False},
        )

        profile_b = client_b.get(PROFILE_URL).json()
        settings_b = client_b.get(SETTINGS_URL).json()

        assert profile_b["full_name"] == "User Beta"
        assert profile_b["headline"] == ""
        assert profile_b["skills"] == []
        assert settings_b["min_salary"] == ""
        assert settings_b["remote_only"] is True


def test_profile_avatar_upload_change_validation_and_removal(cleanup_test_users):
    email = _unique_email()
    cleanup_test_users.append(email)

    png_data = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
    webp_data = "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA="

    with _register_client(email, "Photo Tester") as client:
        assert client.get(PROFILE_URL).json()["avatar_url"] is None

        # Reject non-image data URL
        invalid = client.put(PROFILE_URL, json={"avatar_url": "https://example.com/avatar.png"})
        assert invalid.status_code == 422

        # Upload photo
        uploaded = client.put(PROFILE_URL, json={"avatar_url": png_data})
        assert uploaded.status_code == 200, uploaded.text
        assert uploaded.json()["avatar_url"] == png_data

        # Change photo
        changed = client.put(PROFILE_URL, json={"avatar_url": webp_data})
        assert changed.status_code == 200
        assert changed.json()["avatar_url"] == webp_data

        # Remove photo
        removed = client.put(PROFILE_URL, json={"avatar_url": ""})
        assert removed.status_code == 200
        assert removed.json()["avatar_url"] is None
        assert client.get(PROFILE_URL).json()["avatar_url"] is None
