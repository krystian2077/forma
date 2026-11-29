"""The quality rules of programs (docs/11 §2). The phone has the same ones in `planRules.ts`.

`content/rules_cases.json` keeps both implementations together. Volumes are counted in quarters of
a set, so nothing is ever rounded on the way.
"""

from collections.abc import Iterable, Mapping, Sequence
from typing import Protocol

from apps.common.choices import Equipment, Goal, Muscle

QUARTERS = 4
MIN_WEEKLY_SETS = 10
MIN_DAYS_PER_PART = 2
MIN_ITEMS, MAX_ITEMS = 3, 6
# 0.8 and 1.25 as fractions: 4/5 and 5/4.
PUSH_PULL_LOW, PUSH_PULL_HIGH = (4, 5), (5, 4)

PARTS: Mapping[str, tuple[Muscle, ...]] = {
    "chest": ("chest",),
    "back": ("lats", "upper_back", "traps", "lower_back"),
    "shoulders": ("shoulders_front", "shoulders_side", "shoulders_rear"),
    "legs": ("quads", "hamstrings", "adductors", "calves"),
    "glutes": ("glutes", "abductors"),
}
# The lower back supports almost everything, so it counts for half (docs/09 §7).
HALF_MUSCLES = frozenset({"lower_back"})
PUSH = frozenset({"chest", "shoulders_front", "shoulders_side", "triceps"})
PULL = frozenset({"lats", "upper_back", "traps", "shoulders_rear", "biceps"})


class ExerciseInfo(Protocol):
    @property
    def equipment(self) -> Equipment: ...
    @property
    def primary_muscles(self) -> Sequence[Muscle]: ...
    @property
    def secondary_muscles(self) -> Sequence[Muscle]: ...


class Item(Protocol):
    @property
    def exercise(self) -> str: ...
    @property
    def sets(self) -> int: ...
    @property
    def reps(self) -> Sequence[int] | None: ...


class Day(Protocol):
    @property
    def key(self) -> str: ...
    @property
    def items(self) -> Sequence[Item]: ...


class Program(Protocol):
    @property
    def goal(self) -> Goal: ...
    @property
    def days_per_week(self) -> int: ...
    @property
    def equipment(self) -> Sequence[Equipment]: ...
    @property
    def days(self) -> Sequence[Day]: ...


Exercises = Mapping[str, ExerciseInfo]


def violations(program: Program, exercises: Exercises) -> list[str]:
    """Codes such as `volume:chest`, sorted; an empty list means a good program."""
    if unknown := _unknown(program, exercises):
        return unknown
    found = [*_shape(program), *_equipment(program, exercises), *_balance(program, exercises)]
    if program.goal == "physique":
        found += _frequency(program, exercises) + _volume(program, exercises)
    return sorted(set(found))


def _week(program: Program) -> list[Day]:
    # A program with fewer days than trainings repeats them: A, B, A.
    return [program.days[i % len(program.days)] for i in range(program.days_per_week)]


def _items(days: Iterable[Day]) -> list[Item]:
    return [item for day in days for item in day.items]


def _unknown(program: Program, exercises: Exercises) -> list[str]:
    keys = {item.exercise for item in _items(program.days)} - set(exercises)
    return sorted(f"unknown_exercise:{key}" for key in keys)


def _shape(program: Program) -> list[str]:
    days = [
        f"day_size:{day.key}"
        for day in program.days
        if not MIN_ITEMS <= len(day.items) <= MAX_ITEMS
    ]
    reps = [
        f"reps:{item.exercise}"
        for item in _items(program.days)
        if item.reps is not None and item.reps[0] >= item.reps[1]
    ]
    return days + reps


def _equipment(program: Program, exercises: Exercises) -> list[str]:
    used = {exercises[item.exercise].equipment for item in _items(program.days)}
    return [f"equipment:{name}" for name in used - set(program.equipment)]


def _balance(program: Program, exercises: Exercises) -> list[str]:
    def sets_of(group: frozenset[str]) -> int:
        items = _items(_week(program))
        return sum(i.sets for i in items if exercises[i.exercise].primary_muscles[0] in group)

    push, pull = sets_of(PUSH), sets_of(PULL)
    low = push * PUSH_PULL_LOW[1] >= pull * PUSH_PULL_LOW[0]
    high = push * PUSH_PULL_HIGH[1] <= pull * PUSH_PULL_HIGH[0]
    return [] if low and high else ["push_pull"]


def _frequency(program: Program, exercises: Exercises) -> list[str]:
    def days_with(part: str) -> int:
        muscles = set(PARTS[part])
        return sum(
            any(muscles & set(exercises[i.exercise].primary_muscles) for i in day.items)
            for day in _week(program)
        )

    return [f"frequency:{part}" for part in PARTS if days_with(part) < MIN_DAYS_PER_PART]


def _volume(program: Program, exercises: Exercises) -> list[str]:
    def rounded(part: str) -> int:
        items = _items(_week(program))
        quarters = sum(i.sets * _weight(exercises[i.exercise], part) for i in items)
        return (quarters + QUARTERS // 2) // QUARTERS

    return [f"volume:{part}" for part in PARTS if rounded(part) < MIN_WEEKLY_SETS]


def _weight(exercise: ExerciseInfo, part: str) -> int:
    """One set counts once per part, through its most involved muscle."""

    def of(muscles: Sequence[Muscle], full: int) -> list[int]:
        return [full // 2 if m in HALF_MUSCLES else full for m in muscles if m in PARTS[part]]

    main = of(exercise.primary_muscles, QUARTERS)
    helping = of(exercise.secondary_muscles, QUARTERS // 2)
    return max([0, *main, *helping])
