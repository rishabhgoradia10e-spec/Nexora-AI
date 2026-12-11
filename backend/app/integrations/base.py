from abc import ABC, abstractmethod
from typing import Any, Dict


class BaseExternalIntegration(ABC):
    """Abstract interface for external third-party API adapters (e.g., job boards, professional networks)."""

    def __init__(self, service_name: str):
        self.service_name = service_name

    @abstractmethod
    async def verify_connectivity(self) -> bool:
        """Verify API keys and network connectivity to the third-party service."""
        raise NotImplementedError
