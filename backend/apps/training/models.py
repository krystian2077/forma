"""Copies of the phone's tables (docs/07).

There is no model, and no column, for Apple Health samples, body photos or photo paths.
Foreign keys between these tables are composite, `(user_id, parent_id)`, and live in the
migration, because Django cannot express them (ADR 0026).
"""

from typing import Any, get_args

from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.common import choices as c


def one_of(field: str, values: Any) -> models.CheckConstraint:
    return models.CheckConstraint(
        condition=Q(**{f"{field}__in": get_args(values)}), name=f"%(class)s_{field}"
    )


class SyncedModel(models.Model):
    pk = models.CompositePrimaryKey("user_id", "id")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+", db_index=False
    )
    id = models.UUIDField()
    # Milliseconds, like in SQLite on the phone.
    created_at = models.BigIntegerField()
    updated_at = models.BigIntegerField()
    deleted_at = models.BigIntegerField(null=True)
    version = models.PositiveIntegerField(default=1)
    server_seq = models.BigIntegerField()

    class Meta:
        abstract = True
        constraints = [
            # Also the index that serves pull.
            models.UniqueConstraint(fields=["user", "server_seq"], name="%(class)s_seq"),
        ]

    def __str__(self) -> str:
        return str(self.id)


def constraints(*extra: models.CheckConstraint) -> list[models.BaseConstraint]:
    return [*SyncedModel.Meta.constraints, *extra]


def text(length: int = 200, **options: Any) -> "models.CharField[Any, Any]":
    return models.CharField(max_length=length, **options)


def optional_text(length: int = 200) -> "models.CharField[Any, Any]":
    return text(length, null=True)


def optional_int() -> "models.PositiveIntegerField[Any, Any]":
    return models.PositiveIntegerField(null=True)


class Profile(SyncedModel):
    display_name = text()
    height_mm = optional_int()
    birth_year = optional_int()
    goal = optional_text(20)
    weight_unit = text(20)
    distance_unit = text(20)
    locale = text(20)
    onboarding_step = text()

    class Meta:
        db_table = "profile"
        constraints = constraints(
            one_of("goal", c.Goal),
            one_of("weight_unit", c.WeightUnit),
            one_of("distance_unit", c.DistanceUnit),
            one_of("locale", c.AppLocale),
        )


class Setting(SyncedModel):
    key = text(100)
    value = models.JSONField(null=True)

    class Meta:
        db_table = "settings"
        constraints = constraints()


class ScreenLayout(SyncedModel):
    screen = text(20)
    cards = models.JSONField()

    class Meta:
        db_table = "screen_layouts"
        constraints = constraints(one_of("screen", c.ScreenName))


class UserExercise(SyncedModel):
    """Exercises people add themselves. The shared ones are in `content`."""

    name = text()
    equipment = text(20)
    primary_muscles = models.JSONField()
    secondary_muscles = models.JSONField()
    unilateral = models.BooleanField()
    default_set_type = text(20)
    note = optional_text(4000)

    class Meta:
        db_table = "exercises"
        constraints = constraints(
            one_of("equipment", c.Equipment), one_of("default_set_type", c.SetType)
        )


class UserExercisePref(SyncedModel):
    exercise_id = models.UUIDField()
    machine_note = optional_text(4000)
    pinned = models.BooleanField()
    preferred_substitute_id = models.UUIDField(null=True)

    class Meta:
        db_table = "user_exercise_prefs"
        constraints = constraints()


class Plan(SyncedModel):
    name = text()
    source = text(20)
    program_id = models.UUIDField(null=True)
    program_version = optional_int()
    length_weeks = optional_int()
    start_date = models.DateField(null=True)
    status = text(20)
    archived_at = models.BigIntegerField(null=True)

    class Meta:
        db_table = "plans"
        constraints = constraints(one_of("source", c.PlanSource), one_of("status", c.PlanStatus))


class PlanDay(SyncedModel):
    plan_id = models.UUIDField()
    name = text()
    weekdays = models.JSONField()
    position = models.PositiveIntegerField()
    estimated_minutes = optional_int()
    rest_default_s = optional_int()

    class Meta:
        db_table = "plan_days"
        constraints = constraints()


class PlanItem(SyncedModel):
    plan_day_id = models.UUIDField()
    exercise_id = models.UUIDField()
    position = models.PositiveIntegerField()
    set_type = text(20)
    sets = models.PositiveIntegerField()
    reps_min = optional_int()
    reps_max = optional_int()
    duration_s = optional_int()
    distance_m = optional_int()
    rest_s = optional_int()
    unilateral = models.BooleanField(null=True)
    superset_group = optional_text(20)
    warmup_sets = models.PositiveIntegerField()
    note = optional_text(4000)

    class Meta:
        db_table = "plan_items"
        constraints = constraints(one_of("set_type", c.SetType))


