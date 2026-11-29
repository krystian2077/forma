from cryptography.fernet import Fernet, MultiFernet
from django.conf import settings


def _box() -> MultiFernet:
    # The first key encrypts, all of them decrypt: that is how a key is rotated.
    return MultiFernet([Fernet(key) for key in settings.APPLE_TOKEN_ENCRYPTION_KEYS])


def encrypt(plain: str) -> str:
    return _box().encrypt(plain.encode()).decode()


def decrypt(encrypted: str) -> str:
    return _box().decrypt(encrypted.encode()).decode()
