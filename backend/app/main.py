from contextlib import asynccontextmanager
import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.api.v1.api import api_router
from backend.app.core.config import settings
from backend.app.core.exceptions import register_exception_handlers
from backend.app.core.logging import logger, setup_logging
from backend.app.core.security import RequestContextMiddleware, SecurityHeadersMiddleware
from backend.app.database.session import engine


def _run_startup_migrations() -> None:
    """Ensure Alembic migrations are applied on server startup outside pytest."""
    if os.getenv("PYTEST_CURRENT_TEST"):
        return
    try:
        from alembic import command
        from alembic.config import Config

        root_dir = Path(__file__).resolve().parents[2]
        alembic_ini = root_dir / "alembic.ini"
        if alembic_ini.exists():
            cfg = Config(str(alembic_ini))
            cfg.set_main_option("script_location", str(root_dir / "backend" / "alembic"))
            command.upgrade(cfg, "head")
            logger.info("Alembic database migrations verified at head.")
    except Exception as exc:
        logger.error(f"Startup Alembic migration check failed: {exc}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle manager handling application startup and graceful shutdown."""
    setup_logging()
    logger.info(
        f"Starting {settings.PROJECT_NAME} v{settings.VERSION} "
        f"[env={settings.ENVIRONMENT}, debug={settings.DEBUG}]"
    )
    if (
        settings.ENVIRONMENT.strip().lower() == "production"
        and settings.SECRET_KEY.startswith("dev_insecure")
    ):
        logger.critical(
            "Production environment is using the default development SECRET_KEY. "
            "Set a strong random SECRET_KEY environment variable immediately."
        )
    _run_startup_migrations()
    yield
    logger.info("Initiating graceful shutdown; releasing database connections...")
    engine.dispose()
    logger.info("Application shutdown complete.")


def create_application() -> FastAPI:
    """Application factory for Nexora AI backend."""
    app = FastAPI(
        title=settings.PROJECT_NAME,
        version=settings.VERSION,
        description="Nexora AI - Professional AI-Powered Career Management Platform API",
        openapi_url=f"{settings.API_V1_STR}/openapi.json",
        docs_url=f"{settings.API_V1_STR}/docs",
        redoc_url=f"{settings.API_V1_STR}/redoc",
        lifespan=lifespan,
    )

    # 1. Register Security & Observability Middlewares
    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(RequestContextMiddleware)

    # 2. Configure Cross-Origin Resource Sharing (CORS)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_origin_regex=settings.CORS_ORIGIN_REGEX,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # 3. Register Global Error Handlers
    register_exception_handlers(app)

    # 4. Include API Routers
    app.include_router(api_router, prefix=settings.API_V1_STR)

    # Root convenience redirect/status
    @app.get("/", tags=["Root"], include_in_schema=False)
    def root():
        return {
            "name": settings.PROJECT_NAME,
            "version": settings.VERSION,
            "status": "online",
            "docs_url": f"{settings.API_V1_STR}/docs",
            "health_url": f"{settings.API_V1_STR}/health",
        }

    return app


app = create_application()

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "backend.app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
    )
