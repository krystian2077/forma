import io
from datetime import timedelta
from typing import Any

import jwt
import pytest
from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.accounts import apple, services, tokens
from apps.accounts.crypto import decrypt, encrypt
from apps.accounts.models import (
    DeletedAccount,
    Device,
    PendingAppleRevocation,
    RefreshToken,
    UsedNonce,
    User,
)
from apps.common.auth import Auth
from conftest import Api, SignIn, sign_in_body
from tests.apple import FakeApple, identity_token

pytestmark = pytest.mark.django_db


class TestSignIn:
    def test_first_sign_in_creates_an_account(self, anonymous: Api) -> None:
        body = {**sign_in_body("a", "nonce-nonce-nonce"), "full_name": "Anna"}

        response = anonymous.post("/auth/apple", body)

        assert response.status_code == 200
        assert response.json()["is_new"] is True
        assert response.json()["user"]["display_name"] == "Anna"

    def test_next_sign_in_finds_it(self, sign_in: SignIn) -> None:
        assert sign_in("a").user_id == sign_in("a").user_id
        assert User.objects.count() == 1
        assert Device.objects.count() == 2

    def test_apple_token_is_stored_encrypted(self, anna: Api) -> None:
        stored = User.objects.get(id=anna.user_id).apple_refresh_token

        assert "apple-refresh" not in stored
        assert decrypt(stored) == "apple-refresh-apple-user-a"

    def test_a_missing_email_keeps_the_known_one(self, anna: Api, anonymous: Api) -> None:
        body = sign_in_body("apple-user-a", "another-nonce-123")
        body["identity_token"] = identity_token(
            email=None, nonce=tokens.hash_token("another-nonce-123")
        )

        assert anonymous.post("/auth/apple", body).status_code == 200
        assert User.objects.get().email_relay == "relay@privaterelay.appleid.com"

    def test_an_identity_token_works_once(self, anonymous: Api) -> None:
        body = sign_in_body("a", "nonce-nonce-nonce")
        anonymous.post("/auth/apple", body)

        response = anonymous.post("/auth/apple", body)

        assert response.status_code == 401
        assert response.json()["error"]["code"] == "apple_token_used"

    def test_a_code_of_another_user_is_rejected(
        self, anonymous: Api, fake_apple: FakeApple
    ) -> None:
        fake_apple.exchanged_sub = "someone-else"

        response = anonymous.post("/auth/apple", sign_in_body("a", "nonce-nonce-nonce"))

        assert response.json()["error"]["code"] == "apple_token_invalid"
        assert not User.objects.exists()

    def test_apple_down_can_be_retried_with_the_same_token(
        self, anonymous: Api, fake_apple: FakeApple
    ) -> None:
        body = sign_in_body("a", "nonce-nonce-nonce")
        fake_apple.error = apple.AppleUnavailableError()
        first = anonymous.post("/auth/apple", body)
        fake_apple.error = None

        assert first.status_code == 503
        assert first.json()["error"]["code"] == "apple_unavailable"
        assert anonymous.post("/auth/apple", body).status_code == 200

    def test_expo_go_signs_in_without_a_code_in_development_only(
        self, anonymous: Api, fake_apple: FakeApple, settings: Any
    ) -> None:
        settings.APPLE_EXPO_GO_AUDIENCE = "host.exp.Exponent"
        nonce = "nonce-nonce-nonce"
        token = identity_token(aud="host.exp.Exponent", nonce=tokens.hash_token(nonce))
        body = {**sign_in_body("a", nonce), "identity_token": token}

        assert anonymous.post("/auth/apple", body).status_code == 200
        assert fake_apple.exchanges == []

    def test_a_disabled_account_stays_out(self, anna: Api, anonymous: Api) -> None:
        User.objects.update(is_active=False)

        response = anonymous.post("/auth/apple", sign_in_body("apple-user-a", "nonce-nonce-nonce"))

        assert response.json()["error"]["code"] == "account_disabled"
        assert anna.get("/me").status_code == 401

    @pytest.mark.parametrize(
        "change", [{"nonce": "short"}, {"full_name": "a\x00b"}, {"extra": "field"}]
    )
    def test_rejects_malformed_input(self, anonymous: Api, change: dict[str, str]) -> None:
        body = {**sign_in_body("a", "nonce-nonce-nonce"), **change}

        response = anonymous.post("/auth/apple", body)

        assert response.status_code == 422
        assert response.json()["error"]["code"] == "invalid_request"

    def test_validation_errors_do_not_echo_tokens(self, anonymous: Api) -> None:
        response = anonymous.post("/auth/apple", {"identity_token": ["secret-value"]})

        assert b"secret-value" not in response.content

    def test_guessing_is_throttled(self, anonymous: Api) -> None:
        statuses = [
            anonymous.post("/auth/refresh", {"refresh": "x"}).status_code for _ in range(61)
        ]

        assert statuses[-2:] == [401, 429]

    def test_signing_in_has_its_own_limit(self, anna: Api, anonymous: Api) -> None:
        for _ in range(30):
            anonymous.post("/auth/apple", {})

        assert anonymous.post("/auth/apple", {}).status_code == 429
        assert anonymous.post("/auth/refresh", {"refresh": anna.refresh}).status_code == 200


