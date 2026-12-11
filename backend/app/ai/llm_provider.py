from typing import Any, Optional
import httpx

from backend.app.ai.base import BaseLLMProvider
from backend.app.core.config import settings


class GeminiLLMProvider(BaseLLMProvider):
    """Google Gemini REST API provider."""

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
            f"{self.model}:generateContent?key={self.api_key}"
        )
        body: dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": temperature},
        }
        if system_instruction:
            body["systemInstruction"] = {"parts": [{"text": system_instruction}]}

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(url, json=body)
            resp.raise_for_status()
            data = resp.json()
            candidates = data.get("candidates") or []
            parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
            text = "".join(p.get("text", "") for p in parts).strip()
            if not text:
                raise RuntimeError("AI provider returned an empty response.")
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

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json={"model": self.model, "messages": messages, "temperature": temperature},
            )
            resp.raise_for_status()
            data = resp.json()
            choices = data.get("choices") or []
            text = choices[0]["message"]["content"].strip() if choices else ""
            if not text:
                raise RuntimeError("AI provider returned an empty response.")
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
            blocks = data.get("content") or []
            text = "".join(b.get("text", "") for b in blocks if b.get("type") == "text").strip()
            if not text:
                raise RuntimeError("AI provider returned an empty response.")
            return text


def get_configured_llm_provider() -> tuple[Optional[BaseLLMProvider], Optional[str]]:
    """Return the configured LLM provider from environment settings, or (None, None) if unconfigured."""
    pref = settings.AI_PROVIDER.strip().lower()
    model = settings.AI_MODEL.strip()

    if pref in ("gemini", "auto") and settings.GEMINI_API_KEY.strip():
        return GeminiLLMProvider(settings.GEMINI_API_KEY.strip(), model), "gemini"
    if pref in ("openai", "auto") and settings.OPENAI_API_KEY.strip():
        return OpenAILLMProvider(settings.OPENAI_API_KEY.strip(), model), "openai"
    if pref in ("anthropic", "auto") and settings.ANTHROPIC_API_KEY.strip():
        return AnthropicLLMProvider(settings.ANTHROPIC_API_KEY.strip(), model), "anthropic"

    return None, None
