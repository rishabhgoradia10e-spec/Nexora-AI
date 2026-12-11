import time
import uuid
from starlette.types import ASGIApp, Receive, Scope, Send
from backend.app.core.logging import logger


class SecurityHeadersMiddleware:
    """Pure ASGI middleware injecting OWASP-recommended security headers."""

    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_security_headers(message):
            if message["type"] == "http.response.start":
                headers = list(message.get("headers", []))
                headers.extend([
                    (b"x-content-type-options", b"nosniff"),
                    (b"x-frame-options", b"DENY"),
                    (b"x-xss-protection", b"1; mode=block"),
                    (b"referrer-policy", b"strict-origin-when-cross-origin"),
                    (b"permissions-policy", b"geolocation=(), microphone=(), camera=()"),
                ])
                message["headers"] = headers
            await send(message)

        await self.app(scope, receive, send_with_security_headers)


class RequestContextMiddleware:
    """Pure ASGI middleware attaching unique X-Request-ID and logging request latency."""

    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request_headers = dict(scope.get("headers", []))
        raw_request_id = request_headers.get(b"x-request-id")
        request_id = raw_request_id.decode("utf-8") if raw_request_id else str(uuid.uuid4())
        start_time = time.time()
        status_code = [500]

        async def send_with_tracking(message):
            if message["type"] == "http.response.start":
                status_code[0] = message.get("status", 200)
                process_time = (time.time() - start_time) * 1000
                headers = list(message.get("headers", []))
                headers.extend([
                    (b"x-request-id", request_id.encode("utf-8")),
                    (b"x-process-time-ms", f"{process_time:.2f}".encode("utf-8")),
                ])
                message["headers"] = headers
            await send(message)

        try:
            await self.app(scope, receive, send_with_tracking)
        finally:
            process_time = (time.time() - start_time) * 1000
            method = scope.get("method", "GET")
            path = scope.get("path", "")
            logger.debug(
                f"Method={method} Path={path} Status={status_code[0]} "
                f"Duration={process_time:.2f}ms RequestId={request_id}"
            )
