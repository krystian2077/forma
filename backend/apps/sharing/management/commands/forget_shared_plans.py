from typing import Any

from django.core.management.base import BaseCommand

from apps.sharing.services import forget_expired


class Command(BaseCommand):
    help = "Remove shared plans whose links have expired."

    def handle(self, *_args: Any, **_options: Any) -> None:
        forget_expired()
