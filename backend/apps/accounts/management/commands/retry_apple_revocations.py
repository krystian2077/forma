from typing import Any

from django.core.management.base import BaseCommand

from apps.accounts.services import retry_revocations


class Command(BaseCommand):
    help = "Revoke Apple tokens of deleted accounts that Apple did not accept the first time."

    def handle(self, *_args: Any, **_options: Any) -> None:
        done, failed = retry_revocations()
        self.stdout.write(f"revoked {done}, still waiting {failed}")
