import re
from typing import Any

# docs/02 T-09: no personal data. Only these survive; everything else is dropped.
ALLOWED = {
    "event_id",
    "timestamp",
    "start_timestamp",
    "platform",
    "level",
    "logger",
    "release",
    "environment",
    "exception",
    "sdk",
    "type",
    "contexts",
    "transaction",
    "transaction_info",
}
ALLOWED_TRACE = {"trace_id", "span_id", "parent_span_id", "op", "status"}
SHARE_TOKEN = re.compile(r"(plans/share/)[^/\s<]+")


def scrub_event(event: Any, _hint: Any) -> Any:
    clean = {key: value for key, value in event.items() if key in ALLOWED}
    contexts = clean.pop("contexts", {})
    clean["contexts"] = {}
    if "runtime" in contexts:
        clean["contexts"]["runtime"] = contexts["runtime"]
    if "trace" in contexts:
        trace = contexts["trace"]
        clean["contexts"]["trace"] = {k: v for k, v in trace.items() if k in ALLOWED_TRACE}
    if "transaction" in clean:
        clean["transaction"] = SHARE_TOKEN.sub(r"\1-", clean["transaction"])
    for error in clean.get("exception", {}).get("values", []):
        # Database errors quote the offending row.
        error.pop("value", None)
        error.pop("mechanism", None)
        for frame in error.get("stacktrace", {}).get("frames", []):
            frame.pop("vars", None)
    return clean
