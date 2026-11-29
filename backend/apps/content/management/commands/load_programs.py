from apps.content.management.import_command import ImportCommand
from apps.content.services import load_programs


class Command(ImportCommand):
    help = "Publish programs from a folder of JSON files. Import exercises first."
    action = staticmethod(load_programs)
