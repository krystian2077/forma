import json
import logging
from typing import Any

import pytest
import sentry_sdk
from django.db import connection

from apps.common.logging import JsonFormatter
from apps.common.sentry import scrub_event
from conftest import Api

SECRET = "anna@example.com"


@pytest.mark.django_db
def test_health(anonymous: Api) -> None:
    assert anonymous.get("/health").json() == {"status": "ok"}


@pytest.mark.django_db
def test_docs_have_a_stable_address(anonymous: Api) -> None:
    response = anonymous.client.get("/api/docs", follow=True)

    assert response.status_code == 200
    assert response.redirect_chain[0][0] == "/api/v1/docs"


@pytest.mark.django_db
def test_a_crash_is_an_error_without_details(
    anonymous: Api, monkeypatch: pytest.MonkeyPatch
) -> None:
    def crash() -> None:
        raise RuntimeError(SECRET)

    monkeypatch.setattr(connection, "cursor", crash)
    response = anonymous.get("/health")

    assert response.status_code == 500
    assert response.json()["error"]["code"] == "internal_error"
    assert SECRET.encode() not in response.content


@pytest.mark.django_db
def test_an_unreadable_body(anna: Api) -> None:
    response = anna.client.post(
        "/api/v1/sync/push",
        "{",
        content_type="application/json",
        headers={"Authorization": f"Bearer {anna.access}"},
    )

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "invalid_request"


@pytest.mark.django_db
def test_a_body_that_is_too_large(anna: Api, settings: Any) -> None:
    settings.DATA_UPLOAD_MAX_MEMORY_SIZE = 10

    response = anna.post("/sync/push", {"changes": []})

    assert response.status_code == 413
    assert response.json()["error"]["code"] == "too_large"


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("sent", "kept"),
    [("0123456789abcdef", True), ("bad\nvalue-here", False), ("x" * 100, False), ("", False)],
)
def test_request_id(anonymous: Api, sent: str, kept: bool) -> None:
    response = anonymous.client.get("/api/v1/health", headers={"X-Request-ID": sent})

    assert (response["X-Request-ID"] == sent) is kept
    assert len(response["X-Request-ID"]) >= 8


@pytest.mark.django_db
def test_logs_contain_the_route_and_not_the_token(
    anonymous: Api, caplog: pytest.LogCaptureFixture
) -> None:
    token = "tokentokentokentokento"
    with caplog.at_level(logging.INFO):
        anonymous.get(f"/plans/share/{token}")

    lines = [JsonFormatter().format(record) for record in caplog.records]
    assert any('"route"' in line and "{" in line for line in lines)
    assert not any(token in line for line in lines)


def test_logs_leave_out_exception_values() -> None:
    try:
        raise ValueError(SECRET)
    except ValueError as error:
        info = (type(error), error, error.__traceback__)
    record = logging.LogRecord("django.request", 40, "", 1, "Failed: %s", (SECRET,), info)

    line = JsonFormatter().format(record)

    assert SECRET not in line
    assert json.loads(line)["exception"] == "ValueError"


def test_a_real_sentry_event_has_no_personal_data() -> None:
    sent: list[Any] = []

    def capture(event: Any, hint: Any) -> None:
        sent.append(scrub_event(event, hint))

    client = sentry_sdk.Client(
        dsn="https://key@sentry.example/1", before_send=capture, default_integrations=False
    )
    with sentry_sdk.new_scope() as scope:
        scope.set_client(client)
        scope.set_user({"email": SECRET})
        scope.set_extra("note", SECRET)
        scope.set_tag("who", SECRET)
        scope.add_breadcrumb(message=SECRET)
        try:
            local_variable = SECRET
            raise ValueError(local_variable)
        except ValueError as error:
            scope.capture_exception(error)
        scope.capture_message(SECRET)

    assert len(sent) == 2
    assert sent[0]["exception"]["values"][0]["type"] == "ValueError"
    assert sent[0]["exception"]["values"][0]["stacktrace"]["frames"]
    # Source lines of this test contain the name of the constant, never its value.
    assert SECRET not in json.dumps(sent, default=str)


def test_the_scrubber_keeps_only_what_is_listed() -> None:
    event = {
        "transaction": "/api/v1/plans/share/secret",
        "server_name": "host",
        "contexts": {"trace": {"op": "http", "data": SECRET}, "runtime": {"name": "CPython"}},
    }

    assert scrub_event(event, None) == {
        "transaction": "/api/v1/plans/share/-",
        "contexts": {"trace": {"op": "http"}, "runtime": {"name": "CPython"}},
    }