class TestAccessToken:
    def test_me(self, anna: Api) -> None:
        assert anna.get("/me").json()["id"] == anna.user_id

    @pytest.mark.parametrize("token", ["", "x", "a.b.c"])
    def test_rejects_garbage(self, token: str) -> None:
        response = Api(access=token).get("/me")

        assert response.status_code == 401
        assert response.json() == {"error": {"code": "unauthorized", "message": "Sign in again."}}

    @pytest.mark.parametrize(
        "change", [{"exp": 1}, {"iss": "x"}, {"sid": "not-a-uuid"}, {"sub": None}, {"sid": None}]
    )
    def test_rejects_wrong_claims(self, anna: Api, settings: Any, change: dict[str, Any]) -> None:
        key = settings.JWT_SIGNING_KEY
        claims = jwt.decode(anna.access, key, algorithms=["HS256"], issuer="forma") | change
        claims = {name: value for name, value in claims.items() if value is not None}

        assert Api(access=jwt.encode(claims, key)).get("/me").status_code == 401

    def test_rejects_a_foreign_signature(self, anna: Api, settings: Any) -> None:
        claims = jwt.decode(anna.access, options={"verify_signature": False})

        assert Api(access=jwt.encode(claims, "x" * 60)).get("/me").status_code == 401

    def test_a_device_of_another_user_does_not_help(self, anna: Api, bob: Api) -> None:
        claims = jwt.decode(anna.access, options={"verify_signature": False})
        forged = Auth(User.objects.get(id=bob.user_id).id, claims["sid"])

        token = tokens.create_access(forged, timezone.now())

        assert Api(access=token).get("/me").status_code == 401

    def test_sign_out_works_at_once_and_only_for_this_device(
        self, sign_in: SignIn, bob: Api
    ) -> None:
        phone, tablet = sign_in("a"), sign_in("a")

        assert phone.post("/auth/logout").status_code == 204

        assert phone.get("/me").status_code == 401
        assert phone.post("/auth/refresh", {"refresh": phone.refresh}).status_code == 401
        assert tablet.get("/me").status_code == 200
        assert bob.get("/me").status_code == 200


