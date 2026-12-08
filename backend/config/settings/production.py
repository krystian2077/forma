"""Every secret is read without a default, so a missing one stops the process at start."""

from base64 import b64decode

import sentry_sdk
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives.serialization import load_pem_private_key

from apps.common.sentry import scrub_event
from config.settings.base import *  # noqa: F403
from config.settings.base import env, secret_path

DEBUG = False
SECRET_KEY = env("SECRET_KEY")
JWT_SIGNING_KEY = env("JWT_SIGNING_KEY")
ALLOWED_HOSTS = env.list("ALLOWED_HOSTS")
CSRF_TRUSTED_ORIGINS = [f"https://{host}" for host in ALLOWED_HOSTS]
DATABASES = {"default": {**env.db("DATABASE_URL"), "CONN_MAX_AGE": 60, "CONN_HEALTH_CHECKS": True}}

# Caddy also lets only the addresses in ADMIN_IPS reach it (deploy/Caddyfile).
ADMIN_PATH = secret_path(env("ADMIN_PATH"))
API_DOCS = False

APPLE_BUNDLE_ID = env("APPLE_BUNDLE_ID")
APPLE_TEAM_ID = env("APPLE_TEAM_ID")
APPLE_KEY_ID = env("APPLE_KEY_ID")
APPLE_PRIVATE_KEY = b64decode(env("APPLE_PRIVATE_KEY_BASE64")).decode()
APPLE_TOKEN_ENCRYPTION_KEYS = env.list("APPLE_TOKEN_ENCRYPTION_KEYS")

for name, value in {
    "ALLOWED_HOSTS": ALLOWED_HOSTS,
    "APPLE_BUNDLE_ID": APPLE_BUNDLE_ID,
    "APPLE_TEAM_ID": APPLE_TEAM_ID,
    "APPLE_KEY_ID": APPLE_KEY_ID,
    "APPLE_TOKEN_ENCRYPTION_KEYS": APPLE_TOKEN_ENCRYPTION_KEYS,
}.items():
    if not value:
        raise RuntimeError(f"{name} must not be empty")
if min(len(SECRET_KEY), len(JWT_SIGNING_KEY)) < 50:
    raise RuntimeError("SECRET_KEY and JWT_SIGNING_KEY need at least 50 characters")
load_pem_private_key(APPLE_PRIVATE_KEY.encode(), password=None)
for key in APPLE_TOKEN_ENCRYPTION_KEYS:
    Fernet(key)

# Caddy is the only thing in front, and it overwrites X-Forwarded-For.
NINJA_NUM_PROXIES = 1
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = True
SECURE_REDIRECT_EXEMPT = [r"^api/v1/health$"]
SECURE_HSTS_SECONDS = 31_536_000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True

if dsn := env("SENTRY_DSN", default=""):
    sentry_sdk.init(
        dsn=dsn,
        release=env("RELEASE", default="unknown"),
        data_collection={
            "user_info": False,
            "http_bodies": [],
            "database_query_data": False,
            "stack_frame_variables": False,
        },
        max_request_body_size="never",
        # Errors only: spans bypass the scrubber, and nothing about a request may reach Apple.
        traces_sample_rate=None,
        trace_propagation_targets=[],
        auto_session_tracking=False,
        before_send=scrub_event,
    )
