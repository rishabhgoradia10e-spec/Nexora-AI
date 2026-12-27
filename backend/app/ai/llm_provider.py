from typing import Any, Optional
import httpx

from backend.app.ai.base import BaseLLMProvider
from backend.app.core.config import settings


class AIProviderError(Exception):
    """Sanitized upstream AI provider error safe to surface to API callers."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.status_code = status_code


def _map_http_status_error(provider_label: str, exc: httpx.HTTPStatusError) -> AIProviderError:
    code = exc.response.status_code
    if code in (401, 403):
        return AIProviderError(
            f"{provider_label} authentication failed. Please check the configured API key.",
            status_code=503,
        )
    if code == 429:
        return AIProviderError(
            f"{provider_label} rate limit exceeded. Please try again shortly.",
            status_code=429,
        )
    return AIProviderError(
        f"{provider_label} returned an upstream error (HTTP {code}).",
        status_code=502,
    )


def _map_request_error(provider_label: str, exc: httpx.RequestError) -> AIProviderError:
    if isinstance(exc, httpx.TimeoutException):
        return AIProviderError(
            f"{provider_label} request timed out. Please try again.",
            status_code=504,
        )
    return AIProviderError(
        f"Unable to connect to {provider_label}. Please try again later.",
        status_code=502,
    )


class GeminiLLMProvider(BaseLLMProvider):
    """Google Gemini REST API provider (uses x-goog-api-key header, never URL query params)."""

    def __init__(self, api_key: str, model: str = "gemini-2.0-flash") -> None:
        self.api_key = api_key
        self.model = model or "gemini-2.0-flash"

    async def generate_completion(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.4,
        **kwargs: Any,
    ) -> str:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.model}:generateContent"
        )
        body: dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": temperature},
        }
        if system_instruction:
            body["systemInstruction"] = {"parts": [{"text": system_instruction}]}

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.post(
                    url,
                    headers={"x-goog-api-key": self.api_key},
                    json=body,
                )
                resp.raise_for_status()
                data = resp.json()
        except httpx.HTTPStatusError as exc:
            raise _map_http_status_error("Gemini", exc) from None
        except httpx.RequestError as exc:
            raise _map_request_error("Gemini", exc) from None

        candidates = data.get("candidates") or []
        parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
        text = "".join(p.get("text", "") for p in parts).strip()
        if not text:
            raise AIProviderError("Gemini returned an empty response.", status_code=502)
        return text


class OpenAILLMProvider(BaseLLMProvider):
    """OpenAI Chat Completions REST API provider."""

    def __init__(self, api_key: str, model: str = "gpt-4o-mini") -> None:
        self.api_key = api_key
        self.model = model or "gpt-4o-mini"

    async def generate_completion(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.4,
        **kwargs: Any,
    ) -> str:
        messages = []
        if system_instruction:
            messages.append({"role": "system", "content": system_instruction})
        messages.append({"role": "user", "content": prompt})

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {self.api_key}"},
                    json={"model": self.model, "messages": messages, "temperature": temperature},
                )
                resp.raise_for_status()
                data = resp.json()
        except httpx.HTTPStatusError as exc:
            raise _map_http_status_error("OpenAI", exc) from None
        except httpx.RequestError as exc:
            raise _map_request_error("OpenAI", exc) from None

        choices = data.get("choices") or []
        text = choices[0]["message"]["content"].strip() if choices else ""
        if not text:
            raise AIProviderError("OpenAI returned an empty response.", status_code=502)
        return text


class AnthropicLLMProvider(BaseLLMProvider):
    """Anthropic Messages REST API provider."""

    def __init__(self, api_key: str, model: str = "claude-3-5-haiku-latest") -> None:
        self.api_key = api_key
        self.model = model or "claude-3-5-haiku-latest"

    async def generate_completion(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.4,
        **kwargs: Any,
    ) -> str:
        body: dict[str, Any] = {
            "model": self.model,
            "max_tokens": 1500,
            "temperature": temperature,
            "messages": [{"role": "user", "content": prompt}],
        }
        if system_instruction:
            body["system"] = system_instruction

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": self.api_key,
                        "anthropic-version": "2023-06-01",
                    },
                    json=body,
                )
                resp.raise_for_status()
                data = resp.json()
        except httpx.HTTPStatusError as exc:
            raise _map_http_status_error("Anthropic", exc) from None
        except httpx.RequestError as exc:
            raise _map_request_error("Anthropic", exc) from None

        blocks = data.get("content") or []
        text = "".join(b.get("text", "") for b in blocks if b.get("type") == "text").strip()
        if not text:
            raise AIProviderError("Anthropic returned an empty response.", status_code=502)
        return text


def get_configured_llm_provider() -> tuple[Optional[BaseLLMProvider], Optional[str]]:
    """Return the configured LLM provider (Gemini primary), or (None, None) if unconfigured."""
    pref = settings.AI_PROVIDER.strip().lower()
    model = settings.AI_MODEL.strip()

    if pref in ("gemini", "auto") and settings.GEMINI_API_KEY.strip():
        return GeminiLLMProvider(settings.GEMINI_API_KEY.strip(), model), "gemini"
    if pref in ("openai", "auto") and settings.OPENAI_API_KEY.strip():
        return OpenAILLMProvider(settings.OPENAI_API_KEY.strip(), model), "openai"
    if pref in ("anthropic", "auto") and settings.ANTHROPIC_API_KEY.strip():
        return AnthropicLLMProvider(settings.ANTHROPIC_API_KEY.strip(), model), "anthropic"

    return None, None
