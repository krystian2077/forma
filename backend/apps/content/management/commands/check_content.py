from pathlib import Path
from typing import Any

from django.core.management.base import BaseCommand, CommandError, CommandParser

from apps.content.library import ContentError, check_programs, read_exercises, read_programs


class Command(BaseCommand):
    help = "Check exercises and programs, with their quality rules, without a database."
    requires_migrations_checks = False

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("folder", type=Path)

    def handle(self, *_args: Any, **options: Any) -> None:
        folder: Path = options["folder"]
        try:
            exercises = read_exercises(folder / "exercises")
            programs = read_programs(folder / "programs")
            check_programs(programs, exercises)
        except ContentError as error:
            raise CommandError(str(error)) from error
        self.stdout.write(f"{len(exercises)} exercises, {len(programs)} programs")
