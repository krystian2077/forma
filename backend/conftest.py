import hashlib
import json
from collections.abc import Callable, Iterator
from dataclasses import dataclass, field
from typing import Any

import pytest
from django.core.cache import cache
from django.test import Client

from apps.accounts import apple
from tests.apple import FakeApple, identity_token


@pytest.fixture(autouse=True)
def fake_apple(monkeypatch: pytest.MonkeyPatch) -> Iterator[FakeApple]:
    fake = FakeApple()
    apple.reset_caches()
    cache.clear()
    monkeypatch.setattr(apple, "gateway", lambda: fake)
    yield fake
    apple._keys.cache_clear()


@dataclass
class Api:
    """A small HTTP client for one signed-in (or anonymous) device."""

    access: str = ""
    refresh: str = ""
    user_id: str = ""
    client: Client = field(default_factory=Client)

    def call(self, method: str, path: str, body: Any = None) -> Any:
        headers = {"Authorization": f"Bearer {self.access}"} if self.access else {}
        data = "" if body is None else json.dumps(body)
        return self.client.generic(
            method, f"/api/v1{path}", content_type="application/json", headers=headers, data=data
        )

    def get(self, path: str) -> Any:
        return self.call("GET", path)

    def post(self, path: str, body: Any = None) -> Any:
        return self.call("POST", path, body)

    def delete(self, path: str) -> Any:
        return self.call("DELETE", path)


def sign_in_body(sub: str, nonce: str) -> dict[str, str]:
    return {
        "identity_token": identity_token(sub=sub, nonce=hashlib.sha256(nonce.encode()).hexdigest()),
        "authorization_code": sub,
        "nonce": nonce,
    }


SignIn = Callable[..., Api]


@pytest.fixture
def sign_in(db: None) -> SignIn:
    count = 0

    def run(sub: str = "apple-user-a") -> Api:
        nonlocal count
        count += 1
        response = Api().post("/auth/apple", sign_in_body(sub, f"nonce-for-sign-in-{count}"))
        assert response.status_code == 200, response.content
        body = response.json()
        return Api(body["access"], body["refresh"], body["user"]["id"])

    return run


@pytest.fixture
def anna(sign_in: SignIn) -> Api:
    return sign_in("apple-user-a")


@pytest.fixture
def bob(sign_in: SignIn) -> Api:
    return sign_in("apple-user-b")


@pytest.fixture
def anonymous() -> Api:
    return Api()
