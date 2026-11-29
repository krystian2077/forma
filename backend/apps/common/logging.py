import json
import logging
import traceback
from datetime import UTC, datetime

from apps.common.request_id import request_id

EXTRA_FIELDS = ("method", "route", "status", "duration_ms", "count")


class JsonFormatter(logging.Formatter):
    """Only known fields, and no exception values: database errors quote user data in them."""

    def format(self, record: logging.LogRecord) -> str:
        # Third-party arguments may carry paths with tokens, so only our own messages are expanded.
        ours = record.name.startswith("forma")
        entry: dict[str, object] = {
            "time": datetime.fromtimestamp(record.created, UTC).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage() if ours else str(record.msg),
            "request_id": request_id.get(),
        }
        entry |= {name: getattr(record, name) for name in EXTRA_FIELDS if hasattr(record, name)}
        if record.exc_info and record.exc_info[0]:
            entry["exception"] = record.exc_info[0].__name__
            entry["stack"] = traceback.format_tb(record.exc_info[2])
        return json.dumps(entry)
