import uuid
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from backend.app.auth.security import verify_password
from backend.app.core.config import settings
from backend.app.database.session import SessionLocal
from backend.app.main import app
from backend.app.models.user import User

API_PREFIX = f"{settings.API_V1_STR}/auth"


def _unique_email() -> str:
    return f"auth-test-{uuid.uuid4().hex[:12]}@test.careerpilot.local"


@pytest.fixture(autouse=True)
def cleanup_test_users():
    """Remove only test-created users from PostgreSQL after each test."""
    created_emails: list[str] = []
    yield created_emails
    if created_emails:
        with SessionLocal() as db:
            db.execute(delete(User).where(User.email.in_(created_emails)))
            db.commit()


def test_register_creates_user_and_hashes_password(cleanup_test_users):
    email = _unique_email()
    cleanup_test_users.append(email)
    plain_password = "StrongPassword123!"

    with TestClient(app) as client:
        resp = client.post(
            f"{API_PREFIX}/register",
            json={"full_name": "Test Candidate", "email": email, "password": plain_password},
        )
        assert resp.status_code == 201, resp.text
        data = resp.json()
        assert data["email"] == email
        assert data["full_name"] == "Test Candidate"
        assert data["is_active"] is True
        assert "hashed_password" not in data
        assert "password" not in data
        assert "access_token" in client.cookies
        set_cookie = resp.headers.get("set-cookie", "")
        assert "HttpOnly" in set_cookie or "httponly" in set_cookie.lower()

    with SessionLocal() as db:
        db_user = db.query(User).filter(User.email == email).first()
        assert db_user is not None
        assert db_user.hashed_password != plain_password
        assert verify_password(plain_password, db_user.hashed_password) is True


def test_duplicate_email_rejected(cleanup_test_users):
    email = _unique_email()
    cleanup_test_users.append(email)
    payload = {"full_name": "Dup User", "email": email, "password": "Password123!"}

    with TestClient(app) as client:
        first = client.post(f"{API_PREFIX}/register", json=payload)
        assert first.status_code == 201

        second = client.post(
            f"{API_PREFIX}/register",
            json={"full_name": "Dup User 2", "email": email.upper(), "password": "Password456!"},
        )
        assert second.status_code == 409


def test_login_success_and_invalid_credentials(cleanup_test_users):
    email = _unique_email()
    cleanup_test_users.append(email)
    password = "ValidPassword123!"

    with TestClient(app) as reg_client:
        reg = reg_client.post(
            f"{API_PREFIX}/register",
            json={"full_name": "Login Tester", "email": email, "password": password},
        )
        assert reg.status_code == 201

    with TestClient(app) as client:
        bad_pw = client.post(
            f"{API_PREFIX}/login",
            json={"email": email, "password": "WrongPassword999!"},
        )
        assert bad_pw.status_code == 401
        assert "access_token" not in client.cookies

        bad_email = client.post(
            f"{API_PREFIX}/login",
            json={"email": "nonexistent@test.careerpilot.local", "password": password},
        )
        assert bad_email.status_code == 401

        good = client.post(
            f"{API_PREFIX}/login",
            json={"email": email, "password": password},
        )
        assert good.status_code == 200
        assert good.json()["email"] == email
        assert "access_token" in client.cookies
        set_cookie = good.headers.get("set-cookie", "")
        assert "HttpOnly" in set_cookie or "httponly" in set_cookie.lower()


def test_session_persistence_and_protected_endpoint(cleanup_test_users):
    email = _unique_email()
    cleanup_test_users.append(email)
    password = "PersistPassword123!"

    with TestClient(app) as unauth_client:
        unauth_resp = unauth_client.get(f"{API_PREFIX}/me")
        assert unauth_resp.status_code == 401

    with TestClient(app) as client:
        reg = client.post(
            f"{API_PREFIX}/register",
            json={"full_name": "Persist User", "email": email, "password": password},
        )
        assert reg.status_code == 201
        cookie_val = client.cookies.get("access_token")
        assert cookie_val

    # Simulate a fresh browser request / reload carrying only the HttpOnly cookie
    with TestClient(app, cookies={"access_token": cookie_val}) as refreshed_client:
        me_resp = refreshed_client.get(f"{API_PREFIX}/me")
        assert me_resp.status_code == 200
        assert me_resp.json()["email"] == email
        assert me_resp.json()["full_name"] == "Persist User"


def test_logout_invalidates_session(cleanup_test_users):
    email = _unique_email()
    cleanup_test_users.append(email)
    password = "LogoutPassword123!"

    with TestClient(app) as client:
        reg = client.post(
            f"{API_PREFIX}/register",
            json={"full_name": "Logout User", "email": email, "password": password},
        )
        assert reg.status_code == 201

        assert client.get(f"{API_PREFIX}/me").status_code == 200

        logout_resp = client.post(f"{API_PREFIX}/logout")
        assert logout_resp.status_code == 200

        after_logout = client.get(f"{API_PREFIX}/me")
        assert after_logout.status_code == 401
