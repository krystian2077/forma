"""What a device may send for each table. Unknown fields are rejected, not ignored."""

from datetime import date as Date  # noqa: N812
from typing import Annotated

from pydantic import Field

from apps.common import choices as c
from apps.common import fields as f
from apps.common.schemas import StrictSchema

Muscles = Annotated[list[c.Muscle], Field(max_length=19)]


class Payload(StrictSchema):
    created_at: f.Millis


class ProfilePayload(Payload):
    display_name: f.ShortText
    height_mm: f.Positive | None = None
    birth_year: Annotated[int, Field(ge=1900, le=2100)] | None = None
    goal: c.Goal | None = None
    weight_unit: c.WeightUnit
    distance_unit: c.DistanceUnit
    locale: c.AppLocale
    onboarding_step: f.ShortText


class SettingPayload(Payload):
    key: f.Key
    value: f.Json


class LayoutCard(StrictSchema):
    type: f.Key
    size: Annotated[str, Field(pattern=r"^(small|large)$")]
    config: f.JsonObject


class ScreenLayoutPayload(Payload):
    screen: c.ScreenName
    cards: Annotated[list[LayoutCard], Field(max_length=20)]


class UserExercisePayload(Payload):
    name: f.ShortText
    equipment: c.Equipment
    primary_muscles: Muscles
    secondary_muscles: Muscles
    unilateral: f.Flag
    default_set_type: c.SetType
    note: f.LongText | None = None


class UserExercisePrefPayload(Payload):
    exercise_id: f.Uuid
    machine_note: f.LongText | None = None
    pinned: f.Flag
    preferred_substitute_id: f.Uuid | None = None


class PlanPayload(Payload):
    name: f.ShortText
    source: c.PlanSource
    program_id: f.Uuid | None = None
    program_version: f.Positive | None = None
    length_weeks: f.Positive | None = None
    start_date: Date | None = None
    status: c.PlanStatus
    archived_at: f.Millis | None = None


class PlanDayPayload(Payload):
    plan_id: f.Uuid
    name: f.ShortText
    weekdays: f.Weekdays
    position: f.Count
    estimated_minutes: f.Count | None = None
    rest_default_s: f.Count | None = None


class PlanItemPayload(Payload):
    plan_day_id: f.Uuid
    exercise_id: f.Uuid
    position: f.Count
    set_type: c.SetType
    sets: f.Count
    reps_min: f.Count | None = None
    reps_max: f.Count | None = None
    duration_s: f.Count | None = None
    distance_m: f.Count | None = None
    rest_s: f.Count | None = None
    unilateral: f.Flag | None = None
    superset_group: Annotated[f.Text, Field(max_length=20)] | None = None
    warmup_sets: f.Count
    note: f.LongText | None = None


class ProposalPayload(Payload):
    kind: c.ProposalKind
    payload: f.JsonObject
    status: c.ProposalStatus
    resolved_at: f.Millis | None = None
    undo_payload: f.JsonObject | None = None


class SessionPayload(Payload):
    plan_day_id: f.Uuid | None = None
    name_snapshot: f.ShortText
    local_date: Date
    started_at: f.Millis
    ended_at: f.Millis | None = None
    status: c.SessionStatus
    duration_s: f.Count
    total_volume_g: f.Total
    total_sets: f.Count
    note: f.LongText | None = None
    source: c.SessionSource
    recovery_adjustment: f.Count | None = None


class SessionExercisePayload(Payload):
    session_id: f.Uuid
    exercise_id: f.Uuid
    position: f.Count
    plan_item_id: f.Uuid | None = None
    skipped: f.Flag
    swapped_from_id: f.Uuid | None = None
    superset_group: Annotated[f.Text, Field(max_length=20)] | None = None
    set_type: c.SetType


class SetPayload(Payload):
    session_exercise_id: f.Uuid
    position: f.Count
    side: c.Side
    is_warmup: f.Flag
    weight_g: f.Count | None = None
    added_weight_g: f.Count | None = None
    assist_g: f.Count | None = None
    reps: f.Count | None = None
    duration_s: f.Count | None = None
    distance_m: f.Count | None = None
    incline: f.Count | None = None
    level: f.Count | None = None
    completed_at: f.Millis
    rpe: f.Count | None = None


class RecordPayload(Payload):
    exercise_id: f.Uuid
    kind: c.RecordKind
    value: f.Total
    reps: f.Count | None = None
    weight_g: f.Count | None = None
    set_id: f.Uuid | None = None
    achieved_at: f.Millis


class BadgePayload(Payload):
    kind: f.Key
    level: f.Count | None = None
    achieved_at: f.Millis
    session_id: f.Uuid | None = None


class BodyMeasurementPayload(Payload):
    date: Date
    weight_g: f.Positive | None = None
    waist_mm: f.Positive | None = None
    chest_mm: f.Positive | None = None
    belly_mm: f.Positive | None = None
    hips_mm: f.Positive | None = None
    arm_mm: f.Positive | None = None
    thigh_mm: f.Positive | None = None
    calf_mm: f.Positive | None = None
    source: c.MeasurementSource


class SupplementPayload(Payload):
    name: f.ShortText
    abbr: Annotated[f.Text, Field(max_length=10)]
    color: Annotated[f.Text, Field(max_length=30)]
    dose_value: f.Count
    dose_unit: c.DoseUnit
    time_of_day: c.SupplementTime
    time: f.TimeOfDay | None = None
    days: c.SupplementDays
    weekdays: f.Weekdays
    reminder: f.Flag
    servings_per_pack: f.Count | None = None
    servings_left: f.Count | None = None
    note: f.LongText | None = None
    position: f.Count
    archived: f.Flag


class SupplementLogPayload(Payload):
    supplement_id: f.Uuid
    date: Date
    taken_at: f.Millis
    skipped: f.Flag


class Ingredient(StrictSchema):
    name: f.ShortText
    # Thousandths of the unit.
    qty: f.Count
    unit: Annotated[f.Text, Field(max_length=20)]


class RecipeStep(StrictSchema):
    text: f.LongText
    timer_s: f.Count | None = None


class RecipePayload(Payload):
    title: f.ShortText
    category: f.ShortText
    minutes: f.Count
    servings: f.Positive
    kcal: f.Count | None = None
    protein_g: f.Count | None = None
    carbs_g: f.Count | None = None
    fat_g: f.Count | None = None
    ingredients: Annotated[list[Ingredient], Field(max_length=100)]
    steps: Annotated[list[RecipeStep], Field(max_length=100)]
    tags: Annotated[list[f.ShortText], Field(max_length=30)]


class ReminderPayload(Payload):
    title: f.ShortText
    time: f.TimeOfDay
    weekdays: f.Weekdays
    enabled: f.Flag
    kind: c.ReminderKind
    ref_id: f.Uuid | None = None
