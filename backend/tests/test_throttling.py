import threading
import uuid
from typing import Any

import pytest
from django.http import HttpRequest

from apps.common import throttling
from apps.common.auth import Auth
from config.settings import base
from conftest import Api


def request_of(user_id: uuid.UUID) -> HttpRequest:
    request = HttpRequest()
    request.auth = Auth(user_id, uuid.uuid4())  # type: ignore[attr-defined]
    return request


def test_parallel_requests_do_not_count_against_each_other(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    throttle = throttling.UserThrottle("test", "100/m")
    ann, bob = uuid.uuid4(), uuid.uuid4()
    stored: dict[str, list[float]] = {}
    paused, resume = threading.Event(), threading.Event()

    class SlowCache:
        def get(self, key: str, default: list[float]) -> list[float]:
            if str(ann) in key:
                paused.set()
                resume.wait(5)
            return list(stored.get(key, default))

        def set(self, key: str, value: list[float], _timeout: int) -> None:
            stored[key] = list(value)

    monkeypatch.setattr(throttling.UserThrottle, "cache", SlowCache())
    thread = threading.Thread(target=throttle.allow_request, args=[request_of(ann)])
    thread.start()
    paused.wait(5)
    throttle.allow_request(request_of(bob))
    resume.set()
    thread.join(5)

    assert sorted(len(history) for history in stored.values()) == [1, 1]


@pytest.mark.django_db
def test_syncing_a_lot_does_not_use_up_the_limit_of_other_routes(anna: Api) -> None:
    for _ in range(125):
        anna.get("/content/meta")

    assert anna.get("/me").status_code == 200


def test_the_cache_does_not_drop_counters_of_a_few_hundred_people() -> None:
    options: Any = base.CACHES["default"].get("OPTIONS", {})
    assert options.get("MAX_ENTRIES", 300) >= 100_000
