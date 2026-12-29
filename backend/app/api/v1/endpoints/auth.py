from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from backend.app.api.deps import ACCESS_COOKIE_NAME, get_current_user
from backend.app.auth.security import ACCESS_TOKEN_EXPIRE_MINUTES, create_access_token
from backend.app.core.config import settings
from backend.app.database.session import get_db
from backend.app.models.user import User
from backend.app.schemas.user import AcceptLegalRequest, UserLogin, UserRegister, UserResponse
from backend.app.services.auth import (
    authenticate_user,
    create_user,
    get_user_by_email,
    record_legal_acceptance,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def get_auth_cookie_settings(request: Request) -> dict[str, object]:
    """Return environment-aware HttpOnly cookie attributes for dev HTTP and prod HTTPS."""
    forwarded_proto = request.headers.get("x-forwarded-proto", "").split(",")[0].strip().lower()
    is_https = request.url.scheme == "https" or forwarded_proto == "https"
    is_prod = settings.ENVIRONMENT.strip().lower() == "production"
    use_cross_site_secure = is_https or is_prod
    return {
        "key": ACCESS_COOKIE_NAME,
        "httponly": True,
        "secure": use_cross_site_secure,
        "samesite": "none" if use_cross_site_secure else "lax",
        "path": "/",
    }


def _set_auth_cookie(request: Request, response: Response, token: str) -> None:
    response.set_cookie(
        value=token,
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        **get_auth_cookie_settings(request),
    )


def _clear_auth_cookie(request: Request, response: Response) -> None:
    response.delete_cookie(**get_auth_cookie_settings(request))


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: UserRegister,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> User:
    """Register a new user account in PostgreSQL and initialize an authenticated session."""
    if get_user_by_email(db, payload.email):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    user = create_user(db, payload)
    token = create_access_token({"sub": str(user.id), "email": user.email})
    _set_auth_cookie(request, response, token)
    return user


@router.post("/login", response_model=UserResponse)
def login(
    payload: UserLogin,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> User:
    """Authenticate a user with email and password and set an HttpOnly JWT cookie."""
    user = authenticate_user(db, payload.email, payload.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token({"sub": str(user.id), "email": user.email})
    _set_auth_cookie(request, response, token)
    return user


@router.post("/logout")
def logout(request: Request, response: Response) -> dict[str, str]:
    """Invalidate the current session by clearing the HttpOnly JWT cookie."""
    _clear_auth_cookie(request, response)
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
def read_current_user(current_user: User = Depends(get_current_user)) -> User:
    """Return the currently authenticated user from PostgreSQL."""
    return current_user


@router.post("/accept-legal", response_model=UserResponse)
def accept_updated_legal_terms(
    _: AcceptLegalRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> User:
    """Record renewed acceptance of Terms & Conditions and Privacy Policy acknowledgement."""
    return record_legal_acceptance(db=db, user=current_user)
