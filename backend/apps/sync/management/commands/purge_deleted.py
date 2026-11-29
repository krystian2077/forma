from typing import Any

from django.core.management.base import BaseCommand

from apps.sync.services import purge_deleted


class Command(BaseCommand):
    help = "Remove records deleted more than 30 days ago."

    def handle(self, *_args: Any, **_options: Any) -> None:
        self.stdout.write(f"purged {purge_deleted()}")