class Proposal(SyncedModel):
    kind = text(20)
    payload = models.JSONField()
    status = text(20)
    resolved_at = models.BigIntegerField(null=True)
    undo_payload = models.JSONField(null=True)

    class Meta:
        db_table = "proposals"
        constraints = constraints(
            one_of("kind", c.ProposalKind), one_of("status", c.ProposalStatus)
        )


class Session(SyncedModel):
    plan_day_id = models.UUIDField(null=True)
    name_snapshot = text()
    # The day in the person's time zone when the workout started (docs/17 §5).
    local_date = models.DateField()
    started_at = models.BigIntegerField()
    ended_at = models.BigIntegerField(null=True)
    status = text(20)
    duration_s = models.PositiveIntegerField()
    total_volume_g = models.BigIntegerField()
    total_sets = models.PositiveIntegerField()
    note = optional_text(4000)
    source = text(20)
    # Percent, e.g. 85 after a long break.
    recovery_adjustment = optional_int()

    class Meta:
        db_table = "sessions"
        constraints = constraints(
            one_of("status", c.SessionStatus), one_of("source", c.SessionSource)
        )


class SessionExercise(SyncedModel):
    session_id = models.UUIDField()
    exercise_id = models.UUIDField()
    position = models.PositiveIntegerField()
    plan_item_id = models.UUIDField(null=True)
    skipped = models.BooleanField()
    swapped_from_id = models.UUIDField(null=True)
    superset_group = optional_text(20)
    set_type = text(20)

    class Meta:
        db_table = "session_exercises"
        constraints = constraints(one_of("set_type", c.SetType))


class SetEntry(SyncedModel):
    session_exercise_id = models.UUIDField()
    position = models.PositiveIntegerField()
    side = text(20)
    is_warmup = models.BooleanField()
    weight_g = optional_int()
    added_weight_g = optional_int()
    assist_g = optional_int()
    reps = optional_int()
    duration_s = optional_int()
    distance_m = optional_int()
    # Tenths of a percent.
    incline = optional_int()
    level = optional_int()
    completed_at = models.BigIntegerField()
    # Tenths, so that 8.5 stays a whole number.
    rpe = optional_int()

    class Meta:
        db_table = "sets"
        constraints = constraints(one_of("side", c.Side))


class PersonalRecord(SyncedModel):
    exercise_id = models.UUIDField()
    kind = text(20)
    value = models.BigIntegerField()
    reps = optional_int()
    weight_g = optional_int()
    set_id = models.UUIDField(null=True)
    achieved_at = models.BigIntegerField()

    class Meta:
        db_table = "records"
        constraints = constraints(one_of("kind", c.RecordKind))


class Badge(SyncedModel):
    kind = text(100)
    level = optional_int()
    achieved_at = models.BigIntegerField()
    session_id = models.UUIDField(null=True)

    class Meta:
        db_table = "badges"
        constraints = constraints()


class BodyMeasurement(SyncedModel):
    date = models.DateField()
    weight_g = optional_int()
    waist_mm = optional_int()
    chest_mm = optional_int()
    belly_mm = optional_int()
    hips_mm = optional_int()
    arm_mm = optional_int()
    thigh_mm = optional_int()
    calf_mm = optional_int()
    source = text(20)

    class Meta:
        db_table = "body_measurements"
        constraints = constraints(one_of("source", c.MeasurementSource))


class Supplement(SyncedModel):
    name = text()
    abbr = text(10)
    color = text(30)
    # Thousandths of the unit: 2.5 g is 2500.
    dose_value = models.PositiveIntegerField()
    dose_unit = text(20)
    time_of_day = text(20)
    time = optional_text(5)
    days = text(20)
    weekdays = models.JSONField()
    reminder = models.BooleanField()
    servings_per_pack = optional_int()
    servings_left = optional_int()
    note = optional_text(4000)
    position = models.PositiveIntegerField()
    archived = models.BooleanField()

    class Meta:
        db_table = "supplements"
        constraints = constraints(
            one_of("dose_unit", c.DoseUnit),
            one_of("time_of_day", c.SupplementTime),
            one_of("days", c.SupplementDays),
        )


class SupplementLog(SyncedModel):
    supplement_id = models.UUIDField()
    date = models.DateField()
    taken_at = models.BigIntegerField()
    skipped = models.BooleanField()

    class Meta:
        db_table = "supplement_logs"
        constraints = constraints()


class Recipe(SyncedModel):
    title = text()
    category = text()
    minutes = models.PositiveIntegerField()
    servings = models.PositiveIntegerField()
    kcal = optional_int()
    protein_g = optional_int()
    carbs_g = optional_int()
    fat_g = optional_int()
    ingredients = models.JSONField()
    steps = models.JSONField()
    tags = models.JSONField()

    class Meta:
        db_table = "recipes"
        constraints = constraints()


class Reminder(SyncedModel):
    title = text()
    time = text(5)
    weekdays = models.JSONField()
    enabled = models.BooleanField()
    kind = text(20)
    ref_id = models.UUIDField(null=True)

    class Meta:
        db_table = "reminders"
        constraints = constraints(one_of("kind", c.ReminderKind))
