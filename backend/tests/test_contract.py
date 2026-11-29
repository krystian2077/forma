"""Schemathesis generates requests from the OpenAPI schema and checks the answers against it."""

from collections.abc import Iterator
from typing import Any

import pytest
import schemathesis
from django.core.signals import request_finished, request_started
from django.db import close_old_connections
from hypothesis import HealthCheck, settings
from schemathesis import checks

from apps.common import throttling
from config.wsgi import application
from conftest import Api

schema = schemathesis.openapi.from_wsgi("/api/v1/openapi.json", application)

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def one_connection(anna: Api) -> Iterator[None]:
    """A WSGI request closes the connection, and with it the transaction of the test.

    Comes after signing in, because the Django test client connects the signals again.
    """
    signals = (request_started, request_finished)
    for signal in signals:
        signal.disconnect(close_old_connections)
    yield
    for signal in signals:
        signal.connect(close_old_connections)


@pytest.fixture
def unlimited(monkeypatch: pytest.MonkeyPatch) -> None:
    for throttle in (throttling.AuthThrottle, throttling.PublicThrottle, throttling.UserThrottle):
        monkeypatch.setattr(throttle, "allow_request", lambda *_: True)


# Signing out and deleting the account would end the session the other requests use.
@schema.exclude(operation_id=["signOut", "deleteAccount"]).parametrize()
@settings(
    max_examples=25,
    deadline=None,
    suppress_health_check=[HealthCheck.function_scoped_fixture, HealthCheck.too_slow],
)
def test_the_api_keeps_its_contract(case: Any, unlimited: None, anna: Api) -> None:
    # Some valid requests are refused on purpose (an expired cursor, a forged Apple token), and
    # unknown query parameters are ignored, so both acceptance checks are left out.
    case.call_and_validate(
        headers={"Authorization": f"Bearer {anna.access}"},
        excluded_checks=[checks.positive_data_acceptance, checks.negative_data_rejection],
    )
