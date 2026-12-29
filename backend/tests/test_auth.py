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

    with TestClient(app, base_url="https://testserver") as client:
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

    with TestClient(app, base_url="https://testserver") as client:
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

    with TestClient(app, base_url="https://testserver") as reg_client:
        reg = reg_client.post(
            f"{API_PREFIX}/register",
            json={"full_name": "Login Tester", "email": email, "password": password},
        )
        assert reg.status_code == 201

    with TestClient(app, base_url="https://testserver") as client:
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

    with TestClient(app, base_url="https://testserver") as unauth_client:
        unauth_resp = unauth_client.get(f"{API_PREFIX}/me")
        assert unauth_resp.status_code == 401

    with TestClient(app, base_url="https://testserver") as client:
        reg = client.post(
            f"{API_PREFIX}/register",
            json={"full_name": "Persist User", "email": email, "password": password},
        )
        assert reg.status_code == 201
        cookie_val = client.cookies.get("access_token")
        assert cookie_val

    # Simulate a fresh browser request / reload carrying only the HttpOnly cookie
    with TestClient(app, base_url="https://testserver", cookies={"access_token": cookie_val}) as refreshed_client:
        me_resp = refreshed_client.get(f"{API_PREFIX}/me")
        assert me_resp.status_code == 200
        assert me_resp.json()["email"] == email
        assert me_resp.json()["full_name"] == "Persist User"


def test_logout_invalidates_session(cleanup_test_users):
    email = _unique_email()
    cleanup_test_users.append(email)
    password = "LogoutPassword123!"

    with TestClient(app, base_url="https://testserver") as client:
        reg = client.post(
            f"{API_PREFIX}/register",
            json={"full_name": "Logout User", "email": email, "password": password},
        )
        assert reg.status_code == 201

        assert client.get(f"{API_PREFIX}/me").status_code == 200

        logout_resp = client.post(f"{API_PREFIX}/logout")
        assert logout_resp.status_code == 200
        logout_cookie = logout_resp.headers.get("set-cookie", "").lower()
        assert "httponly" in logout_cookie
        assert "secure" in logout_cookie
        assert "samesite=none" in logout_cookie
        assert "path=/" in logout_cookie

        after_logout = client.get(f"{API_PREFIX}/me")
        assert after_logout.status_code == 401


