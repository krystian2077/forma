"""The real files of `content/`, and the tools around them."""

import importlib.util
import json
import re
import shutil
from pathlib import Path
from types import ModuleType
from typing import Any

import pytest
from django.core.management import CommandError, call_command

from apps.content import library
from apps.content.files import ExerciseFile, ProgramFile

ROOT = Path(__file__).parents[4]
CONTENT = ROOT / "content"


@pytest.fixture(scope="module")
def exercises() -> dict[str, ExerciseFile]:
    return {file.key: file for file in library.read_exercises(CONTENT / "exercises")}


def test_everything_in_the_folder_is_good() -> None:
    call_command("check_content", CONTENT)


def test_there_is_enough_to_begin_with(exercises: dict[str, ExerciseFile]) -> None:
    assert len(exercises) >= 160
    assert len(list((CONTENT / "programs").glob("*.json"))) == 10


def test_descriptions_wait_for_a_review_and_are_complete(
    exercises: dict[str, ExerciseFile],
) -> None:
    for file in exercises.values():
        technique = file.technique_pl
        assert technique.start
        assert 3 <= len(technique.steps) <= 5, file.key
        assert technique.mistakes, file.key
        assert file.source, file.key
        texts = [technique.start, *technique.steps]
        assert all(text.endswith(".") for text in texts), file.key


def test_names_are_unique(exercises: dict[str, ExerciseFile]) -> None:
    for names in ([f.name_pl for f in exercises.values()], [f.name_en for f in exercises.values()]):
        assert len(set(names)) == len(names)


def test_the_example_plan_has_short_names_and_no_two_are_the_same(
    exercises: dict[str, ExerciseFile],
) -> None:
    seed = json.loads((CONTENT / "seed/example_5day_plan.json").read_text(encoding="utf-8"))
    used = {item["exercise"] for day in seed["days"] for item in day["items"]}
    assert all(exercises[key].short_pl for key in used)
    shown = [file.short_pl or file.name_pl for file in exercises.values()]
    assert len(set(shown)) == len(shown)


def test_no_alias_is_shared(exercises: dict[str, ExerciseFile]) -> None:
    # A shared alias would make the search answer with whichever file came first.
    owner: dict[str, str] = {}
    for file in exercises.values():
        for alias in file.aliases:
            assert owner.setdefault(alias.lower(), file.key) == file.key, alias


def test_every_muscle_can_be_trained(exercises: dict[str, ExerciseFile]) -> None:
    trained = {muscle for file in exercises.values() for muscle in file.primary_muscles}
    assert len(trained) == 19


def test_substitutes_train_the_same_part(exercises: dict[str, ExerciseFile]) -> None:
    for file in exercises.values():
        assert file.key not in file.substitutes
        for key in file.substitutes:
            other = exercises[key]
            mine = {*file.primary_muscles, *file.secondary_muscles}
            assert mine & {*other.primary_muscles, *other.secondary_muscles}, (file.key, key)


@pytest.fixture
def copy(tmp_path: Path) -> Path:
    shutil.copytree(CONTENT, tmp_path / "content")
    return tmp_path / "content"


def test_a_program_that_breaks_a_rule_stops_the_check(copy: Path) -> None:
    path = copy / "programs/upper_lower_4.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    data["days"][0]["items"].pop()
    data["days"][0]["items"].pop()
    data["days"][0]["items"].pop(0)
    path.write_text(json.dumps(data), encoding="utf-8")

    with pytest.raises(CommandError, match=r"upper_lower_4: .*volume:chest"):
        call_command("check_content", copy)


def test_a_substitute_that_is_only_a_draft_stops_the_check(copy: Path) -> None:
    path = copy / "exercises/hack_squat.json"
    path.write_text(json.dumps(json.loads(path.read_text("utf-8")) | {"draft": True}), "utf-8")

    # Several exercises name it; whichever comes first stops the check.
    with pytest.raises(CommandError, match=r"unknown substitutes \['hack_squat'\]"):
        call_command("check_content", copy)


@pytest.mark.parametrize(("name", "schema"), [("exercise", ExerciseFile), ("program", ProgramFile)])
def test_the_json_schema_is_up_to_date(name: str, schema: Any) -> None:
    stored = json.loads((CONTENT / f"schema/{name}.schema.json").read_text(encoding="utf-8"))
    assert stored == schema.model_json_schema(), "run scripts/export_content_schema.py"


def test_the_seed_names_nobody_and_uses_known_exercises(
    exercises: dict[str, ExerciseFile],
) -> None:
    seed = json.loads((CONTENT / "seed/example_5day_plan.json").read_text(encoding="utf-8"))
    used = {item["exercise"] for day in seed["days"] for item in day["items"]}
    assert len(used) == 15
    assert used <= set(exercises)
    assert not re.search(r"@", json.dumps(seed))


class TestImport:
    @pytest.fixture
    def importer(self) -> ModuleType:
        path = CONTENT / "scripts/import_free_exercise_db.py"
        spec = importlib.util.spec_from_file_location("importer", path)
        assert spec
        assert spec.loader
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module

    @staticmethod
    def source(**changes: Any) -> dict[str, Any]:
        return {
            "name": "Barbell Curl - Wide Grip",
            "level": "expert",
            "mechanic": "isolation",
            "equipment": "barbell",
            "primaryMuscles": ["biceps"],
            "secondaryMuscles": ["forearms", "neck"],
            "category": "strength",
        } | changes

    def test_a_draft_fits_the_schema(self, importer: ModuleType) -> None:
        draft = ExerciseFile.model_validate(importer.to_draft(self.source()))
        assert draft.draft
        assert (draft.key, draft.level) == ("barbell_curl_wide_grip", "advanced")
        assert draft.secondary_muscles == ["forearms", "traps"]
        # Their sentences are not copied: descriptions are written by us.
        assert draft.technique_pl.steps == []

    @pytest.mark.parametrize(
        "changes", [{"category": "stretching"}, {"primaryMuscles": []}, {"equipment": "foam roll"}]
    )
    def test_what_does_not_belong_is_skipped(
        self, importer: ModuleType, changes: dict[str, Any]
    ) -> None:
        assert importer.to_draft(self.source(**changes)) is None

    @pytest.mark.parametrize(
        ("changes", "expected"),
        [
            ({"equipment": None}, ("other", "weight_reps")),
            ({"equipment": "body only"}, ("bodyweight", "reps_only")),
            ({"equipment": "machine", "category": "cardio"}, ("cardio_machine", "cardio")),
            ({"equipment": "e-z curl bar"}, ("ez_bar", "weight_reps")),
        ],
    )
    def test_equipment(
        self, importer: ModuleType, changes: dict[str, Any], expected: tuple[str, str]
    ) -> None:
        draft = importer.to_draft(self.source(**changes))
        assert (draft["equipment"], draft["default_set_type"]) == expected

    def test_writing_twice_changes_nothing_and_never_touches_our_files(
        self, importer: ModuleType, tmp_path: Path
    ) -> None:
        sources = [self.source(), self.source(name="Barbell Curl")]
        assert importer.write(sources, tmp_path, known={"barbell_curl"}) == 1
        before = {path.name: path.read_bytes() for path in tmp_path.iterdir()}
        importer.write(sources, tmp_path, known={"barbell_curl"})
        assert {path.name: path.read_bytes() for path in tmp_path.iterdir()} == before
        assert list(before) == ["barbell_curl_wide_grip.json"]
