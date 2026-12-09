"""The shape of the files in `content/` (docs/11)."""

from typing import Annotated, Any, Literal, Self

from pydantic import Field, model_validator

from apps.common import choices as c
from apps.common import fields as f
from apps.common.schemas import StrictSchema

ContentKey = Annotated[str, Field(pattern=r"^[a-z][a-z0-9_]{0,99}$")]
Texts = Annotated[list[f.LongText], Field(max_length=50)]
Keys = Annotated[list[ContentKey], Field(max_length=50)]


class Technique(StrictSchema):
    start: f.LongText
    steps: Texts
    mistakes: Texts


class ExerciseFile(StrictSchema):
    base_key: ContentKey
    name_pl: f.ShortText
    # For headings and chips; without it the full name is shown.
    short_pl: Annotated[f.Text, Field(min_length=1, max_length=22)] | None = None
    name_en: f.ShortText
    aliases: Texts = []
    equipment: c.Equipment
    equipment_detail_pl: f.ShortText | None = None
    primary_muscles: Annotated[list[c.Muscle], Field(min_length=1)]
    secondary_muscles: list[c.Muscle] = []
    mechanic: c.Mechanic
    level: c.Level
    unilateral: f.Flag
    default_set_type: c.SetType
    popularity: Annotated[int, Field(ge=0, le=100)] = 0
    technique_pl: Technique
    technique_en: Technique | None = None
    substitutes: Keys = []
    image: f.ShortText | None = None
    source: f.ShortText
    license: f.ShortText
    reviewed_by: f.ShortText | None = None
    draft: f.Flag = False
    version: f.Positive

    @property
    def key(self) -> str:
        return self.base_key


class ProgramItem(StrictSchema):
    exercise: ContentKey
    sets: Annotated[int, Field(ge=1, le=6)]
    reps: Annotated[list[f.Positive], Field(min_length=2, max_length=2)] | None = None
    duration_s: f.Positive | None = None
    rest_s: f.Positive | None = None
    unilateral: f.Flag | None = None


class ProgramDay(StrictSchema):
    key: ContentKey
    name_pl: f.ShortText
    # English texts are drafts until reviewed; without one the Polish text is shown.
    name_en: f.ShortText | None = None
    items: Annotated[list[ProgramItem], Field(min_length=1)]


class Progression(StrictSchema):
    type: Literal["double"]
    rule: f.ShortText
    increment: dict[c.Equipment, float]


class WeeklyChange(StrictSchema):
    from_week: f.Positive
    change: f.ShortText
    text_pl: f.ShortText
    text_en: f.ShortText | None = None


class ProgramFile(StrictSchema):
    key: ContentKey
    version: f.Positive
    name_pl: f.ShortText
    name_en: f.ShortText | None = None
    subtitle_pl: f.ShortText
    subtitle_en: f.ShortText | None = None
    description_pl: f.LongText
    description_en: f.LongText | None = None
    why_pl: f.LongText
    why_en: f.LongText | None = None
    level: c.Level
    goal: c.Goal
    days_per_week: f.Weekday
    length_weeks: f.Positive
    equipment: list[c.Equipment]
    suggested_weekdays: f.Weekdays
    days: Annotated[list[ProgramDay], Field(min_length=1)]
    progression: Progression
    weekly_changes: list[WeeklyChange] = []
    variants: dict[str, Any] = {}
    safety_pl: f.LongText
    safety_en: f.LongText | None = None
    tags: Keys = []

    @model_validator(mode="after")
    def _reps_grow(self) -> Self:
        ranges = [item.reps for day in self.days for item in day.items if item.reps]
        if any(low > high for low, high in ranges):
            raise ValueError("reps must be [min, max]")
        return self
