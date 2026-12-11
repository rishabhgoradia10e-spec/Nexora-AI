from fastapi import APIRouter, status
from backend.app.schemas.health import HealthResponse
from backend.app.services.health import HealthService

router = APIRouter()


@router.get(
    "/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    summary="Service Health Check",
    description="Returns current operational status of Nexora AI backend and database connectivity.",
)
def get_health() -> HealthResponse:
    return HealthService.get_health_status()
