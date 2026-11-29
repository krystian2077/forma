from apps.accounts.models import Device, User
from apps.common.auth import Auth


def is_signed_in(auth: Auth) -> bool:
    return Device.objects.filter(
        id=auth.device_id, user_id=auth.user_id, revoked_at=None, user__is_active=True
    ).exists()


def get_profile(auth: Auth) -> User:
    return User.objects.get(id=auth.user_id)
