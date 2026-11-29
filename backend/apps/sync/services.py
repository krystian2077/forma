import uuid

from django.db import transaction
from django.db.models import Max

from apps.accounts.services import lock_user
from apps.common import clock
from apps.common.errors import UnauthorizedError
from apps.sync.batch import Batch
from apps.sync.changes import Change, Rejection
from apps.sync.models import SyncState
from apps.training.tables import TABLES

TOMBSTONE_LIFETIME_MS = 30 * 24 * 3600 * 1000


@transaction.atomic
def push(user_id: uuid.UUID, changes: list[Change]) -> list[Rejection | None]:
    # Held until commit, so numbers become visible in the order they were given.
    if not lock_user(user_id):
        raise UnauthorizedError
    state, _ = SyncState.objects.get_or_create(user_id=user_id)
    outcomes = Batch(state, clock.now_ms()).apply(changes)
    state.save(update_fields=["last_seq"])
    return outcomes


def start_new_epoch() -> None:
    """After a restore the phones know more than the server, so they have to push everything."""
    for state in SyncState.objects.all():
        state.epoch = uuid.uuid4()
        state.save(update_fields=["epoch"])


def purge_deleted() -> int:
    """Really removes what was deleted long ago. Devices that missed it start from zero."""
    user_ids = SyncState.objects.values_list("user_id", flat=True)
    return sum(_purge_user(user_id) for user_id in list(user_ids))


@transaction.atomic
def _purge_user(user_id: uuid.UUID) -> int:
    if not lock_user(user_id):
        return 0
    state = SyncState.objects.get(user_id=user_id)
    limit = clock.now_ms() - TOMBSTONE_LIFETIME_MS
    count = 0
    # Children first: removing a parent removes its children in the database.
    for table in reversed(TABLES):
        old = table.model._default_manager.filter(user_id=user_id, deleted_at__lt=limit)
        highest = old.aggregate(highest=Max("server_seq"))["highest"] or 0
        state.purged_seq = max(state.purged_seq, highest)
        count += old.count()
        old.delete()
    state.save(update_fields=["purged_seq"])
    return count
