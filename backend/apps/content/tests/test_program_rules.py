import json
from pathlib import Path
from typing import Any

import pytest
from pydantic import BaseModel

from apps.common import choices as c
from apps.content.program_rules import violations

CASES = json.loads(
    (Path(__file__).parents[4] / "content/rules_cases.json").read_text(encoding="utf-8")
)


class Exercise(BaseModel):
    equipment: c.Equipment
    primary_muscles: list[c.Muscle]
    secondary_muscles: list[c.Muscle]


class Item(BaseModel):
    exercise: str
    sets: int
    reps: list[int] | None


class Day(BaseModel):
    key: str
    items: list[Item]


class Program(BaseModel):
    goal: c.Goal
    days_per_week: int
    equipment: list[c.Equipment]
    days: list[Day]


EXERCISES = {key: Exercise(**data) for key, data in CASES["exercises"].items()}


@pytest.mark.parametrize("case", CASES["cases"], ids=lambda case: case["name"])
def test_the_shared_cases(case: dict[str, Any]) -> None:
    assert violations(Program(**case["program"]), EXERCISES) == case["expected"]
