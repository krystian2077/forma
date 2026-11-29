"""Each import rule is run on a small project that breaks it, and on one that does not."""

import os
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).parents[1]
APPS = ["accounts", "training", "sync", "content", "sharing"]
LAYERS = ["api", "services", "selectors", "models"]


def lint(project: Path) -> str:
    result = subprocess.run(
        [sys.executable, "-c", "from importlinter.cli import lint_imports_command as m; m()"],
        cwd=project,
        env={**os.environ, "PYTHONPATH": str(project), "PYTHONUTF8": "1"},
        capture_output=True,
        encoding="utf-8",
        check=False,
    )
    return result.stdout + result.stderr


@pytest.fixture
def project(tmp_path: Path) -> Path:
    for package in ["apps", "config", "apps/common", *[f"apps/{app}" for app in APPS]]:
        (tmp_path / package).mkdir()
        (tmp_path / package / "__init__.py").touch()
    for app in APPS:
        for layer in LAYERS:
            (tmp_path / f"apps/{app}/{layer}.py").touch()
    settings = (ROOT / "pyproject.toml").read_text("utf-8")
    (tmp_path / "pyproject.toml").write_text(settings, "utf-8")
    return tmp_path


@pytest.mark.parametrize(
    ("module", "line"),
    [
        ("apps/accounts/services.py", "import apps.accounts.api"),
        ("apps/accounts/selectors.py", "import apps.accounts.services"),
        ("apps/accounts/models.py", "import apps.accounts.selectors"),
        ("apps/sync/api.py", "import apps.sync.models"),
        ("apps/sync/api.py", "import apps.training.models"),
        ("apps/training/services.py", "import apps.sync.services"),
        ("apps/accounts/services.py", "import apps.training.models"),
        ("apps/sharing/services.py", "import apps.training.services"),
        ("apps/content/services.py", "import apps.training.models"),
        ("apps/common/__init__.py", "import apps.accounts.models"),
        ("apps/sync/services.py", "import config"),
    ],
)
def test_a_forbidden_import_is_caught(project: Path, module: str, line: str) -> None:
    (project / module).write_text(line, "utf-8")

    output = lint(project)

    assert "1 broken" in output or "2 broken" in output, output


@pytest.mark.parametrize(
    ("module", "line"),
    [
        ("apps/accounts/api.py", "import apps.accounts.services"),
        ("apps/accounts/api.py", "import apps.accounts.selectors"),
        ("apps/accounts/services.py", "import apps.accounts.models"),
        ("apps/sync/services.py", "import apps.training.models"),
        ("apps/sync/services.py", "import apps.accounts.services"),
        ("config/__init__.py", "import apps.sync.api"),
    ],
)
def test_an_allowed_import_is_not(project: Path, module: str, line: str) -> None:
    (project / module).write_text(line, "utf-8")

    output = lint(project)

    assert "3 kept, 0 broken" in output, output
