"""The snapshot is an allow-list: no notes, no history, no identifiers of people or records."""

from datetime import datetime
from typing import Annotated

from ninja import Schema
from pydantic import Field

from apps.common import choices as c
from apps.common import fields as f
from apps.common.schemas import StrictSchema


class SharedExercise(StrictSchema):
    # Shared content by key; a person's own exercise by name only.
    base_key: f.Key | None = None
    name: f.ShortText
    set_type: c.SetType
    sets: f.Count
    reps_min: f.Count | None = None
    reps_max: f.Count | None = None
    duration_s: f.Count | None = None
    distance_m: f.Count | None = None
    rest_s: f.Count | None = None
    unilateral: f.Flag = False
    superset_group: Annotated[f.Text, Field(max_length=20)] | None = None
    warmup_sets: f.Count = 0


class SharedDay(StrictSchema):
    name: f.ShortText
    weekdays: f.Weekdays
    items: Annotated[list[SharedExercise], Field(max_length=50)]


class PlanSnapshot(StrictSchema):
    name: f.ShortText
    length_weeks: f.Positive | None = None
    days: Annotated[list[SharedDay], Field(min_length=1, max_length=14)]


class ShareIn(StrictSchema):
    plan_snapshot: PlanSnapshot


class ShareOut(Schema):
    token: str
    url: str
    expires_at: datetime


class SharedPlanOut(Schema):
    plan_snapshot: PlanSnapshot
    expires_at: datetime
