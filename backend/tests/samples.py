"""One valid payload for every synchronized table."""

from typing import Any

PARENT_IDS = {
    "plans": "01930000-0000-7000-8000-000000000001",
    "plan_days": "01930000-0000-7000-8000-000000000002",
    "sessions": "01930000-0000-7000-8000-000000000003",
    "session_exercises": "01930000-0000-7000-8000-000000000004",
    "supplements": "01930000-0000-7000-8000-000000000005",
}
EXERCISE = "01930000-0000-7000-8000-0000000000ee"

PAYLOADS: dict[str, dict[str, Any]] = {
    "profile": {
        "display_name": "Ola",
        "weight_unit": "kg",
        "distance_unit": "km",
        "locale": "pl",
        "onboarding_step": "done",
    },
    "settings": {"key": "modules.timer", "value": True},
    "screen_layouts": {
        "screen": "home",
        "cards": [{"type": "balance", "size": "small", "config": {}}],
    },
    "exercises": {
        "name": "Hip thrust",
        "equipment": "machine",
        "primary_muscles": ["glutes"],
        "secondary_muscles": [],
        "unilateral": False,
        "default_set_type": "weight_reps",
    },
    "user_exercise_prefs": {"exercise_id": EXERCISE, "pinned": True},
    "plans": {"name": "Mój plan", "source": "own", "status": "active"},
    "plan_days": {
        "plan_id": PARENT_IDS["plans"],
        "name": "Góra",
        "weekdays": [1, 3],
        "position": 0,
    },
    "plan_items": {
        "plan_day_id": PARENT_IDS["plan_days"],
        "exercise_id": EXERCISE,
        "position": 0,
        "set_type": "weight_reps",
        "sets": 3,
        "reps_min": 8,
        "reps_max": 12,
        "warmup_sets": 0,
    },
    "proposals": {"kind": "progression", "payload": {"add_g": 2500}, "status": "open"},
    "sessions": {
        "name_snapshot": "Góra",
        "local_date": "2026-11-29",
        "started_at": 1_790_000_000_000,
        "status": "finished",
        "duration_s": 3600,
        "total_volume_g": 4_500_000,
        "total_sets": 15,
        "source": "phone",
    },
    "session_exercises": {
        "session_id": PARENT_IDS["sessions"],
        "exercise_id": EXERCISE,
        "position": 0,
        "skipped": False,
        "set_type": "weight_reps",
    },
    "sets": {
        "session_exercise_id": PARENT_IDS["session_exercises"],
        "position": 0,
        "side": "both",
        "is_warmup": False,
        "weight_g": 22500,
        "reps": 12,
        "completed_at": 1_790_000_100_000,
    },
    "records": {
        "exercise_id": EXERCISE,
        "kind": "max_weight",
        "value": 22500,
        "achieved_at": 1_790_000_100_000,
    },
    "badges": {"kind": "first_workout", "achieved_at": 1_790_000_100_000},
    "body_measurements": {"date": "2026-11-29", "weight_g": 61400, "source": "manual"},
    "supplements": {
        "name": "Kreatyna",
        "abbr": "Cr",
        "color": "blue",
        "dose_value": 5000,
        "dose_unit": "g",
        "time_of_day": "morning",
        "days": "daily",
        "weekdays": [],
        "reminder": False,
        "position": 0,
        "archived": False,
    },
    "supplement_logs": {
        "supplement_id": PARENT_IDS["supplements"],
        "date": "2026-11-29",
        "taken_at": 1_790_000_100_000,
        "skipped": False,
    },
    "recipes": {
        "title": "Owsianka",
        "category": "Śniadanie",
        "minutes": 10,
        "servings": 2,
        "ingredients": [{"name": "Płatki", "qty": 100_000, "unit": "g"}],
        "steps": [{"text": "Gotuj", "timer_s": 300}],
        "tags": ["szybkie"],
    },
    "reminders": {
        "title": "Trening",
        "time": "17:30",
        "weekdays": [1, 3],
        "enabled": True,
        "kind": "custom",
    },
}


def payload(table: str, **changes: Any) -> dict[str, Any]:
    return {"created_at": 1_790_000_000_000, **PAYLOADS[table], **changes}
