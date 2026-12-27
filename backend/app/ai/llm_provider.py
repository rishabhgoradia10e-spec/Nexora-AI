import asyncio
import time
from typing import Any, Optional
import httpx

from backend.app.ai.base import BaseLLMProvider
from backend.app.core.config import settings
from backend.app.core.logging import logger

LLM_HTTP_TIMEOUT = httpx.Timeout(connect=10.0, read=30.0, write=10.0, pool=10.0)
LLM_MAX_ATTEMPTS = 2
LLM_RETRY_BACKOFF_SECONDS = 1.0
TRANSIENT_HTTP_STATUSES = {429, 502, 503, 504}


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
            f"{provider_label} rate limit exceeded. Please wait a moment and try again.",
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


def _get_retry_delay(resp: Optional[httpx.Response] = None) -> float:
    if resp is not None:
        raw_retry_after = resp.headers.get("retry-after", "").strip()
        if raw_retry_after.isdigit():
            return min(float(raw_retry_after), 3.0)
    return LLM_RETRY_BACKOFF_SECONDS


async def _post_json_with_retry(
    provider_label: str,
    model: str,
    url: str,
    headers: dict[str, str],
    json_body: dict[str, Any],
) -> dict[str, Any]:
    """Execute an upstream LLM POST with bounded retries, safe logging, and total-time cap."""
    last_http_error: Optional[httpx.HTTPStatusError] = None
    last_req_error: Optional[httpx.RequestError] = None

    for attempt in range(1, LLM_MAX_ATTEMPTS + 1):
        started = time.perf_counter()
        try:
            async with httpx.AsyncClient(timeout=LLM_HTTP_TIMEOUT) as client:
                resp = await client.post(url, headers=headers, json=json_body)
                resp.raise_for_status()
                elapsed_ms = int((time.perf_counter() - started) * 1000)
                logger.info(
                    f"LLM request succeeded: provider={provider_label} model={model} "
                    f"attempt={attempt} duration_ms={elapsed_ms}"
                )
                return resp.json()
        except httpx.HTTPStatusError as exc:
            elapsed_ms = int((time.perf_counter() - started) * 1000)
            code = exc.response.status_code
            logger.warning(
                f"LLM HTTP error: provider={provider_label} model={model} "
                f"attempt={attempt} status={code} duration_ms={elapsed_ms}"
            )
            last_http_error = exc
            if code in TRANSIENT_HTTP_STATUSES and attempt < LLM_MAX_ATTEMPTS:
                await asyncio.sleep(_get_retry_delay(exc.response))
                continue
            raise _map_http_status_error(provider_label, exc) from None
        except httpx.RequestError as exc:
            elapsed_ms = int((time.perf_counter() - started) * 1000)
            logger.warning(
                f"LLM request error: provider={provider_label} model={model} "
                f"attempt={attempt} error_type={type(exc).__name__} duration_ms={elapsed_ms}"
            )
            last_req_error = exc
            if attempt < LLM_MAX_ATTEMPTS:
                await asyncio.sleep(_get_retry_delay())
                continue
            raise _map_request_error(provider_label, exc) from None

    if last_http_error is not None:
        raise _map_http_status_error(provider_label, last_http_error) from None
    if last_req_error is not None:
        raise _map_request_error(provider_label, last_req_error) from None
    raise AIProviderError(f"{provider_label} request failed.", status_code=502)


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
        generation_config: dict[str, Any] = {
            "temperature": temperature,
            "maxOutputTokens": int(kwargs.get("max_tokens", 1200)),
        }
        if "2.5" in self.model:
            generation_config["thinkingConfig"] = {"thinkingBudget": 0}
        response_mime_type = kwargs.get("response_mime_type")
        if response_mime_type:
            generation_config["responseMimeType"] = str(response_mime_type)

        body: dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": generation_config,
        }
        if system_instruction:
            body["systemInstruction"] = {"parts": [{"text": system_instruction}]}

        data = await _post_json_with_retry(
            provider_label="Gemini",
            model=self.model,
            url=url,
            headers={"x-goog-api-key": self.api_key},
            json_body=body,
        )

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

        data = await _post_json_with_retry(
            provider_label="OpenAI",
            model=self.model,
            url="https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {self.api_key}"},
            json_body={
                "model": self.model,
                "messages": messages,
                "temperature": temperature,
                "max_tokens": int(kwargs.get("max_tokens", 1200)),
            },
        )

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
            "max_tokens": int(kwargs.get("max_tokens", 1500)),
            "temperature": temperature,
            "messages": [{"role": "user", "content": prompt}],
        }
        if system_instruction:
            body["system"] = system_instruction

        data = await _post_json_with_retry(
            provider_label="Anthropic",
            model=self.model,
            url="https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": self.api_key,
                "anthropic-version": "2023-06-01",
            },
            json_body=body,
        )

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
