from typing import Any

from django.core.management.base import BaseCommand

from apps.sync.services import start_new_epoch


class Command(BaseCommand):
    help = "Run after restoring a backup: devices will push everything again."

    def handle(self, *_args: Any, **_options: Any) -> None:
        start_new_epoch()
