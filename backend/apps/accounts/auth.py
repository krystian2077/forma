from django.http import HttpRequest
from ninja.security import HttpBearer

from apps.accounts.selectors import is_signed_in
from apps.accounts.tokens import read_access
from apps.common.auth import Auth


class SignedIn(HttpBearer):
    def authenticate(self, request: HttpRequest, token: str) -> Auth | None:
        auth = read_access(token)
        return auth if auth and is_signed_in(auth) else None


signed_in = SignedIn()
