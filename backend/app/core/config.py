from pathlib import Path
from typing import List, Union
from pydantic import AnyHttpUrl, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
import json

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    # Application Info
    PROJECT_NAME: str = "Nexora AI"
    VERSION: str = "0.1.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_STR: str = "/api/v1"

    # Server Bindings
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # Security
    SECRET_KEY: str = "dev_insecure_secret_key_change_in_production"
    ALLOWED_HOSTS: List[str] = ["*"]
    CORS_ORIGINS: List[str] = [
        "https://careerpilot-ai-alpha-ashen.vercel.app",
        "https://careerpilot-fzeyf66us-rishabhyt.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    CORS_ORIGIN_REGEX: str = r"^https://careerpilot-[a-z0-9-]+-rishabhyt\.vercel\.app$"

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        origins: List[str] = []
        if isinstance(v, str) and not v.startswith("["):
            origins = [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, str):
            try:
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    origins = [str(i).strip() for i in parsed if str(i).strip()]
            except Exception:
                origins = []
        elif isinstance(v, list):
            origins = [str(i).strip() for i in v if str(i).strip()]

        # Never allow wildcard '*' when allow_credentials=True
        origins = [o for o in origins if o != "*"]
        required_origins = [
            "https://careerpilot-ai-alpha-ashen.vercel.app",
            "https://careerpilot-fzeyf66us-rishabhyt.vercel.app",
        ]
        if not origins:
            return [
                *required_origins,
                "http://localhost:5173",
                "http://127.0.0.1:5173",
            ]
        for origin in required_origins:
            if origin not in origins:
                origins.append(origin)
        return origins

    # Database
    DATABASE_URL: str = "postgresql+psycopg://postgres:postgres@localhost:5432/careerpilot_ai"
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10
    DB_POOL_TIMEOUT: int = 30
    DB_ECHO: bool = False

    # Logging
    LOG_LEVEL: str = "INFO"
    LOG_FORMAT: str = "text"  # 'text' or 'json'

    # AI Provider Configuration (read from backend/.env; never hardcoded)
    AI_PROVIDER: str = "auto"  # 'auto', 'gemini', 'openai', 'anthropic'
    AI_MODEL: str = ""
    OPENAI_API_KEY: str = ""
    GEMINI_API_KEY: str = ""
    ANTHROPIC_API_KEY: str = ""

    model_config = SettingsConfigDict(
        env_file=(str(BACKEND_DIR / ".env"), ".env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() == "production"


settings = Settings()
