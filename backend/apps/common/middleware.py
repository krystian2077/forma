import logging
import re
import time
import uuid
from collections.abc import Callable

from django.http import HttpRequest, HttpResponse

from apps.common.request_id import request_id

logger = logging.getLogger("forma.request")
SAFE_ID = re.compile(r"[A-Za-z0-9-]{8,64}")


class RequestIdMiddleware:
    """One id across the app, the proxy and the logs. Logs the route, never the body or tokens."""

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        incoming = request.headers.get("X-Request-ID", "")
        current = incoming if SAFE_ID.fullmatch(incoming) else str(uuid.uuid4())
        reset = request_id.set(current)
        started = time.monotonic()
        try:
            response = self.get_response(request)
            response["X-Request-ID"] = current
            match = request.resolver_match
            logger.info(
                "request",
                extra={
                    "method": request.method,
                    # The route pattern, because a shared plan path contains its token.
                    "route": match.route if match else "unmatched",
                    "status": response.status_code,
                    "duration_ms": round((time.monotonic() - started) * 1000),
                },
            )
            return response
        finally:
            request_id.reset(reset)
