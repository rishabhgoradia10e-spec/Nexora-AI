from backend.app.api.v1.endpoints.health import get_health
from backend.app.core.config import settings
from backend.app.main import app
from backend.app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin
from backend.app.services.health import HealthService


def test_app_configuration():
    """Verify application configuration and core attributes."""
    assert app.title == settings.PROJECT_NAME
    assert app.version == "0.1.0"
    assert settings.API_V1_STR == "/api/v1"
    assert len(settings.CORS_ORIGINS) >= 1

    # Verify registered OpenAPI routes
    openapi = app.openapi()
    assert "/api/v1/health" in openapi["paths"]


def test_health_service():
    """Verify that HealthService returns a valid HealthResponse schema."""
    health = HealthService.get_health_status()
    assert health.status in ["healthy", "degraded"]
    assert health.app_name == settings.PROJECT_NAME
    assert health.version == "0.1.0"
    assert health.database.status in ["connected", "disconnected"]
    assert health.timestamp is not None


def test_health_endpoint_handler():
    """Verify that the health check endpoint returns expected structure."""
    result = get_health()
    assert result.status in ["healthy", "degraded"]
    assert result.app_name == settings.PROJECT_NAME
    assert result.version == "0.1.0"
    assert result.database.status in ["connected", "disconnected"]


def test_database_base_models():
    """Verify SQLAlchemy 2.0 Base and Mixin configurations."""
    assert hasattr(Base, "metadata")
    assert hasattr(TimestampMixin, "created_at")
    assert hasattr(TimestampMixin, "updated_at")
    assert hasattr(UUIDPrimaryKeyMixin, "id")
