import time
from typing import Any

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec

from apps.accounts import apple
from tests.apple import NONCE, OTHER_KEY, FakeApple, identity_token, public_key


def test_accepts_a_token_signed_by_apple_for_this_app() -> None:
    identity = apple.verify_identity_token(identity_token(), NONCE)

    assert identity.sub == "apple-user-a"
    assert identity.email == "relay@privaterelay.appleid.com"


@pytest.mark.parametrize(
    "token",
    [
        pytest.param(identity_token(key=OTHER_KEY), id="foreign signature"),
        pytest.param(identity_token(iss="https://evil.example"), id="issuer"),
        pytest.param(identity_token(aud="another.app"), id="audience"),
        pytest.param(identity_token(aud="host.exp.Exponent"), id="Expo Go outside development"),
        pytest.param(identity_token(aud=["pl.krystianpotaczek.forma", "x"]), id="many audiences"),
        pytest.param(identity_token(exp=int(time.time()) - 61), id="expired"),
        pytest.param(identity_token(iat=int(time.time()) + 120), id="from the future"),
        pytest.param(identity_token(exp=None), id="no expiry"),
        pytest.param(identity_token(sub=""), id="empty subject"),
        pytest.param(identity_token(sub=None), id="no subject"),
        pytest.param(identity_token(nonce="0" * 64), id="nonce"),
        pytest.param(identity_token(nonce=NONCE), id="unhashed nonce"),
        pytest.param(identity_token(nonce=None), id="no nonce"),
        pytest.param(identity_token(key_id="unknown"), id="unknown key"),
        pytest.param("not-a-token", id="garbage"),
        pytest.param("ż.ż.ż", id="not ASCII"),
        pytest.param(
            jwt.encode({"sub": "x"}, "", algorithm="none", headers={"kid": "key-1"}),
            id="no signature",
        ),
        pytest.param(
            jwt.encode({"sub": "x"}, "public-key-as-secret" * 3, "HS256", headers={"kid": "key-1"}),
            id="symmetric algorithm",
        ),
    ],
)
def test_rejects(token: str) -> None:
    with pytest.raises(apple.AppleTokenInvalidError):
        apple.verify_identity_token(token, NONCE)


def test_keys_are_cached(fake_apple: FakeApple) -> None:
    for _ in range(3):
        apple.verify_identity_token(identity_token(), NONCE)

    assert fake_apple.key_fetches == 1


def test_a_rotated_key_is_downloaded(
    fake_apple: FakeApple, monkeypatch: pytest.MonkeyPatch
) -> None:
    apple.verify_identity_token(identity_token(), NONCE)
    fake_apple.keys = [public_key(OTHER_KEY, "key-2")]
    now = time.monotonic()
    monkeypatch.setattr(time, "monotonic", lambda: now + apple.JWKS_MIN_REFRESH_S + 1)

    apple.verify_identity_token(identity_token(OTHER_KEY, "key-2"), NONCE)

    assert fake_apple.key_fetches == 2


def test_forged_key_ids_do_not_flood_apple(fake_apple: FakeApple) -> None:
    for index in range(5):
        with pytest.raises(apple.AppleTokenInvalidError):
            apple.verify_identity_token(identity_token(key_id=f"forged-{index}"), NONCE)

    assert fake_apple.key_fetches == 1


def test_a_clock_slightly_behind_apple_does_not_block_signing_in() -> None:
    apple.verify_identity_token(identity_token(iat=int(time.time()) + 10), NONCE)


def test_a_key_of_another_type_does_not_break_signing_in(fake_apple: FakeApple) -> None:
    fake_apple.keys = [{"kty": "EC", "kid": "ec", "crv": "P-256"}, public_key()]

    apple.verify_identity_token(identity_token(), NONCE)


class TestHttpGateway:
    @pytest.fixture(autouse=True)
    def client_key(self, settings: Any) -> ec.EllipticCurvePrivateKey:
        key = ec.generate_private_key(ec.SECP256R1())
        settings.APPLE_TEAM_ID = "TEAM123456"
        settings.APPLE_KEY_ID = "KEY1234567"
        settings.APPLE_PRIVATE_KEY = key.private_bytes(
            serialization.Encoding.PEM,
            serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption(),
        ).decode()
        return key

    @pytest.fixture
    def sent(self, monkeypatch: pytest.MonkeyPatch) -> dict[str, Any]:
        state: dict[str, Any] = {"response": httpx.Response(200)}

        def request(method: str, url: str, **kwargs: Any) -> httpx.Response:
            state.update(method=method, url=url, **kwargs)
            if isinstance(state["response"], Exception):
                raise state["response"]
            response: httpx.Response = state["response"]
            return response

        monkeypatch.setattr(httpx, "request", request)
        return state

    def test_exchanges_a_code_with_a_short_lived_client_secret(
        self, sent: dict[str, Any], client_key: ec.EllipticCurvePrivateKey
    ) -> None:
        sent["response"] = httpx.Response(200, json={"refresh_token": "r", "id_token": "i"})

        assert apple.HttpAppleGateway().exchange_code("c") == apple.AppleTokens("r", "i")

        assert sent["url"] == "https://appleid.apple.com/auth/token"
        assert sent["data"]["code"] == "c"
        secret = sent["data"]["client_secret"]
        claims = jwt.decode(
            secret, client_key.public_key(), algorithms=["ES256"], audience=apple.ISSUER
        )
        assert jwt.get_unverified_header(secret)["kid"] == "KEY1234567"
        assert claims["iss"] == "TEAM123456"
        assert claims["exp"] - claims["iat"] == 300

    def test_revokes(self, sent: dict[str, Any]) -> None:
        apple.HttpAppleGateway().revoke("r")

        assert sent["url"] == "https://appleid.apple.com/auth/revoke"
        assert sent["data"]["token"] == "r"
        assert sent["data"]["token_type_hint"] == "refresh_token"

    def test_fetches_keys_without_a_secret(self, sent: dict[str, Any]) -> None:
        sent["response"] = httpx.Response(200, json={"keys": [{"kid": "1"}]})

        assert apple.HttpAppleGateway().fetch_keys() == [{"kid": "1"}]
        assert sent["data"] is None

    def test_an_invalid_code_is_the_callers_fault(self, sent: dict[str, Any]) -> None:
        sent["response"] = httpx.Response(400, json={"error": "invalid_grant"})

        with pytest.raises(apple.AppleTokenInvalidError):
            apple.HttpAppleGateway().exchange_code("c")

    @pytest.mark.parametrize(
        "response",
        [
            httpx.Response(400, json={"error": "invalid_client"}),
            httpx.Response(503, text="down"),
            httpx.Response(200, json=[]),
            httpx.Response(200, json={}),
            httpx.ConnectError("no network"),
        ],
    )
    def test_everything_else_is_unavailability(self, sent: dict[str, Any], response: Any) -> None:
        sent["response"] = response

        with pytest.raises(apple.AppleUnavailableError):
            apple.HttpAppleGateway().exchange_code("c")
