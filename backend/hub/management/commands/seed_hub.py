import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from hub.store import is_seeded, replace_state


class Command(BaseCommand):
    help = "Load the project hub workspace into the database."

    def add_arguments(self, parser):
        parser.add_argument("--force", action="store_true", help="Replace the stored workspace even if one already exists.")

    def handle(self, *args, **options):
        if is_seeded() and not options["force"]:
            self.stdout.write("Hub workspace already loaded.")
            return
        path = Path(__file__).resolve().parents[2] / "seed_state.json"
        if not path.exists():
            self.stdout.write(self.style.WARNING(f"No hub seed file at {path}. The first super admin login will load it."))
            return
        with path.open(encoding="utf-8") as handle:
            payload = json.load(handle)
        with transaction.atomic():
            replace_state(payload)
        self.stdout.write(self.style.SUCCESS("Loaded the hub workspace."))
