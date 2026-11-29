"""Field types shared by request schemas. Whatever passes them, PostgreSQL can store."""

import json
import math
import uuid
from typing import Annotated, Any

from pydantic import AfterValidator, Field, JsonValue

MAX_INT = 2_147_483_647
MAX_TIMESTAMP_MS = 253_402_300_799_999  # the end of the year 9999
MAX_JSON_CHARS = 32_768
MAX_JSON_DEPTH = 12


def storable_text(value: str) -> str:
    if "\x00" in value or any("\ud800" <= char <= "\udfff" for char in value):
        raise ValueError("cannot be stored as text")
    return value


def _check_json(value: Any, depth: int = 0) -> None:
    if depth > MAX_JSON_DEPTH:
        raise ValueError("nested too deeply")
    if isinstance(value, str):
        storable_text(value)
    elif isinstance(value, float) and not math.isfinite(value):
        raise ValueError("not a finite number")
    elif isinstance(value, int) and abs(value) > 2**53:
        raise ValueError("JavaScript would round this number")
    elif isinstance(value, dict):
        for key, item in value.items():
            storable_text(key)
            _check_json(item, depth + 1)
    elif isinstance(value, list):
        for item in value:
            _check_json(item, depth + 1)


def storable_json(value: Any) -> Any:
    _check_json(value)
    if len(json.dumps(value)) > MAX_JSON_CHARS:
        raise ValueError("too large")
    return value


# Pydantic itself rejects lone surrogates; the pattern puts the NUL rule into OpenAPI.
Text = Annotated[str, Field(pattern=r"^[^\x00]*$")]
ShortText = Annotated[Text, Field(max_length=200)]
LongText = Annotated[Text, Field(max_length=4000)]
Key = Annotated[str, Field(pattern=r"^[a-z][A-Za-z0-9_.]{0,99}$")]
Json = Annotated[JsonValue, AfterValidator(storable_json)]
JsonObject = Annotated[dict[str, JsonValue], AfterValidator(storable_json)]
Count = Annotated[int, Field(ge=0, le=MAX_INT, strict=True)]
Positive = Annotated[int, Field(ge=1, le=MAX_INT, strict=True)]
Total = Annotated[int, Field(ge=0, le=2**53, strict=True)]
Millis = Annotated[int, Field(ge=0, le=MAX_TIMESTAMP_MS, strict=True)]
Weekday = Annotated[int, Field(ge=1, le=7, strict=True)]
Weekdays = Annotated[list[Weekday], Field(max_length=7)]
TimeOfDay = Annotated[str, Field(pattern=r"^([01][0-9]|2[0-3]):[0-5][0-9]$")]
Flag = Annotated[bool, Field(strict=True)]
Uuid = uuid.UUID
