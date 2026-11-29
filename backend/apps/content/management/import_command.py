from collections.abc import Callable
from pathlib import Path
from typing import Any

from django.core.management.base import BaseCommand, CommandError, CommandParser

from apps.content.library import ContentError
from apps.content.services import Report


class ImportCommand(BaseCommand):
    action: Callable[[Path], Report]

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("folder", type=Path)

    def handle(self, *_args: Any, **options: Any) -> None:
        try:
            report = self.action(options["folder"])
        except ContentError as error:
            raise CommandError(str(error)) from error
        self.stdout.write(
            f"changed {report.changed}, retired {report.retired}, version {report.version}"
        )
