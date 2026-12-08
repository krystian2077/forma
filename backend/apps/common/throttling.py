from copy import copy

from django.http import HttpRequest
from ninja.throttling import AnonRateThrottle, SimpleRateThrottle

from apps.common.auth import auth_of


class _PerRequest(SimpleRateThrottle):
    """Ninja keeps one throttle per route and writes the current request's key into it, so two
    threads could count against each other. Every request works on its own copy instead."""

    def allow_request(self, request: HttpRequest) -> bool:
        own = copy(self)
        if super(_PerRequest, own).allow_request(request):
            return True
        # Read by wait() right after a refusal; only the hint in Retry-After depends on it.
        self.history, self.now = own.history, own.now
        return False


class AuthThrottle(_PerRequest, AnonRateThrottle):
    """Per address and scope, so a burst of sign-ins does not block refreshing and back."""

    def __init__(self, scope: str, rate: str) -> None:
        self.scope = scope
        super().__init__(rate)


class PublicThrottle(_PerRequest, AnonRateThrottle):
    scope = "public"


class UserThrottle(_PerRequest):
    """Per account and scope. Ninja's own version would key on the whole auth object."""

    def __init__(self, scope: str, rate: str) -> None:
        self.scope = scope
        super().__init__(rate)

    def get_cache_key(self, request: HttpRequest) -> str:
        return f"throttle_{self.scope}_{auth_of(request).user_id}"
