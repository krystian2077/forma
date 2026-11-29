import hashlib
import secrets
import uuid
from datetime import datetime, timedelta

import jwt
from django.conf import settings

from apps.common.auth import Auth

ACCESS_LIFETIME = timedelta(minutes=15)
REFRESH_LIFETIME = timedelta(days=60)
ISSUER = "forma"


def create_access(auth: Auth, now: datetime) -> str:
    claims = {
        "iss": ISSUER,
        "sub": str(auth.user_id),
        "sid": str(auth.device_id),
        "iat": now,
        "exp": now + ACCESS_LIFETIME,
    }
    return jwt.encode(claims, settings.JWT_SIGNING_KEY, algorithm="HS256")


def read_access(token: str) -> Auth | None:
    try:
        claims = jwt.decode(
            token,
            settings.JWT_SIGNING_KEY,
            algorithms=["HS256"],
            issuer=ISSUER,
            options={"require": ["exp", "sub", "sid"]},
        )
        return Auth(uuid.UUID(claims["sub"]), uuid.UUID(claims["sid"]))
    except (jwt.PyJWTError, ValueError, TypeError, AttributeError):
        return None


def new_refresh() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    # The token is 256 random bits, so a slow password hash would add nothing.
    return hashlib.sha256(token.encode()).hexdigest()
