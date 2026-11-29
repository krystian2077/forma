import uuid
from dataclasses import dataclass
from typing import cast

from django.http import HttpRequest


@dataclass(frozen=True)
class Auth:
    """Who is calling. Identifiers only, so a route cannot skip the selectors."""

    user_id: uuid.UUID
    device_id: uuid.UUID


def auth_of(request: HttpRequest) -> Auth:
    return cast("Auth", request.auth)  # type: ignore[attr-defined]
