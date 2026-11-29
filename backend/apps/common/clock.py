import time


def now_ms() -> int:
    """The server clock for records, in one place so that tests can replace it."""
    return time.time_ns() // 1_000_000
