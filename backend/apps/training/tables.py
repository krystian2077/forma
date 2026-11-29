"""Every synchronized table, parents before children. Sync knows tables only through this list."""

import uuid
from collections.abc import Callable
from dataclasses import dataclass

from apps.training import models as m
from apps.training import schemas as s

IdRule = Callable[[uuid.UUID, s.Payload], uuid.UUID]


@dataclass(frozen=True)
class SyncTable:
    name: str
    model: type[m.SyncedModel]
    schema: type[s.Payload]
    # The field holding the parent's id and the parent's table.
    parent: tuple[str, str] | None = None
    # Rows with a natural key have the same id on every device.
    id_rule: IdRule | None = None


def _named(table: str, field: str) -> IdRule:
    return lambda user_id, payload: uuid.uuid5(user_id, f"{table}:{getattr(payload, field)}")


TABLES: tuple[SyncTable, ...] = (
    SyncTable("profile", m.Profile, s.ProfilePayload, id_rule=lambda user_id, _: user_id),
    SyncTable("settings", m.Setting, s.SettingPayload, id_rule=_named("settings", "key")),
    SyncTable(
        "screen_layouts",
        m.ScreenLayout,
        s.ScreenLayoutPayload,
        id_rule=_named("screen_layouts", "screen"),
    ),
    SyncTable("exercises", m.UserExercise, s.UserExercisePayload),
    SyncTable(
        "user_exercise_prefs",
        m.UserExercisePref,
        s.UserExercisePrefPayload,
        id_rule=_named("user_exercise_prefs", "exercise_id"),
    ),
    SyncTable("plans", m.Plan, s.PlanPayload),
    SyncTable("plan_days", m.PlanDay, s.PlanDayPayload, parent=("plan_id", "plans")),
    SyncTable("plan_items", m.PlanItem, s.PlanItemPayload, parent=("plan_day_id", "plan_days")),
    SyncTable("proposals", m.Proposal, s.ProposalPayload),
    SyncTable("sessions", m.Session, s.SessionPayload),
    SyncTable(
        "session_exercises",
        m.SessionExercise,
        s.SessionExercisePayload,
        parent=("session_id", "sessions"),
    ),
    SyncTable(
        "sets", m.SetEntry, s.SetPayload, parent=("session_exercise_id", "session_exercises")
    ),
    SyncTable("records", m.PersonalRecord, s.RecordPayload),
    SyncTable("badges", m.Badge, s.BadgePayload),
    SyncTable("body_measurements", m.BodyMeasurement, s.BodyMeasurementPayload),
    SyncTable("supplements", m.Supplement, s.SupplementPayload),
    SyncTable(
        "supplement_logs",
        m.SupplementLog,
        s.SupplementLogPayload,
        parent=("supplement_id", "supplements"),
    ),
    SyncTable("recipes", m.Recipe, s.RecipePayload),
    SyncTable("reminders", m.Reminder, s.ReminderPayload),
)
BY_NAME = {table.name: table for table in TABLES}
