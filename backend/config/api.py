import logging
from http import HTTPStatus

import sentry_sdk
from django.db import connection
from django.http import HttpRequest, HttpResponse
from ninja import NinjaAPI, Schema
from ninja.errors import AuthenticationError, HttpError, Throttled, ValidationError

from apps.accounts.api import router as accounts
from apps.common.errors import ApiError

logger = logging.getLogger("forma.api")
CODES = {400: "invalid_request", 404: "not_found", 413: "too_large", 429: "too_many_requests"}


class HealthOut(Schema):
    status: str


api = NinjaAPI(title="Forma API", version="1.0.0", urls_namespace="api-v1")
api.add_router("", accounts)


def error(request: HttpRequest, status: int, code: str, message: str) -> HttpResponse:
    body = {"error": {"code": code, "message": message}}
    return api.create_response(request, body, status=status)


@api.exception_handler(ApiError)
def on_api_error(request: HttpRequest, exc: ApiError) -> HttpResponse:
    return error(request, exc.status, exc.code, exc.message)


@api.exception_handler(AuthenticationError)
def on_unauthenticated(request: HttpRequest, _exc: AuthenticationError) -> HttpResponse:
    return error(request, 401, "unauthorized", "Sign in again.")


@api.exception_handler(ValidationError)
def on_invalid(request: HttpRequest, exc: ValidationError) -> HttpResponse:
    # Locations only: the values may be tokens or training data.
    places = [".".join(str(part) for part in item["loc"]) for item in exc.errors]
    return error(request, 422, "invalid_request", "Invalid: " + ", ".join(places[:5]))


@api.exception_handler(HttpError)
def on_http_error(request: HttpRequest, exc: HttpError) -> HttpResponse:
    status = exc.status_code
    response = error(request, status, CODES.get(status, "error"), HTTPStatus(status).phrase)
    if isinstance(exc, Throttled) and exc.wait:
        response["Retry-After"] = str(int(exc.wait) + 1)
    return response


@api.exception_handler(Exception)
def on_crash(request: HttpRequest, exc: Exception) -> HttpResponse:
    logger.error("unhandled exception", exc_info=exc)
    sentry_sdk.capture_exception(exc)
    return error(request, 500, "internal_error", "Something went wrong.")


@api.get("/health", response=HealthOut, operation_id="health", tags=["system"])
def health(request: HttpRequest) -> dict[str, str]:
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")
    return {"status": "ok"}
