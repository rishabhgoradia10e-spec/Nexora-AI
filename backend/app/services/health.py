from datetime import datetime, timezone
from backend.app.core.config import settings
from backend.app.database.session import check_db_connection
from backend.app.schemas.health import HealthResponse, DatabaseHealth


class HealthService:
    """Service handling system diagnostic and health checks."""

    @staticmethod
    def get_health_status() -> HealthResponse:
        db_check = check_db_connection()
        db_health = DatabaseHealth(
            status=db_check["status"],
            latency_ms=db_check.get("latency_ms"),
            message=db_check.get("message"),
        )

        # Service is considered healthy if the API runs; degraded if downstream dependencies are unreachable
        overall_status = "healthy" if db_health.status == "connected" else "degraded"

        return HealthResponse(
            status=overall_status,
            app_name=settings.PROJECT_NAME,
            version=settings.VERSION,
            environment=settings.ENVIRONMENT,
            timestamp=datetime.now(timezone.utc),
            database=db_health,
        )
