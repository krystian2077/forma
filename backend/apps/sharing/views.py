"""The address that is sent and shown as a QR code: a page that opens the plan in Forma.

It reads nothing from the database, so it tells nobody whether a token exists; the app asks
the API, which counts the opening.
"""

from django.http import HttpRequest, HttpResponse
from django.shortcuts import render
from django.views.decorators.http import require_GET

# TODO(krystian): domena — with a domain of our own this becomes a universal link
# (apple-app-site-association), and iOS opens Forma without this page.
APP_LINK = "forma://plan/share/{token}"

HEADERS = {
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow",
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
}


@require_GET
def open_in_app(request: HttpRequest, token: str) -> HttpResponse:
    response = render(request, "sharing/open.html", {"app_link": APP_LINK.format(token=token)})
    for name, value in HEADERS.items():
        response[name] = value
    return response
