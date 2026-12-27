from fastapi import APIRouter
from backend.app.api.v1.endpoints import (
    applications,
    auth,
    career_tools,
    health,
    jobs,
    matching,
    profile,
    resume_analyzer,
)

api_router = APIRouter()

# Register core v1 route modules
api_router.include_router(health.router, tags=["Health"])
api_router.include_router(auth.router)
api_router.include_router(profile.profile_router)
api_router.include_router(profile.settings_router)
api_router.include_router(jobs.router)
api_router.include_router(matching.router)
api_router.include_router(applications.router)
api_router.include_router(career_tools.router)
api_router.include_router(resume_analyzer.router)
