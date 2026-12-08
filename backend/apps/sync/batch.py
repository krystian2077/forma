"""Applies one push to the tables. The caller holds the lock and the transaction."""

import uuid
from typing import Any

from django.conf import settings
from pydantic import ValidationError

from apps.sync.changes import Change, Rejection
from apps.sync.models import SyncState
from apps.training.models import Session, SyncedModel
from apps.training.tables import TABLES, SyncTable

Indexed = tuple[int, Change]
Rows = dict[uuid.UUID, SyncedModel]

# A workout ends once. Whichever phone ended it, the end survives every later row (ADR 0049).
SESSION_END = ("status", "ended_at", "duration_s")


class Batch:
    def __init__(self, state: SyncState, now: int) -> None:
        self._state = state
        self._user_id = state.user_id
        self._now = now
        self._rows: dict[str, Rows] = {}
        self._room = 0  # new rows the table being applied still has space for

    def apply(self, changes: list[Change]) -> list[Rejection | None]:
        """The outcome of each change, in the order they came."""
        outcomes: list[Rejection | None] = [Rejection.UNKNOWN_TABLE] * len(changes)
        for table in TABLES:
            own = [(i, change) for i, change in enumerate(changes) if change.table == table.name]
            if own:
                self._apply_to_table(table, own, outcomes)
        return outcomes

    def _apply_to_table(
        self, table: SyncTable, changes: list[Indexed], outcomes: list[Rejection | None]
    ) -> None:
        rows = self._load(table, {change.id for _, change in changes})
        self._rows[table.name] = rows
        self._room = (
            _limit(table) - table.model._default_manager.filter(user_id=self._user_id).count()
        )
        parents = self._load_parents(table, changes)
        dirty: Rows = {}
        for index, change in changes:
            result = self._apply_one(table, change, parents)
            if isinstance(result, SyncedModel):
                dirty[change.id] = result
            outcomes[index] = result if isinstance(result, Rejection) else None
        self._save(table, dirty)

    def _load(self, table: SyncTable, ids: set[uuid.UUID]) -> Rows:
        found = table.model._default_manager.filter(user_id=self._user_id, id__in=ids)
        return {row.id: row for row in found}

    def _load_parents(self, table: SyncTable, changes: list[Indexed]) -> set[uuid.UUID]:
        if table.parent is None:
            return set()
        column, name = table.parent
        wanted = {_as_uuid((change.payload or {}).get(column)) for _, change in changes} - {None}
        known = {id for id, row in self._rows.get(name, {}).items() if row.deleted_at is None}
        parent = next(item for item in TABLES if item.name == name)
        stored = parent.model._default_manager.filter(
            user_id=self._user_id, id__in=wanted, deleted_at__isnull=True
        )
        return known | set(stored.values_list("id", flat=True))

    def _apply_one(
        self, table: SyncTable, change: Change, parents: set[uuid.UUID]
    ) -> SyncedModel | Rejection | None:
        row = self._rows[table.name].get(change.id)
        if row and min(change.updated_at, self._now) < row.updated_at:
            return self._late_end(table, row, change, parents)
        if change.op == "delete":
            return self._delete(row, change)
        content = self._validate(table, change, parents)
        if isinstance(content, Rejection):
            return content
        if row is None:
            if self._room <= 0:
                return Rejection.QUOTA
            self._room -= 1
        return self._upsert(table, change, content)

    def _late_end(
        self, table: SyncTable, row: SyncedModel, change: Change, parents: set[uuid.UUID]
    ) -> SyncedModel | Rejection:
        """An older row may still end a workout that the newer one thinks is running."""
        if not _ends_running(row, change):
            return Rejection.STALE
        content = self._validate(table, change, parents)
        if isinstance(content, Rejection):
            return content
        for name in SESSION_END:
            setattr(row, name, content[name])
        return row

    def _delete(self, row: SyncedModel | None, change: Change) -> SyncedModel | None:
        if row is None or (row.deleted_at and self._adds_nothing(row, change)):
            return None
        row.updated_at = row.deleted_at = min(change.updated_at, self._now)
        return row

    def _validate(
        self, table: SyncTable, change: Change, parents: set[uuid.UUID]
    ) -> dict[str, Any] | Rejection:
        try:
            payload = table.schema.model_validate(change.payload)
        except ValidationError:
            return Rejection.INVALID_PAYLOAD
        if table.id_rule and table.id_rule(self._user_id, payload) != change.id:
            return Rejection.INVALID_ID
        if table.parent and getattr(payload, table.parent[0]) not in parents:
            return Rejection.MISSING_PARENT
        return payload.model_dump()

    def _upsert(
        self, table: SyncTable, change: Change, content: dict[str, Any]
    ) -> SyncedModel | None:
        rows = self._rows[table.name]
        row = rows.get(change.id)
        if row is None:
            row = table.model(user_id=self._user_id, id=change.id, version=0)
            rows[change.id] = row
        else:
            if _keeps_end(row, content):
                content |= {name: getattr(row, name) for name in SESSION_END}
            if (
                row.deleted_at is None
                and self._adds_nothing(row, change)
                and all(getattr(row, name) == value for name, value in content.items())
            ):
                return None
        for name, value in content.items():
            setattr(row, name, value)
        row.deleted_at = None
        row.updated_at = min(change.updated_at, self._now)
        return row

    def _adds_nothing(self, row: SyncedModel, change: Change) -> bool:
        # A repeated change from a clock running ahead is cut to a new "now" every time.
        return change.updated_at == row.updated_at or change.updated_at > self._now

    def _save(self, table: SyncTable, dirty: Rows) -> None:
        for row in dirty.values():
            self._state.last_seq += 1
            row.server_seq = self._state.last_seq
            row.version += 1
        columns = [field.name for field in table.model._meta.concrete_fields]
        table.model._default_manager.bulk_create(
            dirty.values(),
            update_conflicts=True,
            unique_fields=["user", "id"],
            update_fields=[name for name in columns if name not in {"pk", "user", "id"}],
        )


def _limit(table: SyncTable) -> int:
    limits: dict[str, int] = settings.SYNC_ROW_LIMITS
    return limits.get(table.name, settings.SYNC_ROW_LIMIT)


def _is_running(status: object) -> bool:
    return status == "active"


def _ends_running(row: SyncedModel, change: Change) -> bool:
    status = (change.payload or {}).get("status")
    return (
        isinstance(row, Session)
        and change.op == "upsert"
        and row.deleted_at is None
        and _is_running(row.status)
        and status is not None
        and not _is_running(status)
    )


def _keeps_end(row: SyncedModel, content: dict[str, Any]) -> bool:
    return (
        isinstance(row, Session)
        and row.deleted_at is None
        and not _is_running(row.status)
        and _is_running(content["status"])
    )


def _as_uuid(value: object) -> uuid.UUID | None:
    try:
        return uuid.UUID(str(value))
    except ValueError:
        return None
