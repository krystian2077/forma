import uuid

from django.conf import settings
from django.db import models


class SyncState(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, primary_key=True, related_name="+"
    )
    # Changes when a backup is restored: cursors given out before no longer mean anything.
    epoch = models.UUIDField(default=uuid.uuid4)
    # The number given to the latest change. Grows only under the lock on the user row (ADR 0025).
    last_seq = models.BigIntegerField(default=0)
    # The highest number of a tombstone that no longer exists.
    purged_seq = models.BigIntegerField(default=0)

    def __str__(self) -> str:
        return str(self.user_id)
