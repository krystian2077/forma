import heapq
import uuid
from dataclasses import dataclass
from http import HTTPStatus
from typing import Any

from apps.common.errors import ApiError
from apps.sync.models import SyncState
from apps.training.models import SyncedModel
from apps.training.tables import TABLES, SyncTable

PAGE_SIZE = 500


@dataclass(frozen=True)
class Page:
    changes: list[dict[str, Any]]
    cursor: int
    epoch: uuid.UUID | None
    has_more: bool


@dataclass(frozen=True)
class Cursor:
    since: int = 0
    epoch: uuid.UUID | None = None


def pull(user_id: uuid.UUID, start: Cursor, limit: int = PAGE_SIZE) -> Page:
    # Read before the rows: a push committed while the tables are read waits for the next pull.
    state = _state(user_id)
    since = start.since
    if since and (start.epoch != state.epoch or since > state.last_seq):
        raise ApiError(HTTPStatus.GONE, "server_restored", "Push everything again, then pull.")
    found = [
        (row.server_seq, table, row)
        for table in TABLES
        for row in _rows(table, user_id, since, state.last_seq)[: limit + 1]
    ]
    # Read again after the rows: a purge in the meantime may have removed some of them.
    purged_seq = _state(user_id).purged_seq
    if 0 < since < purged_seq:
        raise ApiError(HTTPStatus.GONE, "cursor_expired", "Pull everything again.")
    page = heapq.nsmallest(limit + 1, found, key=lambda item: item[0])
    has_more = len(page) > limit
    page = page[:limit]
    cursor = page[-1][0] if has_more else state.last_seq
    epoch = state.epoch if state.last_seq else None
    return Page([_record(table, row) for _, table, row in page], cursor, epoch, has_more)


def _state(user_id: uuid.UUID) -> SyncState:
    return SyncState.objects.filter(user_id=user_id).first() or SyncState(user_id=user_id)


def _rows(table: SyncTable, user_id: uuid.UUID, since: int, high: int) -> Any:
    return table.model._default_manager.filter(
        user_id=user_id, server_seq__gt=since, server_seq__lte=high
    ).order_by("server_seq")


def _record(table: SyncTable, row: SyncedModel) -> dict[str, Any]:
    is_deleted = row.deleted_at is not None
    fields = table.schema.model_fields
    return {
        "table": table.name,
        "id": row.id,
        "server_seq": row.server_seq,
        "version": row.version,
        "updated_at": row.updated_at,
        "deleted_at": row.deleted_at,
        "payload": None if is_deleted else {name: getattr(row, name) for name in fields},
    }
