"""Closed lists from docs/07. The same values feed the schemas and the database constraints."""

from typing import Literal

SetType = Literal["weight_reps", "reps_only", "bodyweight", "time", "cardio"]
Equipment = Literal[
    "barbell",
    "dumbbell",
    "machine",
    "cable",
    "smith",
    "ez_bar",
    "bodyweight",
    "band",
    "kettlebell",
    "cardio_machine",
    "other",
]
Muscle = Literal[
    "chest",
    "shoulders_front",
    "shoulders_side",
    "shoulders_rear",
    "biceps",
    "triceps",
    "forearms",
    "abs",
    "obliques",
    "lats",
    "traps",
    "upper_back",
    "lower_back",
    "glutes",
    "quads",
    "hamstrings",
    "adductors",
    "abductors",
    "calves",
]
Mechanic = Literal["compound", "isolation"]
Level = Literal["beginner", "intermediate", "advanced"]
Goal = Literal["strength", "physique", "fitness"]
WeightUnit = Literal["kg", "lb"]
DistanceUnit = Literal["km", "mi"]
AppLocale = Literal["pl", "en", "system"]
ScreenName = Literal["home", "history", "plan"]
PlanSource = Literal["own", "program", "generated", "shared"]
PlanStatus = Literal["active", "archived"]
ProposalKind = Literal["progression", "plateau", "deload", "review", "missed_day", "swap"]
ProposalStatus = Literal["open", "accepted", "dismissed", "snoozed"]
SessionStatus = Literal["active", "finished", "discarded"]
SessionSource = Literal["phone", "watch", "web_edit"]
Side = Literal["both", "left", "right"]
RecordKind = Literal["max_weight", "max_reps_at_weight", "est_1rm", "max_volume_session"]
DoseUnit = Literal["g", "mg", "IU", "caps"]
SupplementTime = Literal["morning", "lunch", "evening", "pre", "post", "custom"]
SupplementDays = Literal["daily", "training", "weekdays"]
ReminderKind = Literal["custom", "supplement"]
# Measurements read from Apple Health stay on the phone, so there is no value for them.
MeasurementSource = Literal["manual"]
