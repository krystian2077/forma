"""Sign in with Apple. Everything that talks to Apple is behind `AppleGateway`."""

import hashlib
import hmac
import json
import time
from dataclasses import dataclass
from datetime import UTC, datetime
from functools import lru_cache
from typing import Any, Protocol

import httpx
import jwt
from django.conf import settings
from django.utils.module_loading import import_string

ISSUER = "https://appleid.apple.com"
TIMEOUT_S = 10
CLIENT_SECRET_LIFETIME_S = 300
# The server clock may differ from Apple's by this much.
LEEWAY_S = 60
JWKS_LIFETIME_S = 24 * 3600
# An unknown key id triggers a download; without a pause, forged tokens could flood Apple.
JWKS_MIN_REFRESH_S = 30


class AppleTokenInvalidError(Exception):
    pass


class AppleUnavailableError(Exception):
    pass


class AppleGateway(Protocol):
    def fetch_keys(self) -> list[dict[str, Any]]: ...

    def exchange_code(self, code: str) -> "AppleTokens": ...

    def revoke(self, refresh_token: str) -> None: ...


@dataclass(frozen=True)
class AppleTokens:
    refresh_token: str
    id_token: str


@dataclass(frozen=True)
class AppleIdentity:
    sub: str
    email: str
    audience: str
    expires_at: datetime


class HttpAppleGateway:
    def fetch_keys(self) -> list[dict[str, Any]]:
        keys: list[dict[str, Any]] = self._call("GET", "/auth/keys").get("keys", [])
        return keys

    def exchange_code(self, code: str) -> AppleTokens:
        body = self._call("POST", "/auth/token", {"grant_type": "authorization_code", "code": code})
        try:
            return AppleTokens(body["refresh_token"], body["id_token"])
        except KeyError as error:
            raise AppleUnavailableError from error

    def revoke(self, refresh_token: str) -> None:
        self._call(
            "POST", "/auth/revoke", {"token": refresh_token, "token_type_hint": "refresh_token"}
        )

    def _call(self, method: str, path: str, form: dict[str, str] | None = None) -> dict[str, Any]:
        data = form and {
            **form,
            "client_id": settings.APPLE_BUNDLE_ID,
            "client_secret": _client_secret(),
        }
        try:
            url = settings.APPLE_BASE_URL + path
            response = httpx.request(method, url, data=data, timeout=TIMEOUT_S)
            body = response.json() if response.content else {}
        except (httpx.HTTPError, json.JSONDecodeError) as error:
            raise AppleUnavailableError from error
        if not isinstance(body, dict):
            raise AppleUnavailableError
        if body.get("error") == "invalid_grant":
            raise AppleTokenInvalidError
        if not response.is_success:
            # invalid_client and the like are our misconfiguration, not the user's fault.
            raise AppleUnavailableError
        return body


def _client_secret() -> str:
    now = int(time.time())
    claims = {
        "iss": settings.APPLE_TEAM_ID,
        "iat": now,
        "exp": now + CLIENT_SECRET_LIFETIME_S,
        "aud": ISSUER,
        "sub": settings.APPLE_BUNDLE_ID,
    }
    headers = {"kid": settings.APPLE_KEY_ID}
    return jwt.encode(claims, settings.APPLE_PRIVATE_KEY, algorithm="ES256", headers=headers)


class _KeyCache:
    def __init__(self) -> None:
        self._keys: dict[str, jwt.PyJWK] = {}
        self._fetched_at = float("-inf")

    def get(self, key_id: str) -> jwt.PyJWK:
        age = time.monotonic() - self._fetched_at
        is_missing = key_id not in self._keys and age > JWKS_MIN_REFRESH_S
        if is_missing or age > JWKS_LIFETIME_S:
            fetched = gateway().fetch_keys()
            keys = [jwt.PyJWK(key, algorithm="RS256") for key in fetched if key.get("kty") == "RSA"]
            self._keys = {str(key.key_id): key for key in keys}
            self._fetched_at = time.monotonic()
        try:
            return self._keys[key_id]
        except KeyError:
            raise AppleTokenInvalidError from None


@lru_cache(maxsize=1)
def gateway() -> AppleGateway:
    factory = import_string(settings.APPLE_GATEWAY)
    result: AppleGateway = factory()
    return result


@lru_cache(maxsize=1)
def _keys() -> _KeyCache:
    return _KeyCache()


def verify_identity_token(token: str, raw_nonce: str) -> AppleIdentity:
    claims = _decode(token)
    expected = hashlib.sha256(raw_nonce.encode()).hexdigest()
    if not hmac.compare_digest(str(claims.get("nonce", "")).encode(), expected.encode()):
        raise AppleTokenInvalidError
    return _identity(claims)


def verify_exchanged_token(token: str) -> AppleIdentity:
    """The token comes straight from Apple over TLS, so the nonce has already been checked."""
    return _identity(_decode(token))


def _decode(token: str) -> dict[str, Any]:
    audiences = [settings.APPLE_BUNDLE_ID]
    if settings.APPLE_EXPO_GO_AUDIENCE:
        audiences.append(settings.APPLE_EXPO_GO_AUDIENCE)
    try:
        key_id = str(jwt.get_unverified_header(token).get("kid"))
        claims: dict[str, Any] = jwt.decode(
            token,
            _keys().get(key_id),
            algorithms=["RS256"],
            audience=audiences,
            issuer=ISSUER,
            leeway=LEEWAY_S,
            options={"require": ["exp", "iat", "aud", "iss", "sub"]},
        )
    except jwt.PyJWTError as error:
        raise AppleTokenInvalidError from error
    if not isinstance(claims["aud"], str) or not claims["sub"]:
        raise AppleTokenInvalidError
    return claims


def _identity(claims: dict[str, Any]) -> AppleIdentity:
    return AppleIdentity(
        sub=claims["sub"],
        email=str(claims.get("email", "")),
        audience=claims["aud"],
        expires_at=datetime.fromtimestamp(claims["exp"], UTC),
    )


def reset_caches() -> None:
    gateway.cache_clear()
    _keys.cache_clear()
