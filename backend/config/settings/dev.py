from base64 import b64decode

from config.settings.base import *  # noqa: F403
from config.settings.base import env

DEBUG = True
SECRET_KEY = "development-only-django-secret-key-not-for-production"  # noqa: S105
JWT_SIGNING_KEY = "development-only-jwt-signing-key-not-for-production"
# A valid Fernet key made of zero bytes. Production refuses to start without its own.
APPLE_TOKEN_ENCRYPTION_KEYS = ["A" * 43 + "="]
APPLE_EXPO_GO_AUDIENCE = "host.exp.Exponent"
APPLE_BASE_URL = env("APPLE_BASE_URL", default="https://appleid.apple.com")
APPLE_TEAM_ID = env("APPLE_TEAM_ID", default="")
APPLE_KEY_ID = env("APPLE_KEY_ID", default="")
APPLE_PRIVATE_KEY = b64decode(env("APPLE_PRIVATE_KEY_BASE64", default="")).decode()
ALLOWED_HOSTS = ["*"]
DATABASES = {
    "default": env.db("DATABASE_URL", default="postgres://forma:forma@127.0.0.1:5434/forma")
}
