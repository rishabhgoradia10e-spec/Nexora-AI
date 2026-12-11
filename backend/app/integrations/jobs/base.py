from abc import abstractmethod
from dataclasses import dataclass, field
import os
from typing import Optional

from backend.app.integrations.base import BaseExternalIntegration


@dataclass
class ExternalJobDTO:
    """Normalized job representation returned by external job-provider adapters."""

    external_id: str
    source: str
    title: str
    company: str
    location: str
    employment_type: str
    workplace_type: str
    experience_level: str
    description: str
    salary_range: Optional[str] = None
    requirements: list[str] = field(default_factory=list)
    apply_url: Optional[str] = None


class BaseJobProvider(BaseExternalIntegration):
    """Abstract adapter for legitimate external job-board APIs."""

    description: str = "External job provider adapter"

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True when required API credentials/configuration are present."""
        raise NotImplementedError

    @abstractmethod
    async def fetch_jobs(
        self,
        query: Optional[str] = None,
        location: Optional[str] = None,
        limit: int = 20,
    ) -> list[ExternalJobDTO]:
        """Fetch and normalize job listings from the external API."""
        raise NotImplementedError


class AdzunaJobProvider(BaseJobProvider):
    """Documented adapter for the official Adzuna Jobs API (requires ADZUNA_APP_ID & ADZUNA_APP_KEY)."""

    description = "Official Adzuna Jobs REST API adapter (requires ADZUNA_APP_ID and ADZUNA_APP_KEY)"

    def __init__(self) -> None:
        super().__init__(service_name="adzuna")
        self.app_id = os.getenv("ADZUNA_APP_ID", "").strip()
        self.app_key = os.getenv("ADZUNA_APP_KEY", "").strip()

    def is_configured(self) -> bool:
        return bool(self.app_id and self.app_key)

    async def verify_connectivity(self) -> bool:
        return self.is_configured()

    async def fetch_jobs(
        self,
        query: Optional[str] = None,
        location: Optional[str] = None,
        limit: int = 20,
    ) -> list[ExternalJobDTO]:
        if not self.is_configured():
            raise RuntimeError(
                "AdzunaJobProvider is not configured. Set ADZUNA_APP_ID and ADZUNA_APP_KEY."
            )
        # Integration point for official Adzuna API v1 HTTP client calls.
        return []


class JobProviderRegistry:
    """Registry for inspecting and dispatching external job-provider adapters."""

    def __init__(self) -> None:
        self._providers: dict[str, BaseJobProvider] = {}
        self.register(AdzunaJobProvider())

    def register(self, provider: BaseJobProvider) -> None:
        self._providers[provider.service_name] = provider

    def list_statuses(self) -> list[dict[str, object]]:
        return [
            {
                "name": provider.service_name,
                "configured": provider.is_configured(),
                "description": provider.description,
            }
            for provider in self._providers.values()
        ]


job_provider_registry = JobProviderRegistry()
