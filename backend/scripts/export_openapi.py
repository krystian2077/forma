"""Writes the OpenAPI schema that the TypeScript client is generated from."""

import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).parents[2]
sys.path.insert(0, str(ROOT / "backend"))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.dev")

import django

django.setup()

from config.api import api

target = ROOT / "packages/api/openapi.json"
text = json.dumps(api.get_openapi_schema(), indent=2, default=str)
target.write_text(text + "\n", encoding="utf-8", newline="\n")