class TestRefresh:
    def refresh(self, token: str) -> Any:
        return Api().post("/auth/refresh", {"refresh": token})

    def test_rotates(self, anna: Api) -> None:
        body = self.refresh(anna.refresh).json()

        assert body["refresh"] != anna.refresh
        assert Api(access=body["access"]).get("/me").json()["id"] == anna.user_id

    def test_only_the_hash_is_stored(self, anna: Api) -> None:
        assert RefreshToken.objects.get().token_hash == tokens.hash_token(anna.refresh)

    def test_a_lost_response_does_not_sign_out(self, anna: Api) -> None:
        self.refresh(anna.refresh)

        second = self.refresh(anna.refresh)

        assert second.status_code == 200
        assert self.refresh(second.json()["refresh"]).status_code == 200

    def test_a_lost_response_is_forgiven_only_for_a_short_while(self, anna: Api) -> None:
        successor = self.refresh(anna.refresh).json()
        RefreshToken.objects.exclude(token_hash=tokens.hash_token(anna.refresh)).update(
            created_at=timezone.now() - services.REFRESH_GRACE - timedelta(seconds=1)
        )

        assert self.refresh(anna.refresh).status_code == 401
        assert self.refresh(successor["refresh"]).status_code == 401
        assert Api(access=successor["access"]).get("/me").status_code == 401

    def test_reuse_after_the_successor_was_used_revokes_the_device(self, anna: Api) -> None:
        second = self.refresh(anna.refresh).json()["refresh"]
        third = self.refresh(second).json()

        assert self.refresh(anna.refresh).status_code == 401

        assert self.refresh(third["refresh"]).status_code == 401
        assert Api(access=third["access"]).get("/me").status_code == 401

    def test_a_replaced_successor_is_treated_as_stolen(self, anna: Api) -> None:
        replaced = self.refresh(anna.refresh).json()["refresh"]
        current = self.refresh(anna.refresh).json()["refresh"]

        assert self.refresh(replaced).status_code == 401
        assert self.refresh(current).status_code == 401

    def test_theft_on_one_device_leaves_the_others(self, sign_in: SignIn) -> None:
        phone, tablet = sign_in("a"), sign_in("a")
        second = self.refresh(phone.refresh).json()["refresh"]
        self.refresh(second)
        self.refresh(phone.refresh)

        assert tablet.get("/me").status_code == 200

    def test_expired(self, anna: Api) -> None:
        RefreshToken.objects.update(expires_at=timezone.now())

        assert self.refresh(anna.refresh).status_code == 401

    def test_unknown(self, anna: Api) -> None:
        assert self.refresh("unknown").json()["error"]["code"] == "refresh_token_invalid"

    def test_disabled_account(self, anna: Api) -> None:
        User.objects.update(is_active=False)

        assert self.refresh(anna.refresh).status_code == 401


class TestDeleteAccount:
    def test_removes_the_user_and_revokes_at_apple(
        self, anna: Api, bob: Api, fake_apple: FakeApple
    ) -> None:
        assert anna.delete("/account").status_code == 204

        assert fake_apple.revoked == ["apple-refresh-apple-user-a"]
        assert not PendingAppleRevocation.objects.exists()
        assert [str(user.id) for user in User.objects.all()] == [bob.user_id]
        assert anna.get("/me").status_code == 401
        assert bob.get("/me").status_code == 200

    @pytest.mark.parametrize("error", [apple.AppleUnavailableError(), ValueError("bad key")])
    def test_does_not_wait_for_apple(
        self, anna: Api, fake_apple: FakeApple, error: Exception
    ) -> None:
        fake_apple.error = error

        assert anna.delete("/account").status_code == 204
        assert not User.objects.exists()
        call_command("retry_apple_revocations")
        assert PendingAppleRevocation.objects.get().attempts == 2

        fake_apple.error = None
        call_command("retry_apple_revocations")
        assert fake_apple.revoked == ["apple-refresh-apple-user-a"]
        assert not PendingAppleRevocation.objects.exists()

    def test_a_token_apple_no_longer_knows_is_done(self, anna: Api, fake_apple: FakeApple) -> None:
        fake_apple.error = apple.AppleTokenInvalidError()
        anna.delete("/account")

        assert not PendingAppleRevocation.objects.exists()

    def test_without_an_apple_token(self, anna: Api, fake_apple: FakeApple) -> None:
        User.objects.update(apple_refresh_token="")

        assert anna.delete("/account").status_code == 204
        assert fake_apple.revoked == []

    def test_deleting_twice_is_harmless(self, anna: Api) -> None:
        claims = jwt.decode(anna.access, options={"verify_signature": False})
        auth = Auth(claims["sub"], claims["sid"])

        services.delete_account(auth)
        services.delete_account(auth)

    def test_signing_in_again_starts_a_new_account(self, anna: Api, sign_in: SignIn) -> None:
        anna.delete("/account")

        assert sign_in("apple-user-a").user_id != anna.user_id


