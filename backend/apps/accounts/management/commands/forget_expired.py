from typing import Any

from django.core.management.base import BaseCommand

from apps.accounts.services import forget_expired


class Command(BaseCommand):
    help = "Remove expired nonces, refresh tokens and long revoked devices."

    def handle(self, *_args: Any, **_options: Any) -> None:
        forget_expired()
