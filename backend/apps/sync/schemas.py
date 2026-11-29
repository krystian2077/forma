import uuid
from typing import Annotated, Any, Literal, Union

from ninja import Schema
from pydantic import Field, create_model

from apps.common.fields import Millis
from apps.common.schemas import StrictSchema
from apps.sync.changes import Rejection
from apps.training.tables import TABLES

MAX_CHANGES = 200


class ChangeIn(StrictSchema):
    table: Annotated[str, Field(max_length=40)]
    id: uuid.UUID
    op: Literal["upsert", "delete"]
    updated_at: Millis
    # Checked per record, so that one bad record does not block the others.
    payload: dict[str, Any] | None = None


class PushIn(StrictSchema):
    changes: Annotated[list[ChangeIn], Field(max_length=MAX_CHANGES)]


class ChangeRef(Schema):
    # The place in the request: one push may contain several edits of one record.
    index: int
    table: str
    id: uuid.UUID


class RejectedChange(ChangeRef):
    code: Rejection


class PushOut(Schema):
    accepted: list[ChangeRef]
    rejected: list[RejectedChange]


class PulledRecord(Schema):
    id: uuid.UUID
    server_seq: int
    version: int
    updated_at: int
    deleted_at: int | None


def _record_schema(name: str, payload: type[Schema]) -> type[Schema]:
    title = payload.__name__.removesuffix("Payload") + "Record"
    fields: Any = {"table": (Literal[name], ...), "payload": (payload | None, ...)}
    return create_model(title, __base__=PulledRecord, **fields)


RECORDS = tuple(_record_schema(table.name, table.schema) for table in TABLES)
AnyRecord: Any = Annotated[Union[RECORDS], Field(discriminator="table")]  # noqa: UP007


class PullOut(Schema):
    changes: list[AnyRecord]
    # Sent back as it is. Null until the first push.
    cursor: str | None
    has_more: bool
