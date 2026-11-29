import secrets
import uuid
from datetime import timedelta
from http import HTTPStatus
from typing import Any

from django.db import transaction
from django.db.models import F
from django.utils import timezone

from apps.accounts.services import lock_user
from apps.common.errors import ApiError, NotFoundError, UnauthorizedError
from apps.sharing.models import SharedPlan

LIFETIME = timedelta(days=90)
MAX_ACTIVE = 50
TOKEN_BYTES = 16


@transaction.atomic
def share_plan(user_id: uuid.UUID, snapshot: dict[str, Any]) -> SharedPlan:
    if not lock_user(user_id):
        raise UnauthorizedError
    now = timezone.now()
    if SharedPlan.objects.filter(created_by=user_id, expires_at__gt=now).count() >= MAX_ACTIVE:
        raise ApiError(HTTPStatus.CONFLICT, "too_many_shared_plans", "Revoke an older link first.")
    return SharedPlan.objects.create(
        token=secrets.token_urlsafe(TOKEN_BYTES),
        created_by_id=user_id,
        plan_snapshot=snapshot,
        expires_at=now + LIFETIME,
    )


def open_shared(token: str) -> SharedPlan:
    found = SharedPlan.objects.filter(token=token, expires_at__gt=timezone.now())
    found.update(opens=F("opens") + 1)
    plan = found.first()
    if plan is None:
        raise NotFoundError
    return plan


def revoke(user_id: uuid.UUID, token: str) -> None:
    deleted, _ = SharedPlan.objects.filter(created_by=user_id, token=token).delete()
    if not deleted:
        raise NotFoundError


def forget_expired() -> None:
    SharedPlan.objects.filter(expires_at__lte=timezone.now()).delete()
