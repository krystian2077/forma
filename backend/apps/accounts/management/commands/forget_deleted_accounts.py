import csv
import sys
from datetime import UTC, datetime
from typing import Any

from django.core.management.base import BaseCommand

from apps.accounts.services import forget_deleted_accounts


class Command(BaseCommand):
    help = (
        "After restoring a backup: delete again the accounts deleted since it was made. "
        "Reads 'hash,epoch seconds' lines from stdin, as deploy/restore.sh exports them."
    )

    def handle(self, *_args: Any, **_options: Any) -> None:
        deleted = {
            sub_hash: datetime.fromtimestamp(float(epoch), tz=UTC)
            for sub_hash, epoch in csv.reader(sys.stdin)
        }
        count = forget_deleted_accounts(deleted)
        self.stdout.write(f"forgot {count} restored account(s)")
