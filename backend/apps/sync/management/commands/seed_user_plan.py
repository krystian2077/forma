import json
import uuid
from pathlib import Path
from typing import Any

from django.core.management.base import BaseCommand, CommandError, CommandParser
from django.db import transaction
from pydantic import Field, ValidationError

from apps.accounts.models import User
from apps.common import clock
from apps.common import fields as f
from apps.common.schemas import StrictSchema
from apps.content.files import ProgramItem
from apps.content.models import NAMESPACE
from apps.content.selectors import published_exercises
from apps.sync import services
from apps.sync.changes import Change
from apps.training.models import Plan


class SeedDay(StrictSchema):
    name: f.ShortText
    weekdays: f.Weekdays
    items: list[ProgramItem] = Field(min_length=1)


class Seed(StrictSchema):
    key: f.Key
    name: f.ShortText
    days: list[SeedDay] = Field(min_length=1)


class Command(BaseCommand):
    help = "Give one person a plan from a file, the way a phone of theirs would."

    def add_arguments(self, parser: CommandParser) -> None:
        who = parser.add_mutually_exclusive_group(required=True)
        who.add_argument("--email")
        who.add_argument("--user-id", type=uuid.UUID)
        parser.add_argument("--file", type=Path, required=True)

    @transaction.atomic
    def handle(self, *_args: Any, **options: Any) -> None:
        user = self._user(options)
        seed = self._seed(options["file"])
        plan_id = uuid.uuid5(user.pk, f"seed:{seed.key}")
        # Never twice: the person may have changed or deleted the plan since.
        if Plan.objects.filter(user_id=user.pk, id=plan_id).exists():
            self.stdout.write("already there, nothing changed")
            return
        outcomes = services.push(user.pk, changes(seed, plan_id))
        if any(outcomes):
            raise CommandError(f"rejected: {[str(code) for code in outcomes if code]}")
        self.stdout.write(f"{len(seed.days)} days")

    @staticmethod
    def _user(options: dict[str, Any]) -> User:
        by = {"pk": options["user_id"]} if options["user_id"] else {"email_relay": options["email"]}
        found = list(User.objects.filter(**by)[:2])
        if len(found) != 1:
            raise CommandError(f"{len(found)} people match; sign in first or use --user-id")
        return found[0]

    @staticmethod
    def _seed(path: Path) -> Seed:
        try:
            seed = Seed.model_validate(json.loads(path.read_text(encoding="utf-8")))
        except (OSError, ValidationError, json.JSONDecodeError) as error:
            raise CommandError(f"{path.name}: {error}") from error
        used = {item.exercise for day in seed.days for item in day.items}
        if missing := used - set(published_exercises()):
            raise CommandError(f"import exercises first, missing {sorted(missing)}")
        return seed


def changes(seed: Seed, plan_id: uuid.UUID) -> list[Change]:
    now = clock.now_ms()
    exercises = published_exercises()

    def upsert(table: str, id_: uuid.UUID, **payload: Any) -> Change:
        return Change(table, id_, "upsert", now, {"created_at": now, **payload})

    found = [upsert("plans", plan_id, name=seed.name, source="own", status="active")]
    for position, day in enumerate(seed.days):
        day_id = uuid.uuid5(plan_id, str(position))
        found.append(
            upsert(
                "plan_days",
                day_id,
                plan_id=str(plan_id),
                name=day.name,
                weekdays=day.weekdays,
                position=position,
            )
        )
        for place, item in enumerate(day.items):
            exercise = exercises[item.exercise]
            found.append(
                upsert(
                    "plan_items",
                    uuid.uuid5(day_id, str(place)),
                    plan_day_id=str(day_id),
                    exercise_id=str(uuid.uuid5(NAMESPACE, f"exercise:{item.exercise}")),
                    position=place,
                    set_type=exercise["default_set_type"],
                    sets=item.sets,
                    reps_min=item.reps[0] if item.reps else None,
                    reps_max=item.reps[1] if item.reps else None,
                    duration_s=item.duration_s,
                    rest_s=item.rest_s,
                    unilateral=exercise["unilateral"],
                    warmup_sets=0,
                )
            )
    return found
