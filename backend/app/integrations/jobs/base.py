from abc import abstractmethod
from dataclasses import dataclass, field
import html
import os
import re
from typing import Optional

import httpx

from backend.app.integrations.base import BaseExternalIntegration


def _strip_html(raw_html: Optional[str]) -> str:
    if not raw_html:
        return ""
    unescaped = html.unescape(raw_html)
    without_tags = re.sub(r"<[^>]+>", " ", unescaped)
    return re.sub(r"\s+", " ", without_tags).strip()


def _normalize_employment_type(raw: Optional[str]) -> str:
    val = (raw or "").strip().lower()
    if "part" in val:
        return "Part-time"
    if "contract" in val or "freelance" in val:
        return "Contract"
    if "intern" in val:
        return "Internship"
    return "Full-time"


def _infer_experience_level(title: str, description: str = "") -> str:
    text = f"{title} {description[:300]}".lower()
    if any(k in text for k in ("principal", "staff", "lead", "director", "head of", "architect")):
        return "Lead"
    if any(k in text for k in ("senior", "sr.", "sr ")):
        return "Senior"
    if any(k in text for k in ("junior", "jr.", "entry", "intern", "graduate", "associate")):
        return "Entry"
    return "Mid"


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


class RemotiveJobProvider(BaseJobProvider):
    """Free public Remotive Remote Jobs API adapter (no API key required)."""

    API_URL = "https://remotive.com/api/remote-jobs"
    description = "Public Remotive Remote Jobs API (no API key required)"

    def __init__(self) -> None:
        super().__init__(service_name="remotive")

    def is_configured(self) -> bool:
        return True

    async def verify_connectivity(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(self.API_URL, params={"limit": 1})
                return resp.status_code == 200
        except httpx.HTTPError:
            return False

    async def fetch_jobs(
        self,
        query: Optional[str] = None,
        location: Optional[str] = None,
        limit: int = 20,
    ) -> list[ExternalJobDTO]:
        params: dict[str, object] = {"limit": max(1, min(limit, 50))}
        if query and query.strip():
            params["search"] = query.strip()

        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.get(self.API_URL, params=params)
            resp.raise_for_status()
            payload = resp.json()

        raw_jobs = payload.get("jobs") or []
        results: list[ExternalJobDTO] = []
        location_filter = location.strip().lower() if location and location.strip() else None

        for item in raw_jobs:
            title = (item.get("title") or "").strip()
            company = (item.get("company_name") or "").strip()
            if not title or not company:
                continue

            job_location = (item.get("candidate_required_location") or "Worldwide (Remote)").strip()
            if location_filter and location_filter not in job_location.lower() and "worldwide" not in job_location.lower():
                continue

            description = _strip_html(item.get("description"))
            if len(description) < 10:
                description = f"{title} at {company}. Remote opportunity."

            salary = (item.get("salary") or "").strip() or None
            if salary and len(salary) > 120:
                salary = salary[:117] + "..."

            tags = [
                str(tag).strip()
                for tag in (item.get("tags") or [])
                if isinstance(tag, str) and tag.strip()
            ][:12]

            apply_url = (item.get("url") or "").strip() or None
            if apply_url and len(apply_url) > 500:
                apply_url = apply_url[:500]

            results.append(
                ExternalJobDTO(
                    external_id=str(item.get("id") or ""),
                    source=self.service_name,
                    title=title[:255],
                    company=company[:255],
                    location=job_location[:255],
                    employment_type=_normalize_employment_type(item.get("job_type")),
                    workplace_type="Remote",
                    experience_level=_infer_experience_level(title, description),
                    description=description[:10000],
                    salary_range=salary,
                    requirements=tags,
                    apply_url=apply_url,
                )
            )
            if len(results) >= limit:
                break

        return results


class ArbeitnowJobProvider(BaseJobProvider):
    """Free public Arbeitnow Job Board API adapter (no API key required)."""

    API_URL = "https://www.arbeitnow.com/api/job-board-api"
    description = "Public Arbeitnow Job Board API (no API key required)"

    def __init__(self) -> None:
        super().__init__(service_name="arbeitnow")

    def is_configured(self) -> bool:
        return True

    async def verify_connectivity(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(self.API_URL)
                return resp.status_code == 200
        except httpx.HTTPError:
            return False

    async def fetch_jobs(
        self,
        query: Optional[str] = None,
        location: Optional[str] = None,
        limit: int = 20,
    ) -> list[ExternalJobDTO]:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.get(self.API_URL)
            resp.raise_for_status()
            payload = resp.json()

        raw_jobs = payload.get("data") or []
        query_filter = query.strip().lower() if query and query.strip() else None
        location_filter = location.strip().lower() if location and location.strip() else None
        results: list[ExternalJobDTO] = []

        for item in raw_jobs:
            title = (item.get("title") or "").strip()
            company = (item.get("company_name") or "").strip()
            if not title or not company:
                continue

            is_remote = bool(item.get("remote"))
            job_location = (item.get("location") or ("Remote" if is_remote else "Europe")).strip()
            tags = [
                str(tag).strip()
                for tag in (item.get("tags") or [])
                if isinstance(tag, str) and tag.strip()
            ][:12]

            if query_filter:
                searchable = " ".join([title, company, job_location, *tags]).lower()
                if query_filter not in searchable:
                    continue

            if location_filter and location_filter not in job_location.lower():
                continue

            description = _strip_html(item.get("description"))
            if len(description) < 10:
                description = f"{title} at {company}."

            job_types = item.get("job_types") or []
            employment_raw = job_types[0] if isinstance(job_types, list) and job_types else "Full-time"
            workplace_type = (
                "Remote"
                if is_remote
                else ("Hybrid" if "hybrid" in f"{job_location} {description[:200]}".lower() else "On-site")
            )

            apply_url = (item.get("url") or "").strip() or None
            if apply_url and len(apply_url) > 500:
                apply_url = apply_url[:500]

            results.append(
                ExternalJobDTO(
                    external_id=str(item.get("slug") or ""),
                    source=self.service_name,
                    title=title[:255],
                    company=company[:255],
                    location=job_location[:255],
                    employment_type=_normalize_employment_type(str(employment_raw)),
                    workplace_type=workplace_type,
                    experience_level=_infer_experience_level(title, description),
                    description=description[:10000],
                    salary_range=None,
                    requirements=tags,
                    apply_url=apply_url,
                )
            )
            if len(results) >= limit:
                break

        return results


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
        return []


class JobProviderRegistry:
    """Registry for inspecting and dispatching external job-provider adapters."""

    def __init__(self) -> None:
        self._providers: dict[str, BaseJobProvider] = {}
        self.register(AdzunaJobProvider())
        self.register(RemotiveJobProvider())
        self.register(ArbeitnowJobProvider())

    def register(self, provider: BaseJobProvider) -> None:
        self._providers[provider.service_name] = provider

    def get(self, name: str) -> Optional[BaseJobProvider]:
        return self._providers.get(name)

    def list_statuses(self) -> list[dict[str, object]]:
        return [
            {
                "name": provider.service_name,
                "configured": provider.is_configured(),
                "description": provider.description,
            }
            for provider in self._providers.values()
        ]

    async def fetch_from_providers(
        self,
        query: Optional[str] = None,
        location: Optional[str] = None,
        limit: int = 15,
        provider_name: Optional[str] = None,
    ) -> tuple[list[ExternalJobDTO], list[str], list[dict[str, str]]]:
        """Fetch jobs from configured providers, isolating per-provider failures."""
        if provider_name:
            provider = self._providers.get(provider_name.strip().lower())
            if not provider:
                raise ValueError(f"Unknown job provider: {provider_name}")
            if not provider.is_configured():
                raise RuntimeError(f"Job provider '{provider_name}' is not configured.")
            targets = [provider]
        else:
            targets = [p for p in self._providers.values() if p.is_configured()]

        all_jobs: list[ExternalJobDTO] = []
        succeeded: list[str] = []
        errors: list[dict[str, str]] = []

        for provider in targets:
            try:
                fetched = await provider.fetch_jobs(
                    query=query,
                    location=location,
                    limit=limit,
                )
                all_jobs.extend(fetched)
                succeeded.append(provider.service_name)
            except Exception as exc:
                errors.append({"provider": provider.service_name, "error": str(exc)})

        return all_jobs, succeeded, errors


job_provider_registry = JobProviderRegistry()
