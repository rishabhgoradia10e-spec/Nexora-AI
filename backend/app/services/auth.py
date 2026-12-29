from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.app.auth.security import hash_password, verify_password
from backend.app.models.user import User
from backend.app.schemas.user import CURRENT_LEGAL_VERSION, UserRegister


def get_user_by_email(db: Session, email: str) -> User | None:
    """Fetch a user by normalized email address."""
    normalized = email.strip().lower()
    return db.scalar(select(User).where(User.email == normalized))


def get_user_by_id(db: Session, user_id: str) -> User | None:
    """Fetch a user by primary key ID."""
    return db.scalar(select(User).where(User.id == user_id))


def create_user(db: Session, payload: UserRegister) -> User:
    """Create a new user with a securely hashed password and recorded legal acceptance/acknowledgement."""
    now = datetime.now(timezone.utc)
    accepted_both = payload.accept_terms and payload.acknowledge_privacy
    user = User(
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        is_active=True,
        terms_accepted_at=now if payload.accept_terms else None,
        privacy_accepted_at=now if payload.acknowledge_privacy else None,
        legal_version=CURRENT_LEGAL_VERSION if accepted_both else None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def record_legal_acceptance(db: Session, user: User) -> User:
    """Persist renewed Terms acceptance and Privacy Policy acknowledgement for an existing user."""
    now = datetime.now(timezone.utc)
    user.terms_accepted_at = now
    user.privacy_accepted_at = now
    user.legal_version = CURRENT_LEGAL_VERSION
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    """Verify email and password; return the User if valid and active."""
    user = get_user_by_email(db, email)
    if not user or not user.is_active:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user
