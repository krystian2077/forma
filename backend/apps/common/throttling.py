from django.http import HttpRequest
from ninja.throttling import AnonRateThrottle, SimpleRateThrottle

from apps.common.auth import auth_of


class AuthThrottle(AnonRateThrottle):
    scope = "sign-in"


class PublicThrottle(AnonRateThrottle):
    scope = "public"


class UserThrottle(SimpleRateThrottle):
    """Per account. Ninja's own version would key on the whole auth object."""

    scope = "user"

    def get_cache_key(self, request: HttpRequest) -> str:
        return f"throttle_{self.scope}_{auth_of(request).user_id}"
