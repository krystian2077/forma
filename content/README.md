# content

Exercises and programs as versioned JSON. The server publishes them, the app carries a copy.

| Folder | What |
|---|---|
| `exercises/` | 163 exercises. Descriptions are working drafts: `reviewed_by` is null until a person checks them |
| `programs/` | 10 programs |
| `schema/` | JSON Schema, written by `backend/scripts/export_content_schema.py` |
| `seed/` | an anonymous example plan for `manage.py seed_user_plan` |
| `rules_cases.json` | cases that the Python and TypeScript rules both have to pass |
| `scripts/` | drafts from free-exercise-db (Unlicense); git ignores `drafts/` |

Raise `version` with every change. Check: `uv run python manage.py check_content ../content` in `backend/`.
Publish: `manage.py import_exercises`, then `manage.py load_programs`.
