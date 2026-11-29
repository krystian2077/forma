import uuid

from ninja import Schema

from apps.content.files import ExerciseFile, ProgramFile


class MetaOut(Schema):
    exercises: int
    programs: int


class ExerciseItem(Schema):
    id: uuid.UUID
    is_retired: bool
    data: ExerciseFile


class ProgramContentItem(Schema):
    id: uuid.UUID
    is_retired: bool
    data: ProgramFile


class ExercisesOut(Schema):
    version: int
    items: list[ExerciseItem]


class ProgramsOut(Schema):
    version: int
    items: list[ProgramContentItem]
