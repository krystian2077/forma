from apps.content.management.import_command import ImportCommand
from apps.content.services import import_exercises


class Command(ImportCommand):
    help = "Publish exercises from a folder of JSON files."
    action = staticmethod(import_exercises)