class TestForgetDeletedAccounts:
    """A restored backup must not bring back accounts deleted after it was made (GDPR)."""

    def deleted_list(self) -> io.StringIO:
        rows = DeletedAccount.objects.values_list("apple_sub_hash", "deleted_at")
        return io.StringIO("".join(f"{sub},{at.timestamp()}\n" for sub, at in rows))

    def test_deleting_remembers_only_a_hash(self, anna: Api) -> None:
        anna.delete("/account")

        remembered = DeletedAccount.objects.get()
        assert remembered.apple_sub_hash == tokens.hash_token("apple-user-a")
        assert "apple-user-a" not in str(DeletedAccount.objects.values().get())

    def test_a_restored_account_is_deleted_again(
        self, anna: Api, bob: Api, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        backup = list(User.objects.filter(id=anna.user_id).values())
        anna.delete("/account")
        deleted = self.deleted_list()
        DeletedAccount.objects.all().delete()  # the backup was made before the deletion
        User.objects.create(**backup[0])
        User.objects.filter(id=anna.user_id).update(created_at=backup[0]["created_at"])
        monkeypatch.setattr("sys.stdin", deleted)

        call_command("forget_deleted_accounts")

        assert [str(user.id) for user in User.objects.all()] == [bob.user_id]
        assert DeletedAccount.objects.count() == 1
        assert PendingAppleRevocation.objects.count() == 1

    def test_signing_in_again_after_deleting_is_kept(
        self, anna: Api, sign_in: SignIn, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        anna.delete("/account")
        again = sign_in("apple-user-a")
        monkeypatch.setattr("sys.stdin", self.deleted_list())

        call_command("forget_deleted_accounts")

        assert again.get("/me").status_code == 200

    def test_the_list_is_kept_as_long_as_backups(self, anna: Api) -> None:
        anna.delete("/account")
        DeletedAccount.objects.update(deleted_at=timezone.now() - timedelta(days=29))
        call_command("forget_expired")
        assert DeletedAccount.objects.exists()

        DeletedAccount.objects.update(deleted_at=timezone.now() - timedelta(days=36))
        call_command("forget_expired")
        assert not DeletedAccount.objects.exists()


def test_an_old_encryption_key_still_decrypts(settings: Any) -> None:
    old = encrypt("secret")
    settings.APPLE_TOKEN_ENCRYPTION_KEYS = ["B" * 43 + "=", *settings.APPLE_TOKEN_ENCRYPTION_KEYS]

    assert decrypt(old) == "secret"


def test_forget_expired_keeps_what_is_still_needed(anna: Api) -> None:
    past = timezone.now() - timedelta(days=61)
    user = User.objects.get()
    Device.objects.create(user=user, revoked_at=past)
    UsedNonce.objects.create(nonce_hash="old", expires_at=past)
    RefreshToken.objects.create(
        device=Device.objects.filter(revoked_at=None).get(), token_hash="old", expires_at=past
    )

    call_command("forget_expired")

    assert Device.objects.count() == UsedNonce.objects.count() == RefreshToken.objects.count() == 1


def test_a_nonce_is_kept_as_long_as_its_token_is_accepted() -> None:
    UsedNonce.objects.create(nonce_hash="a", expires_at=timezone.now() - timedelta(minutes=1))

    call_command("forget_expired")

    assert UsedNonce.objects.exists()


def test_an_admin_is_not_an_apple_user() -> None:
    admin = User.objects.create_superuser("admin", "a-long-enough-password")

    assert admin.check_password("a-long-enough-password")
    with pytest.raises(IntegrityError), transaction.atomic():
        User.objects.create(admin_login="x", apple_sub="y")
