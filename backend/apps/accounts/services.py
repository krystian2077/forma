import logging
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta
from http import HTTPStatus

from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.accounts import apple, tokens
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
from apps.common.errors import ApiError, UnauthorizedError

logger = logging.getLogger("forma.accounts")

NONCE_MARGIN = timedelta(hours=1)
# Backups are kept for 30 days (deploy/backup.sh); a little longer covers the newest one.
DELETED_ACCOUNT_MEMORY = timedelta(days=35)
# Long enough to retry a refresh whose response was lost; past it a second use looks like theft.
REFRESH_GRACE = timedelta(seconds=30)


@dataclass(frozen=True)
class AppleCredential:
    identity_token: str
    authorization_code: str
    nonce: str
    full_name: str = ""
    device_name: str = ""


@dataclass(frozen=True)
class Tokens:
    access: str
    refresh: str


@dataclass(frozen=True)
class SignIn:
    tokens: Tokens
    user: User
    is_new: bool


def sign_in_with_apple(credential: AppleCredential) -> SignIn:
    try:
        identity = apple.verify_identity_token(credential.identity_token, credential.nonce)
        refresh_token = _exchange(credential.authorization_code, identity)
    except apple.AppleTokenInvalidError as error:
        raise UnauthorizedError("apple_token_invalid") from error
    except apple.AppleUnavailableError as error:
        raise ApiError(
            HTTPStatus.SERVICE_UNAVAILABLE, "apple_unavailable", "Apple did not answer. Try again."
        ) from error
    return _open_account(credential, identity, refresh_token)


def _exchange(code: str, identity: apple.AppleIdentity) -> str:
    if identity.audience == settings.APPLE_EXPO_GO_AUDIENCE:
        return ""  # Only Expo holds the key that could exchange a code issued to Expo Go.
    exchanged = apple.gateway().exchange_code(code)
    if apple.verify_exchanged_token(exchanged.id_token).sub != identity.sub:
        raise apple.AppleTokenInvalidError
    return exchanged.refresh_token


@transaction.atomic
def _open_account(
    credential: AppleCredential, identity: apple.AppleIdentity, refresh_token: str
) -> SignIn:
    _use_nonce(credential.nonce, identity)
    user, is_new = User.objects.get_or_create(
        apple_sub=identity.sub, defaults={"display_name": credential.full_name}
    )
    if not user.is_active:
        raise UnauthorizedError("account_disabled")
    if refresh_token:
        user.apple_refresh_token = encrypt(refresh_token)
    if identity.email:
        user.email_relay = identity.email
    user.save(update_fields=["apple_refresh_token", "email_relay"])
    device = Device.objects.create(user=user, name=credential.device_name)
    issued, _ = _issue(device)
    return SignIn(issued, user, is_new)


def _use_nonce(nonce: str, identity: apple.AppleIdentity) -> None:
    try:
        with transaction.atomic():
            UsedNonce.objects.create(
                nonce_hash=tokens.hash_token(nonce), expires_at=identity.expires_at
            )
    except IntegrityError as error:
        raise UnauthorizedError("apple_token_used") from error


def _issue(device: Device) -> tuple[Tokens, RefreshToken]:
    now = timezone.now()
    raw = tokens.new_refresh()
    stored = RefreshToken.objects.create(
        device=device,
        token_hash=tokens.hash_token(raw),
        expires_at=now + tokens.REFRESH_LIFETIME,
    )
    access = tokens.create_access(Auth(device.user_id, device.id), now)
    return Tokens(access, raw), stored


def refresh(raw: str) -> Tokens:
    # The revocation after theft has to be committed, so the error is raised outside.
    result = _rotate(raw)
    if result is None:
        raise UnauthorizedError("refresh_token_invalid")
    return result


@transaction.atomic
def _rotate(raw: str) -> Tokens | None:
    found = RefreshToken.objects.filter(token_hash=tokens.hash_token(raw)).first()
    if found is None:
        return None
    # The device row serializes refreshes; the token is read again once the lock is held.
    device = Device.objects.select_for_update().filter(id=found.device_id).first()
    current = RefreshToken.objects.select_related("successor").filter(pk=found.pk).first()
    if device is None or current is None:
        return None
    if device.revoked_at or not device.user.is_active or current.expires_at <= timezone.now():
        return None
    if not _take(current):
        _revoke(device)
        logger.warning("refresh token reused, device revoked")
        return None
    issued, stored = _issue(device)
    current.successor = stored
    current.save(update_fields=["successor"])
    device.last_seen_at = timezone.now()
    device.save(update_fields=["last_seen_at"])
    return issued


