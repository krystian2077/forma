"""Turns free-exercise-db (Unlicense) into drafts for a person to review.

Usage: python content/scripts/import_free_exercise_db.py

Drafts land in content/drafts/, which git ignores: they can always be made again. A draft becomes
content by moving it to content/exercises/ after writing its Polish name and description.
"""

import json
import re
import sys
import urllib.request
from pathlib import Path
from typing import Any

# A fixed commit: the same input gives the same drafts.
COMMIT = "f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5"
BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db"
CONTENT = Path(__file__).parents[1]

MUSCLES = {
    "abdominals": "abs",
    "abductors": "abductors",
    "adductors": "adductors",
    "biceps": "biceps",
    "calves": "calves",
    "chest": "chest",
    "forearms": "forearms",
    "glutes": "glutes",
    "hamstrings": "hamstrings",
    "lats": "lats",
    "lower back": "lower_back",
    "middle back": "upper_back",
    "neck": "traps",
    "quadriceps": "quads",
    # The source does not tell the heads apart; the reviewer decides.
    "shoulders": "shoulders_front",
    "traps": "traps",
    "triceps": "triceps",
}
EQUIPMENT = {
    None: "other",
    "other": "other",
    "barbell": "barbell",
    "dumbbell": "dumbbell",
    "body only": "bodyweight",
    "cable": "cable",
    "machine": "machine",
    "kettlebells": "kettlebell",
    "bands": "band",
    "medicine ball": "other",
    "exercise ball": "other",
    "e-z curl bar": "ez_bar",
}
LEVELS = {"beginner": "beginner", "intermediate": "intermediate", "expert": "advanced"}


def key_of(name: str) -> str:
    key = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")
    return key if key[:1].isalpha() else f"x_{key}"


def muscles_of(names: list[str]) -> list[str]:
    return list(dict.fromkeys(MUSCLES[name] for name in names))


def set_type_of(source: dict[str, Any]) -> str:
    if source["category"] == "cardio":
        return "cardio"
    return "reps_only" if source["equipment"] == "body only" else "weight_reps"


def to_draft(source: dict[str, Any]) -> dict[str, Any] | None:
    """None for stretches and for what has no place in the lists of docs/07."""
    is_known = source["equipment"] in EQUIPMENT and source["primaryMuscles"]
    if source["category"] == "stretching" or not is_known:
        return None
    is_cardio = source["category"] == "cardio"
    primary = muscles_of(source["primaryMuscles"])
    return {
        "base_key": key_of(source["name"]),
        "name_pl": source["name"],
        "name_en": source["name"],
        "aliases": [],
        "equipment": "cardio_machine" if is_cardio else EQUIPMENT[source["equipment"]],
        "primary_muscles": primary,
        "secondary_muscles": [m for m in muscles_of(source["secondaryMuscles"]) if m not in primary],
        "mechanic": source["mechanic"] or "isolation",
        "level": LEVELS[source["level"]],
        "unilateral": False,
        "default_set_type": set_type_of(source),
        "technique_pl": {"start": "", "steps": [], "mistakes": []},
        "source": "free-exercise-db",
        "license": "Unlicense",
        "reviewed_by": None,
        "draft": True,
        "version": 1,
    }


def write(sources: list[dict[str, Any]], folder: Path, known: set[str]) -> int:
    drafts = [draft for source in sources if (draft := to_draft(source))]
    fresh = {draft["base_key"]: draft for draft in drafts if draft["base_key"] not in known}
    folder.mkdir(parents=True, exist_ok=True)
    for key, draft in fresh.items():
        text = json.dumps(draft, ensure_ascii=False, indent=2) + "\n"
        (folder / f"{key}.json").write_text(text, encoding="utf-8", newline="\n")
    return len(fresh)


def main() -> None:
    with urllib.request.urlopen(f"{BASE}/{COMMIT}/dist/exercises.json", timeout=60) as response:
        sources = json.load(response)
    known = {path.stem for path in (CONTENT / "exercises").glob("*.json")}
    count = write(sources, CONTENT / "drafts", known)
    sys.stdout.write(f"{count} drafts from {len(sources)} exercises\n")


if __name__ == "__main__":
    main()
