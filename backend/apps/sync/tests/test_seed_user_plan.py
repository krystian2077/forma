import json
import uuid
from pathlib import Path
from typing import Any
from unittest.mock import patch

import pytest
from django.core.management import CommandError, call_command

from apps.accounts.models import User
from apps.sync.management.commands.seed_user_plan import Seed, changes
from conftest import Api

pytestmark = pytest.mark.django_db
CONTENT = Path(__file__).parents[4] / "content"
FILE = CONTENT / "seed/example_5day_plan.json"


@pytest.fixture
def exercises() -> None:
    call_command("import_exercises", CONTENT / "exercises")


def pulled(api: Api, table: str) -> list[dict[str, Any]]:
    changes = api.get("/sync/pull").json()["changes"]
    return [change for change in changes if change["table"] == table]


@pytest.mark.usefixtures("exercises")
def test_the_plan_arrives_on_the_phone(anna: Api, bob: Api) -> None:
    call_command("seed_user_plan", "--user-id", anna.user_id, "--file", FILE)

    assert [plan["payload"]["name"] for plan in pulled(anna, "plans")] == [
        "Przykładowy plan 5-dniowy"
    ]
    days = [day["payload"] for day in pulled(anna, "plan_days")]
    assert sorted(weekday for day in days for weekday in day["weekdays"]) == [1, 2, 3, 4, 5]
    items = [item["payload"] for item in pulled(anna, "plan_items")]
    assert len(items) == 20
    shapes = {(i["sets"], i["reps_min"], i["reps_max"], i["rest_s"]) for i in items}
    assert shapes == {(3, 8, 12, 360)}
    # The Bulgarian split squat and the kickback are done one side at a time.
    assert sum(item["unilateral"] for item in items) == 2
    assert pulled(bob, "plans") == []


@pytest.mark.usefixtures("exercises")
def test_a_second_run_changes_nothing(anna: Api) -> None:
    for _ in range(2):
        call_command("seed_user_plan", "--user-id", anna.user_id, "--file", FILE)
    assert len(pulled(anna, "plans")) == 1
    assert all(item["version"] == 1 for item in pulled(anna, "plan_items"))


@pytest.mark.usefixtures("exercises")
def test_by_email(anna: Api) -> None:
    User.objects.filter(pk=anna.user_id).update(email_relay="relay@example.com")
    call_command("seed_user_plan", "--email", "relay@example.com", "--file", FILE)
    assert len(pulled(anna, "plans")) == 1


@pytest.mark.usefixtures("exercises")
def test_an_email_of_two_people_is_refused(anna: Api, bob: Api) -> None:
    User.objects.update(email_relay="relay@example.com")
    with pytest.raises(CommandError, match="2 people"):
        call_command("seed_user_plan", "--email", "relay@example.com", "--file", FILE)
    assert pulled(anna, "plans") == pulled(bob, "plans") == []


@pytest.mark.usefixtures("exercises")
def test_a_plan_with_a_rejected_part_is_not_left_behind(anna: Api) -> None:
    seed = json.loads(FILE.read_text(encoding="utf-8"))
    broken = [*changes(Seed.model_validate(seed), uuid.uuid4())]
    broken[-1].payload["set_type"] = "magic"  # type: ignore[index]
    with (
        patch("apps.sync.management.commands.seed_user_plan.changes", return_value=broken),
        pytest.raises(CommandError, match="rejected"),
    ):
        call_command("seed_user_plan", "--user-id", anna.user_id, "--file", FILE)
    assert pulled(anna, "plans") == []


def test_nobody(anna: Api) -> None:
    with pytest.raises(CommandError, match="0 people"):
        call_command("seed_user_plan", "--email", "x@example.com", "--file", FILE)


def test_exercises_come_first(anna: Api) -> None:
    with pytest.raises(CommandError, match="import exercises first"):
        call_command("seed_user_plan", "--user-id", anna.user_id, "--file", FILE)


@pytest.mark.parametrize("text", ["{", "{}", '{"key": "a", "name": "A", "days": []}'])
def test_a_bad_file(anna: Api, tmp_path: Path, text: str) -> None:
    path = tmp_path / "seed.json"
    path.write_text(text, encoding="utf-8")
    with pytest.raises(CommandError, match=r"seed\.json"):
        call_command("seed_user_plan", "--user-id", anna.user_id, "--file", path)
