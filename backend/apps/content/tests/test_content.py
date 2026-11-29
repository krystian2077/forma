import json
from pathlib import Path
from typing import Any

import pytest
from django.contrib.auth import get_user_model
from django.core.management import CommandError, call_command
from django.test import Client

from apps.content.schemas import ExercisesOut, ProgramsOut
from conftest import Api

pytestmark = pytest.mark.django_db


def exercise(key: str, **changes: Any) -> dict[str, Any]:
    return {
        "base_key": key,
        "name_pl": "Ściąganie drążka",
        "name_en": "Lat pulldown",
        "aliases": ["lat pulldown"],
        "equipment": "cable",
        "equipment_detail_pl": "wyciąg górny",
        "primary_muscles": ["lats"],
        "secondary_muscles": ["biceps"],
        "mechanic": "compound",
        "level": "beginner",
        "unilateral": False,
        "default_set_type": "weight_reps",
        "popularity": 95,
        "technique_pl": {"start": "Usiądź.", "steps": ["Ciągnij."], "mistakes": ["Bujanie"]},
        "substitutes": [],
        "source": "test",
        "license": "Unlicense",
        "reviewed_by": None,
        "version": 1,
    } | changes


def program(key: str, **changes: Any) -> dict[str, Any]:
    return {
        "key": key,
        "version": 1,
        "name_pl": "Góra / Dół",
        "subtitle_pl": "4× w tygodniu",
        "description_pl": "Opis",
        "why_pl": "Bo tak",
        "level": "intermediate",
        "goal": "physique",
        "days_per_week": 4,
        "length_weeks": 8,
        "equipment": ["cable"],
        "suggested_weekdays": [1, 2, 4, 5],
        "days": [
            {
                "key": "upper_a",
                "name_pl": "Góra A",
                "items": [{"exercise": "pulldown", "sets": 3, "reps": [8, 12], "rest_s": 150}],
            }
        ],
        "progression": {"type": "double", "rule": "all_sets_at_top", "increment": {"cable": 2.5}},
        "safety_pl": "Skonsultuj plan.",
        "tags": ["popular"],
    } | changes


@pytest.fixture
def folder(tmp_path: Path) -> Path:
    write(tmp_path, exercise("pulldown"), exercise("row", substitutes=["pulldown"]))
    return tmp_path


def write(folder: Path, *items: dict[str, Any]) -> None:
    for item in items:
        path = folder / f"{item.get('base_key') or item['key']}.json"
        path.write_text(json.dumps(item), encoding="utf-8")


def fetch(api: Api, kind: str = "exercises", since: int = 0) -> Any:
    return api.get(f"/content/{kind}?since_version={since}").json()


def keys(body: Any) -> list[str]:
    return [item["data"].get("base_key") or item["data"]["key"] for item in body["items"]]


def test_published_exercises(anna: Api, folder: Path) -> None:
    call_command("import_exercises", folder)

    body = fetch(anna)
    ExercisesOut.model_validate(body)
    assert (body["version"], keys(body)) == (1, ["pulldown", "row"])
    assert anna.get("/content/meta").json() == {"exercises": 1, "programs": 0}


def test_ids_never_change(anna: Api, folder: Path) -> None:
    call_command("import_exercises", folder)

    # Phones compute the same value, so it must not depend on this code.
    assert fetch(anna)["items"][0]["id"] == "f16359b5-d253-5264-a77c-9e39f4fc6ffc"


def test_importing_the_same_again_changes_nothing(anna: Api, folder: Path) -> None:
    call_command("import_exercises", folder)
    call_command("import_exercises", folder)

    assert fetch(anna)["version"] == 1


def test_only_changes_since_a_version(anna: Api, folder: Path) -> None:
    call_command("import_exercises", folder)
    write(folder, exercise("row", name_pl="Wiosłowanie"))
    call_command("import_exercises", folder)

    body = fetch(anna, since=1)
    assert (body["version"], keys(body)) == (2, ["row"])
    assert fetch(anna, since=2)["items"] == []


def test_a_removed_file_is_retired_and_can_come_back(anna: Api, folder: Path) -> None:
    call_command("import_exercises", folder)
    (folder / "row.json").unlink()
    call_command("import_exercises", folder)
    assert [item["is_retired"] for item in fetch(anna, since=1)["items"]] == [True]
    call_command("import_exercises", folder)
    assert fetch(anna)["version"] == 2

    write(folder, exercise("row"))
    call_command("import_exercises", folder)
    assert [item["is_retired"] for item in fetch(anna, since=2)["items"]] == [False]


def test_drafts_are_not_published(anna: Api, folder: Path) -> None:
    write(folder, exercise("draft", draft=True))
    call_command("import_exercises", folder)

    assert keys(fetch(anna)) == ["pulldown", "row"]


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"equipment": "rope"}, "equipment"),
        ({"surprise": 1}, "surprise"),
        ({"primary_muscles": []}, "primary_muscles"),
        ({"substitutes": ["nothing"]}, "unknown substitutes"),
    ],
)
def test_a_bad_file_stops_everything(
    anna: Api, folder: Path, change: dict[str, Any], message: str
) -> None:
    write(folder, exercise("row", **change))

    with pytest.raises(CommandError, match=message):
        call_command("import_exercises", folder)
    assert fetch(anna)["items"] == []


def test_a_key_different_from_the_file_name(folder: Path) -> None:
    (folder / "other.json").write_text(json.dumps(exercise("pulldown")), encoding="utf-8")

    with pytest.raises(CommandError, match="the key inside"):
        call_command("import_exercises", folder)


def test_broken_json(folder: Path) -> None:
    (folder / "broken.json").write_text("{", encoding="utf-8")

    with pytest.raises(CommandError, match=r"broken\.json"):
        call_command("import_exercises", folder)


def test_a_wrong_path_does_not_withdraw_everything(tmp_path: Path, folder: Path) -> None:
    call_command("import_exercises", folder)

    with pytest.raises(CommandError, match="No files"):
        call_command("import_exercises", tmp_path / "nothing")


class TestPrograms:
    @pytest.fixture(autouse=True)
    def programs(self, folder: Path) -> Path:
        call_command("import_exercises", folder)
        path = folder / "programs"
        path.mkdir()
        write(path, program("upper_lower_4"))
        return path

    def test_published(self, anna: Api, programs: Path) -> None:
        call_command("load_programs", programs)

        body = fetch(anna, "programs")
        ProgramsOut.model_validate(body)
        assert keys(body) == ["upper_lower_4"]

    def test_unknown_exercise(self, folder: Path, programs: Path) -> None:
        (folder / "pulldown.json").unlink()
        write(folder, exercise("row"))
        call_command("import_exercises", folder)

        with pytest.raises(CommandError, match="unknown exercises"):
            call_command("load_programs", programs)

    def test_reps_the_wrong_way_round(self, programs: Path) -> None:
        broken = program("upper_lower_4")
        broken["days"][0]["items"][0]["reps"] = [12, 8]
        write(programs, broken)

        with pytest.raises(CommandError, match="reps"):
            call_command("load_programs", programs)


def test_the_admin_shows_content_but_cannot_change_it(folder: Path) -> None:
    call_command("import_exercises", folder)
    get_user_model().objects.create_superuser("admin", "a-long-enough-password")
    client = Client()
    assert client.login(username="admin", password="a-long-enough-password")

    listing = client.get("/admin/content/exercise/?q=pulldown")

    assert "Ściąganie drążka" in listing.content.decode()
    assert client.get("/admin/content/exercise/add/").status_code == 403
