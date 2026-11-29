"""A fake Apple with its own signing key, used instead of the real one in tests."""

import hashlib
import json
import time
from dataclasses import dataclass, field
from typing import Any

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from jwt.algorithms import RSAAlgorithm

from apps.accounts import apple

KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
OTHER_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
BUNDLE_ID = "pl.krystianpotaczek.forma"
NONCE = "a-raw-nonce-from-the-app"


def public_key(key: rsa.RSAPrivateKey = KEY, key_id: str = "key-1") -> dict[str, Any]:
    return {**json.loads(RSAAlgorithm.to_jwk(key.public_key())), "kid": key_id, "alg": "RS256"}


def identity_token(key: rsa.RSAPrivateKey = KEY, key_id: str = "key-1", **overrides: Any) -> str:
    now = int(time.time())
    claims = {
        "iss": apple.ISSUER,
        "aud": BUNDLE_ID,
        "sub": "apple-user-a",
        "iat": now,
        "exp": now + 600,
        "nonce": hashlib.sha256(NONCE.encode()).hexdigest(),
        "email": "relay@privaterelay.appleid.com",
    } | overrides
    claims = {name: value for name, value in claims.items() if value is not None}
    return jwt.encode(claims, key, algorithm="RS256", headers={"kid": key_id})


@dataclass
class FakeApple:
    keys: list[dict[str, Any]] = field(default_factory=lambda: [public_key()])
    exchanged_sub: str | None = None
    error: Exception | None = None
    key_fetches: int = 0
    exchanges: list[str] = field(default_factory=list)
    revoked: list[str] = field(default_factory=list)

    def fetch_keys(self) -> list[dict[str, Any]]:
        self.key_fetches += 1
        return self.keys

    def exchange_code(self, code: str) -> apple.AppleTokens:
        self._fail()
        self.exchanges.append(code)
        # A test code is the user it was issued to.
        sub = self.exchanged_sub or code
        return apple.AppleTokens(f"apple-refresh-{sub}", identity_token(sub=sub, nonce=None))

    def revoke(self, refresh_token: str) -> None:
        self._fail()
        self.revoked.append(refresh_token)

    def _fail(self) -> None:
        if self.error:
            raise self.error
