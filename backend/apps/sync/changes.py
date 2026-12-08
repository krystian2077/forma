import uuid
from dataclasses import dataclass
from enum import StrEnum
from typing import Any, Literal


class Rejection(StrEnum):
    STALE = "stale"
    UNKNOWN_TABLE = "unknown_table"
    INVALID_PAYLOAD = "invalid_payload"
    MISSING_PARENT = "missing_parent"
    INVALID_ID = "invalid_id"
    QUOTA = "quota"


@dataclass(frozen=True)
class Change:
    table: str
    id: uuid.UUID
    op: Literal["upsert", "delete"]
    updated_at: int
    payload: dict[str, Any] | None = None