def _take(current: RefreshToken) -> bool:
    """An old token works briefly until its successor is used: the response may have been lost."""
    successor = current.successor
    if current.superseded or (successor and successor.successor_id):
        return False
    if successor and successor.created_at < timezone.now() - REFRESH_GRACE:
        return False
    if successor:
        successor.superseded = True
        successor.save(update_fields=["superseded"])
    return True


def _revoke(device: Device) -> None:
    device.revoked_at = timezone.now()
    device.save(update_fields=["revoked_at"])


def lock_user(user_id: uuid.UUID) -> bool:
    """Serializes writes of one person until the end of the transaction. False if they are gone."""
    return User.objects.select_for_update(no_key=True).filter(id=user_id).exists()


def sign_out(auth: Auth) -> None:
    devices = Device.objects.filter(id=auth.device_id, user_id=auth.user_id, revoked_at=None)
    devices.update(revoked_at=timezone.now())


def delete_account(auth: Auth) -> None:
    pending = _delete_rows(auth)
    if pending:
        try_revoke(pending)


@transaction.atomic
def _delete_rows(auth: Auth) -> PendingAppleRevocation | None:
    # A push in progress holds this lock too, so it can never write after the account is gone.
    user = User.objects.select_for_update().filter(id=auth.user_id).first()
    if user is None:
        return None
    if user.apple_sub:
        DeletedAccount.objects.update_or_create(
            apple_sub_hash=tokens.hash_token(user.apple_sub),
            defaults={"deleted_at": timezone.now()},
        )
    return _remove(user)


def _remove(user: User) -> PendingAppleRevocation | None:
    pending = None
    if user.apple_refresh_token:
        pending = PendingAppleRevocation.objects.create(encrypted_token=user.apple_refresh_token)
    user.delete()
    return pending


@transaction.atomic
def forget_deleted_accounts(deleted: dict[str, datetime]) -> int:
    """Deletes again the accounts a restored backup brought back. Apple is asked once more at night.

    `deleted` maps a hash of Apple's identifier to when that account was deleted.
    """
    for sub_hash, deleted_at in deleted.items():
        DeletedAccount.objects.update_or_create(
            apple_sub_hash=sub_hash, defaults={"deleted_at": deleted_at}
        )
    remembered = dict(DeletedAccount.objects.values_list("apple_sub_hash", "deleted_at"))
    count = 0
    for user in User.objects.select_for_update().filter(apple_sub__isnull=False):
        when = remembered.get(tokens.hash_token(user.apple_sub or ""))
        # Signing in again after deleting starts a new account, which stays.
        if when and user.created_at < when:
            _remove(user)
            count += 1
    return count


def try_revoke(pending: PendingAppleRevocation) -> bool:
    try:
        apple.gateway().revoke(decrypt(pending.encrypted_token))
    except apple.AppleTokenInvalidError:
        pass  # Apple no longer knows this token, so there is nothing left to revoke.
    except Exception:
        # The account is already gone; whatever failed, the queue keeps the token for a retry.
        logger.warning("apple revocation failed", exc_info=True)
        pending.attempts += 1
        pending.save(update_fields=["attempts"])
        return False
    pending.delete()
    return True


def retry_revocations() -> tuple[int, int]:
    results = [try_revoke(pending) for pending in PendingAppleRevocation.objects.order_by("id")]
    return results.count(True), results.count(False)


def forget_expired() -> None:
    now = timezone.now()
    # A token is accepted a little past its expiry, so its nonce has to outlive it.
    UsedNonce.objects.filter(expires_at__lt=now - NONCE_MARGIN).delete()
    RefreshToken.objects.filter(expires_at__lt=now).delete()
    devices = Device.objects.filter(revoked_at__lt=now - tokens.REFRESH_LIFETIME)
    devices.delete()
    DeletedAccount.objects.filter(deleted_at__lt=now - DELETED_ACCOUNT_MEMORY).delete()
