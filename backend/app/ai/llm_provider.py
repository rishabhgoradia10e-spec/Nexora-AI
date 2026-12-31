import asyncio
import re
import time
from typing import Any, Optional
import httpx

from backend.app.ai.base import BaseLLMProvider
from backend.app.core.config import settings
from backend.app.core.logging import logger

LLM_HTTP_TIMEOUT = httpx.Timeout(connect=10.0, read=55.0, write=10.0, pool=10.0)
LLM_MAX_ATTEMPTS = 2
LLM_RETRY_BACKOFF_SECONDS = 1.0
TRANSIENT_HTTP_STATUSES = {502, 503, 504}


class AIProviderError(Exception):
    """Sanitized upstream AI provider error safe to surface to API callers."""

    def __init__(
        self,
        message: str,
        status_code: int = 502,
        retry_after_seconds: Optional[int] = None,
        quota_exhausted: bool = False,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.retry_after_seconds = retry_after_seconds
        self.quota_exhausted = quota_exhausted


def _extract_retry_after_seconds(resp: httpx.Response) -> Optional[int]:
    raw_header = resp.headers.get("retry-after", "").strip()
    if raw_header.isdigit():
        return max(1, int(raw_header))
    try:
        payload = resp.json()
    except Exception:
        return None

    details = payload.get("error", {}).get("details")
    if isinstance(details, list):
        for item in details:
            if isinstance(item, dict) and isinstance(item.get("retryDelay"), str):
                match = re.search(r"(\d+)", item["retryDelay"])
                if match:
                    return max(1, int(match.group(1)))
    return None


def _is_quota_exhausted_429(resp: httpx.Response) -> bool:
    try:
        body_text = resp.text.lower()
    except Exception:
        body_text = ""

    indicators = (
        "perday",
        "daily",
        "free_tier_requests",
        "quota exceeded",
        "insufficient_quota",
        "billing",
        "limit: 0",
    )
    if any(ind in body_text for ind in indicators):
        return True

    retry_after = _extract_retry_after_seconds(resp)
    return retry_after is not None and retry_after > 10


def _map_http_status_error(provider_label: str, exc: httpx.HTTPStatusError) -> AIProviderError:
    code = exc.response.status_code
    if code in (401, 403):
        return AIProviderError(
            f"{provider_label} authentication failed. Please check the configured API key.",
            status_code=503,
        )
    if code == 429:
        retry_after = _extract_retry_after_seconds(exc.response)
        quota_exhausted = _is_quota_exhausted_429(exc.response)
        if quota_exhausted:
            wait_hint = f" Retry in ~{retry_after}s." if retry_after else " Daily or tier quota may be exhausted."
            return AIProviderError(
                f"{provider_label} API quota exhausted.{wait_hint}",
                status_code=429,
                retry_after_seconds=retry_after or 60,
                quota_exhausted=True,
            )
        wait_hint = f" Please wait {retry_after}s and try again." if retry_after else " Please wait a moment and try again."
        return AIProviderError(
            f"{provider_label} rate limit exceeded.{wait_hint}",
            status_code=429,
            retry_after_seconds=retry_after or 20,
            quota_exhausted=False,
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


def _should_retry_429(resp: httpx.Response) -> Optional[float]:
    """Only retry 429 once if it is a short transient rate-limit (<=5s) and not exhausted quota."""
    if _is_quota_exhausted_429(resp):
        return None
    retry_after = _extract_retry_after_seconds(resp)
    if retry_after is not None and retry_after > 5:
        return None
    return float(retry_after) if retry_after is not None else LLM_RETRY_BACKOFF_SECONDS


async def _post_json_with_retry(
    provider_label: str,
    model: str,
    url: str,
    headers: dict[str, str],
    json_body: dict[str, Any],
) -> dict[str, Any]:
    """Execute an upstream LLM POST with safe logging and bounded retries (never retrying exhausted quota)."""
    last_http_error: Optional[httpx.HTTPStatusError] = None
    last_req_error: Optional[httpx.RequestError] = None
    total_started = time.perf_counter()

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
            if attempt < LLM_MAX_ATTEMPTS:
                if code == 429:
                    delay = _should_retry_429(exc.response)
                    if delay is not None:
                        await asyncio.sleep(delay)
                        continue
                elif code in TRANSIENT_HTTP_STATUSES:
                    await asyncio.sleep(LLM_RETRY_BACKOFF_SECONDS)
                    continue
            raise _map_http_status_error(provider_label, exc) from None
        except httpx.RequestError as exc:
            elapsed_ms = int((time.perf_counter() - started) * 1000)
            logger.warning(
                f"LLM request error: provider={provider_label} model={model} "
                f"attempt={attempt} error_type={type(exc).__name__} duration_ms={elapsed_ms}"
            )
            last_req_error = exc
            total_elapsed = time.perf_counter() - total_started
            can_retry_timeout = not isinstance(exc, httpx.ReadTimeout) or total_elapsed < 25.0
            if attempt < LLM_MAX_ATTEMPTS and can_retry_timeout:
                await asyncio.sleep(LLM_RETRY_BACKOFF_SECONDS)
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
        if "2.5-flash" in self.model.lower():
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


def get_configured_llm_providers() -> list[tuple[BaseLLMProvider, str]]:
    """Return configured LLM providers in priority order (never inventing keys)."""
    pref = settings.AI_PROVIDER.strip().lower()
    model = settings.AI_MODEL.strip()

    available: dict[str, BaseLLMProvider] = {}
    if settings.GEMINI_API_KEY.strip():
        gemini_model = model if pref in ("gemini", "auto") else ""
        available["gemini"] = GeminiLLMProvider(settings.GEMINI_API_KEY.strip(), gemini_model)
    if settings.OPENAI_API_KEY.strip():
        openai_model = model if pref == "openai" else ""
        available["openai"] = OpenAILLMProvider(settings.OPENAI_API_KEY.strip(), openai_model)
    if settings.ANTHROPIC_API_KEY.strip():
        anthropic_model = model if pref == "anthropic" else ""
        available["anthropic"] = AnthropicLLMProvider(settings.ANTHROPIC_API_KEY.strip(), anthropic_model)

    if not available:
        return []

    if pref in available:
        order = [pref] + [name for name in ("gemini", "openai", "anthropic") if name != pref and name in available]
    elif pref in ("gemini", "auto"):
        order = [name for name in ("gemini", "openai", "anthropic") if name in available]
    else:
        return []

    return [(available[name], name) for name in order]


def get_configured_llm_provider() -> tuple[Optional[BaseLLMProvider], Optional[str]]:
    """Return the primary configured LLM provider, or (None, None) if unconfigured."""
    providers = get_configured_llm_providers()
    if not providers:
        return None, None
    return providers[0]


async def generate_with_fallback(
    providers: list[tuple[BaseLLMProvider, str]],
    prompt: str,
    system_instruction: Optional[str] = None,
    temperature: float = 0.3,
    **kwargs: Any,
) -> tuple[str, str]:
    """Try configured providers in order; fall back only to other configured providers."""
    last_error: Optional[AIProviderError] = None
    for index, (provider, name) in enumerate(providers):
        try:
            text = await provider.generate_completion(
                prompt=prompt,
                system_instruction=system_instruction,
                temperature=temperature,
                **kwargs,
            )
            return text, name
        except AIProviderError as exc:
            last_error = exc
            if index + 1 < len(providers):
                next_name = providers[index + 1][1]
                logger.warning(
                    f"Primary AI provider '{name}' failed (status={exc.status_code}); "
                    f"falling back to configured provider '{next_name}'."
                )
                continue
            raise

    if last_error is not None:
        raise last_error
    raise AIProviderError("No AI provider is configured.", status_code=503)
