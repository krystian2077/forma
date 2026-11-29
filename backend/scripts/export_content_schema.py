"""Writes the JSON Schema of `content/`, which editors and reviewers use. Run after a change."""

import json
import os
import sys
from pathlib import Path

BACKEND = Path(__file__).parents[1]
sys.path.insert(0, str(BACKEND))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.dev")

import django

django.setup()

from apps.content.files import ExerciseFile, ProgramFile

FOLDER = BACKEND.parent / "content/schema"

for name, schema in (("exercise", ExerciseFile), ("program", ProgramFile)):
    text = json.dumps(schema.model_json_schema(), ensure_ascii=False, indent=2) + "\n"
    (FOLDER / f"{name}.schema.json").write_text(text, encoding="utf-8", newline="\n")
