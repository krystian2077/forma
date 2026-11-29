import uuid
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

from django.db import transaction

from apps.content.files import ExerciseFile, ProgramFile
from apps.content.library import ContentError, read_exercises, read_programs
from apps.content.models import NAMESPACE, ContentMeta, Exercise, Program

ContentFile = ExerciseFile | ProgramFile


@dataclass(frozen=True)
class Report:
    changed: int
    retired: int
    version: int


def import_exercises(folder: Path) -> Report:
    return _publish("exercises", Exercise, read_exercises(folder))


def load_programs(folder: Path) -> Report:
    files = read_programs(folder)
    known = set(Exercise.objects.filter(is_retired=False).values_list("key", flat=True))
    for file in files:
        used = {item.exercise for day in file.days for item in day.items}
        if missing := used - known:
            raise ContentError(f"{file.key}: unknown exercises {sorted(missing)}")
    return _publish("programs", Program, files)


@transaction.atomic
def _publish(
    kind: str, model: type[Exercise] | type[Program], files: Sequence[ContentFile]
) -> Report:
    ContentMeta.objects.get_or_create(kind=kind)
    meta = ContentMeta.objects.select_for_update().get(kind=kind)
    version = meta.version + 1
    stored = {item.key: item for item in model._default_manager.all()}
    changed = 0
    for file in files:
        data = file.model_dump(mode="json", exclude={"draft"})
        item = stored.pop(file.key, None)
        if item and item.data == data and not item.is_retired:
            continue
        model._default_manager.update_or_create(
            id=uuid.uuid5(NAMESPACE, f"{kind.removesuffix('s')}:{file.key}"),
            defaults={
                "key": file.key,
                "data": data,
                "content_version": version,
                "is_retired": False,
            },
        )
        changed += 1
    withdrawn = [item.pk for item in stored.values() if not item.is_retired]
    model._default_manager.filter(pk__in=withdrawn).update(is_retired=True, content_version=version)
    if changed or withdrawn:
        meta.version = version
        meta.save()
    return Report(changed, len(withdrawn), meta.version)