def test_cross_origin_cookie_attributes_cors_and_me_after_login(cleanup_test_users):
    email = _unique_email()
    cleanup_test_users.append(email)
    password = "ProdAuthPassword123!"
    prod_origin = "https://careerpilot-ai-alpha-ashen.vercel.app"

    assert prod_origin in settings.CORS_ORIGINS
    assert "*" not in settings.CORS_ORIGINS

    with TestClient(app, base_url="https://testserver") as client:
        # Preflight CORS check for production Vercel origin
        preflight = client.options(
            f"{API_PREFIX}/login",
            headers={
                "Origin": prod_origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )
        assert preflight.status_code == 200
        assert preflight.headers.get("access-control-allow-origin") == prod_origin
        assert preflight.headers.get("access-control-allow-credentials") == "true"

        reg = client.post(
            f"{API_PREFIX}/register",
            headers={"Origin": prod_origin},
            json={"full_name": "Prod User", "email": email, "password": password},
        )
        assert reg.status_code == 201
        client.cookies.clear()

        login_resp = client.post(
            f"{API_PREFIX}/login",
            headers={"Origin": prod_origin},
            json={"email": email, "password": password},
        )
        assert login_resp.status_code == 200
        assert login_resp.headers.get("access-control-allow-origin") == prod_origin
        assert login_resp.headers.get("access-control-allow-credentials") == "true"

        set_cookie = login_resp.headers.get("set-cookie", "").lower()
        assert "httponly" in set_cookie
        assert "secure" in set_cookie
        assert "samesite=none" in set_cookie
        assert "path=/" in set_cookie

        me_resp = client.get(f"{API_PREFIX}/me", headers={"Origin": prod_origin})
        assert me_resp.status_code == 200
        assert me_resp.json()["email"] == email
        assert me_resp.headers.get("access-control-allow-origin") == prod_origin
        assert me_resp.headers.get("access-control-allow-credentials") == "true"


def test_local_http_development_cookie_attributes(cleanup_test_users):
    email = _unique_email()
    cleanup_test_users.append(email)
    password = "LocalDevPassword123!"

    with TestClient(app, base_url="http://localhost:8000") as client:
        reg = client.post(
            f"{API_PREFIX}/register",
            json={"full_name": "Local Dev", "email": email, "password": password},
        )
        assert reg.status_code == 201
        set_cookie = reg.headers.get("set-cookie", "").lower()
        assert "httponly" in set_cookie
        assert "samesite=lax" in set_cookie
        assert "secure" not in set_cookie
        assert "path=/" in set_cookie
        assert client.get(f"{API_PREFIX}/me").status_code == 200


def test_registration_requires_legal_consent_and_persists_timestamps(cleanup_test_users):
    email_rejected = _unique_email()
    email_accepted = _unique_email()
    cleanup_test_users.extend([email_rejected, email_accepted])

    with TestClient(app, base_url="https://testserver") as client:
        rejected = client.post(
            f"{API_PREFIX}/register",
            json={
                "full_name": "No Consent",
                "email": email_rejected,
                "password": "StrongPassword123!",
                "accept_terms": False,
                "acknowledge_privacy": True,
            },
        )
        assert rejected.status_code == 422

        rejected_privacy = client.post(
            f"{API_PREFIX}/register",
            json={
                "full_name": "No Privacy Ack",
                "email": email_rejected,
                "password": "StrongPassword123!",
                "accept_terms": True,
                "acknowledge_privacy": False,
            },
        )
        assert rejected_privacy.status_code == 422

        accepted = client.post(
            f"{API_PREFIX}/register",
            json={
                "full_name": "Consented User",
                "email": email_accepted,
                "password": "StrongPassword123!",
                "accept_terms": True,
                "acknowledge_privacy": True,
                "legal_version": "2026-12-28",
            },
        )
        assert accepted.status_code == 201, accepted.text
        data = accepted.json()
        assert data["terms_accepted_at"] is not None
        assert data["privacy_accepted_at"] is not None
        assert data["legal_version"] == "2026-12-28"
        assert data["requires_legal_reacceptance"] is False

        # Simulate older legal_version in PostgreSQL -> /me flags reacceptance -> /accept-legal clears it
        with SessionLocal() as db:
            db_user = db.query(User).filter(User.email == email_accepted).first()
            assert db_user is not None
            db_user.legal_version = "2025-01-01"
            db.commit()

        me_stale = client.get(f"{API_PREFIX}/me")
        assert me_stale.status_code == 200
        assert me_stale.json()["requires_legal_reacceptance"] is True

        reaccept_fail = client.post(
            f"{API_PREFIX}/accept-legal",
            json={"accept_terms": True, "acknowledge_privacy": False},
        )
        assert reaccept_fail.status_code == 422

        reaccept_ok = client.post(
            f"{API_PREFIX}/accept-legal",
            json={"accept_terms": True, "acknowledge_privacy": True},
        )
        assert reaccept_ok.status_code == 200, reaccept_ok.text
        assert reaccept_ok.json()["legal_version"] == "2026-12-28"
        assert reaccept_ok.json()["requires_legal_reacceptance"] is False


def test_vercel_deployment_cors_origins_and_health_check():
    allowed_origins = [
        "https://careerpilot-ai-alpha-ashen.vercel.app",
        "https://careerpilot-fzeyf66us-rishabhyt.vercel.app",
        "https://careerpilot-preview123-rishabhyt.vercel.app",
    ]
    with TestClient(app, base_url="https://testserver") as client:
        for origin in allowed_origins:
            health_resp = client.get(
                f"{settings.API_V1_STR}/health",
                headers={"Origin": origin},
            )
            assert health_resp.status_code == 200
            assert health_resp.headers.get("access-control-allow-origin") == origin
            assert health_resp.headers.get("access-control-allow-credentials") == "true"

            preflight = client.options(
                f"{API_PREFIX}/login",
                headers={
                    "Origin": origin,
                    "Access-Control-Request-Method": "POST",
                    "Access-Control-Request-Headers": "content-type",
                },
            )
            assert preflight.status_code == 200
            assert preflight.headers.get("access-control-allow-origin") == origin
            assert preflight.headers.get("access-control-allow-credentials") == "true"

        disallowed = client.get(
            f"{settings.API_V1_STR}/health",
            headers={"Origin": "https://evil.example.com"},
        )
        assert disallowed.status_code == 200
        assert disallowed.headers.get("access-control-allow-origin") is None
