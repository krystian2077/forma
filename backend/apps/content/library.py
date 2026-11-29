"""Reads and checks the folder `content/` without touching the database."""

import json
from pathlib import Path

from pydantic import ValidationError

from apps.content.files import ExerciseFile, ProgramFile
from apps.content.program_rules import violations


class ContentError(Exception):
    pass


def read_exercises(folder: Path) -> list[ExerciseFile]:
    files = _read(folder, ExerciseFile)
    keys = {file.key for file in files if not file.draft}
    # Drafts wait for a review and never reach the app.
    published = [file for file in files if not file.draft]
    for file in published:
        if missing := set(file.substitutes) - keys:
            raise ContentError(f"{file.key}: unknown substitutes {sorted(missing)}")
    return published


def read_programs(folder: Path) -> list[ProgramFile]:
    return _read(folder, ProgramFile)


def check_programs(programs: list[ProgramFile], exercises: list[ExerciseFile]) -> None:
    known = {file.key: file for file in exercises}
    for program in programs:
        if found := violations(program, known):
            raise ContentError(f"{program.key}: {', '.join(found)}")


def _read[T: (ExerciseFile, ProgramFile)](folder: Path, schema: type[T]) -> list[T]:
    paths = sorted(folder.glob("*.json"))
    if not paths:
        # A wrong path would otherwise withdraw everything.
        raise ContentError(f"No files in {folder}")
    return [_read_one(path, schema) for path in paths]


def _read_one[T: (ExerciseFile, ProgramFile)](path: Path, schema: type[T]) -> T:
    try:
        file = schema.model_validate(json.loads(path.read_text(encoding="utf-8")))
    except (ValidationError, json.JSONDecodeError) as error:
        raise ContentError(f"{path.name}: {error}") from error
    if file.key != path.stem:
        raise ContentError(f"{path.name}: the key inside is {file.key}")
    return file
