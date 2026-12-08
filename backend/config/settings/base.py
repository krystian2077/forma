from pathlib import Path

import environ  # type: ignore[import-untyped]

BASE_DIR = Path(__file__).resolve().parent.parent.parent
env = environ.Env()

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "apps.accounts",
    "apps.training",
    "apps.sync",
    "apps.content",
    "apps.sharing",
]
MIDDLEWARE = [
    "apps.common.middleware.RequestIdMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    }
]
ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
AUTH_USER_MODEL = "accounts.User"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
        "OPTIONS": {"min_length": 14},
    },
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_TZ = True
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

# Also used while the image is built, which is when the manifest is written.
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}

# Throttling counters have to be shared by all workers.
CACHES: dict[str, dict[str, object]] = {
    "default": {
        "BACKEND": "django.core.cache.backends.db.DatabaseCache",
        "LOCATION": "cache",
        # The default of 300 would throw away live counters.
        "OPTIONS": {"MAX_ENTRIES": 100_000},
    }
}
# 200 changes fit easily; a client that gets 413 sends smaller batches.
DATA_UPLOAD_MAX_MEMORY_SIZE = 4 * 1024 * 1024

# Rows one account may keep per table, deleted ones included until they are purged. Far above
# a lifetime of training (about 7 000 sets a year), low enough that one account cannot fill
# the disk. Tables not listed get the default.
SYNC_ROW_LIMIT = 20_000
SYNC_ROW_LIMITS = {
    "sets": 300_000,
    "session_exercises": 60_000,
    "plan_items": 50_000,
    "supplement_logs": 100_000,
}

# Production hides both: the admin under a path from the environment, the API docs entirely.
ADMIN_PATH = "admin/"
API_DOCS = True


def secret_path(value: str) -> str:
    """A path only the owner knows, so the admin login is not found by scanners."""
    if len(value) < 17 or not value.endswith("/") or not value[:-1].replace("-", "").isalnum():
        raise RuntimeError("ADMIN_PATH needs 16+ letters, digits or hyphens and a trailing slash")
    return value


APPLE_BUNDLE_ID = "pl.krystianpotaczek.forma"
# Expo Go signs in with its own identifier; only the development settings accept it.
APPLE_EXPO_GO_AUDIENCE: str | None = None
APPLE_GATEWAY = "apps.accounts.apple.HttpAppleGateway"
APPLE_TEAM_ID = ""
APPLE_KEY_ID = ""
APPLE_PRIVATE_KEY = ""
APPLE_BASE_URL = "https://appleid.apple.com"

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {"json": {"()": "apps.common.logging.JsonFormatter"}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "json"}},
    "root": {"handlers": ["console"], "level": "INFO"},
    # httpx logs the URLs of outgoing requests.
    "loggers": {"httpx": {"level": "WARNING"}},
}
