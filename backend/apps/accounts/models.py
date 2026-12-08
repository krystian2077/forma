import uuid
from typing import ClassVar

from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.db import models
from django.db.models import Q
from django.utils import timezone


class UserManager(BaseUserManager["User"]):
    def create_superuser(self, admin_login: str, password: str) -> "User":
        user = self.model(admin_login=admin_login, is_staff=True, is_superuser=True)
        user.set_password(password)
        user.save()
        return user


class User(AbstractBaseUser, PermissionsMixin):
    """People sign in with Apple; `admin_login` with a password exists for the admin panel only."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    apple_sub = models.CharField(max_length=255, unique=True, null=True)  # noqa: DJ001
    admin_login = models.CharField(max_length=64, unique=True, null=True)  # noqa: DJ001
    email_relay = models.EmailField(blank=True, default="")
    display_name = models.CharField(max_length=100, blank=True, default="")
    apple_refresh_token = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD = "admin_login"
    REQUIRED_FIELDS: ClassVar[list[str]] = []
    objects = UserManager()

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(apple_sub__isnull=False) ^ Q(admin_login__isnull=False),
                name="user_signs_in_one_way",
            ),
        ]

    def __str__(self) -> str:
        return str(self.id)


class Device(models.Model):
    """A signed-in installation. Revoking it ends its access and refresh tokens at once."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="devices")
    name = models.CharField(max_length=100, blank=True, default="")
    platform = models.CharField(max_length=20, default="ios")
    created_at = models.DateTimeField(auto_now_add=True)
    last_seen_at = models.DateTimeField(auto_now_add=True)
    revoked_at = models.DateTimeField(null=True)

    def __str__(self) -> str:
        return str(self.id)


class RefreshToken(models.Model):
    device = models.ForeignKey(Device, on_delete=models.CASCADE, related_name="refresh_tokens")
    token_hash = models.CharField(max_length=64, unique=True)
    successor = models.OneToOneField("self", on_delete=models.SET_NULL, null=True)
    superseded = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now)
    expires_at = models.DateTimeField(db_index=True)

    def __str__(self) -> str:
        return str(self.pk)


class UsedNonce(models.Model):
    nonce_hash = models.CharField(max_length=64, primary_key=True)
    expires_at = models.DateTimeField(db_index=True)

    def __str__(self) -> str:
        return self.nonce_hash


class PendingAppleRevocation(models.Model):
    """Nothing but the encrypted token: the account it belonged to is already gone."""

    encrypted_token = models.TextField()
    attempts = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return str(self.pk)


class DeletedAccount(models.Model):
    """Who deleted their account and when, so a restored backup can forget them again.

    Only a hash of Apple's identifier: enough to recognise the account, nothing about the person.
    """

    apple_sub_hash = models.CharField(max_length=64, primary_key=True)
    deleted_at = models.DateTimeField(db_index=True)

    def __str__(self) -> str:
        return self.apple_sub_hash
