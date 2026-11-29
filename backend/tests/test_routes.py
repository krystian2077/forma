"""Rules that hold for every route, including the ones added later."""

import json
import re
from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest
from conftest import Api
from django.core.management import call_command

from apps.sharing.models import SharedPlan
from config.api import api as ninja_api
from tests.samples import payload

SCHEMA: dict[str, Any] = ninja_api.get_openapi_schema()
ROUTES = [
    (method.upper(), path.removeprefix("/api/v1"), operation)
    for path, methods in SCHEMA["paths"].items()
    for method, operation in methods.items()
]
PUBLIC = {"health", "signInWithApple", "refreshTokens", "getSharedPlan"}
PLAN = "01930000-0000-7000-8000-000000000001"
SNAPSHOT = {"name": "Secret plan", "days": [{"name": "A", "weekdays": [], "items": []}]}

pytestmark = pytest.mark.django_db


def change(op: str = "upsert") -> dict[str, Any]:
    content = payload("plans", name="Secret plan") if op == "upsert" else None
    return {"table": "plans", "id": PLAN, "op": op, "updated_at": 1, "payload": content}


def names(api: Api) -> list[str]:
    changes = api.get("/sync/pull").json()["changes"]
    return [item["payload"]["name"] for item in changes if item["payload"]]


def pull(anna: Api, bob: Api) -> None:
    anna.post("/sync/push", {"changes": [change()]})
    own = change() | {"payload": payload("plans", name="Bob's plan")}
    bob.post("/sync/push", {"changes": [own]})
    assert names(bob) == ["Bob's plan"]


def push(anna: Api, bob: Api) -> None:
    anna.post("/sync/push", {"changes": [change()]})
    bob.post("/sync/push", {"changes": [change("delete")]})
    assert names(anna) == ["Secret plan"]


def me(anna: Api, bob: Api) -> None:
    assert bob.get("/me").json()["id"] == bob.user_id != anna.user_id


def sign_out(anna: Api, bob: Api) -> None:
    bob.post("/auth/logout")
    assert anna.get("/me").status_code == 200


def delete_account(anna: Api, bob: Api) -> None:
    anna.post("/sync/push", {"changes": [change()]})
    bob.delete("/account")
    assert names(anna) == ["Secret plan"]


def share(anna: Api, bob: Api) -> None:
    anna.post("/plans/share", {"plan_snapshot": SNAPSHOT})
    bob.post("/plans/share", {"plan_snapshot": SNAPSHOT})
    owners = [str(plan.created_by_id) for plan in SharedPlan.objects.all()]
    assert sorted(owners) == sorted([anna.user_id, bob.user_id])


def revoke(anna: Api, bob: Api) -> None:
    token = anna.post("/plans/share", {"plan_snapshot": SNAPSHOT}).json()["token"]
    assert bob.delete(f"/plans/share/{token}").status_code == 404
    assert bob.get(f"/plans/share/{token}").status_code == 200


def content(path: str) -> Callable[[Api, Api], None]:
    def check(anna: Api, bob: Api) -> None:
        anna.post("/sync/push", {"changes": [change()]})
        assert anna.get(path).content == bob.get(path).content
        assert b"Secret plan" not in bob.get(path).content

    return check


ISOLATION: dict[str, Callable[[Api, Api], None]] = {
    "pullChanges": pull,
    "pushChanges": push,
    "getMe": me,
    "signOut": sign_out,
    "deleteAccount": delete_account,
    "sharePlan": share,
    "revokeSharedPlan": revoke,
    "getContentMeta": content("/content/meta"),
    "getExercises": content("/content/exercises"),
    "getPrograms": content("/content/programs"),
}


def test_every_private_route_has_an_isolation_test() -> None:
    operations = {operation["operationId"] for _, _, operation in ROUTES}

    assert operations - PUBLIC == set(ISOLATION)
    assert operations >= PUBLIC


@pytest.mark.parametrize("name", ISOLATION)
def test_isolation(name: str, anna: Api, bob: Api) -> None:
    ISOLATION[name](anna, bob)


@pytest.mark.parametrize(
    ("method", "path", "operation"), ROUTES, ids=[op["operationId"] for _, _, op in ROUTES]
)
def test_private_routes_reject_strangers(
    method: str, path: str, operation: dict[str, Any], anonymous: Api
) -> None:
    response = anonymous.call(method, re.sub(r"\{\w+\}", "x" * 22, path))

    is_private = operation["operationId"] not in PUBLIC
    assert (response.status_code == 401) is is_private
    assert bool(operation.get("security")) is is_private


@pytest.mark.parametrize(
    "operation",
    [op for _, _, op in ROUTES if op["operationId"] != "health"],
    ids=lambda op: op["operationId"],
)
def test_every_route_is_throttled(operation: dict[str, Any]) -> None:
    assert "429" in operation["responses"] or 429 in operation["responses"]
    for _, router in ninja_api._routers:
        for view in router.path_operations.values():
            for item in view.operations:
                if item.operation_id == operation["operationId"]:
                    assert item.throttle_objects


def test_the_committed_schema_is_current() -> None:
    committed = Path(__file__).parents[2] / "packages/api/openapi.json"

    assert json.loads(committed.read_text(encoding="utf-8")) == json.loads(
        json.dumps(SCHEMA, default=str)
    ), "run: pnpm api:generate"


def test_every_migration_is_present() -> None:
    call_command("makemigrations", check=True, dry_run=True, verbosity=0)
