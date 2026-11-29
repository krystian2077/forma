from config.settings.dev import *  # noqa: F403
from config.settings.dev import MIDDLEWARE as DEV_MIDDLEWARE

DEBUG = False
MIDDLEWARE = [item for item in DEV_MIDDLEWARE if "whitenoise" not in item]
APPLE_EXPO_GO_AUDIENCE = None
CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}
