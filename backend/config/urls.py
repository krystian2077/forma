from django.conf import settings
from django.contrib import admin
from django.urls import path, re_path

from apps.sharing.views import open_in_app
from config.api import api

urlpatterns = [
    path(settings.ADMIN_PATH, admin.site.urls),
    path("api/v1/", api.urls),
    re_path(r"^p/(?P<token>[A-Za-z0-9_-]{22})$", open_in_app, name="shared-plan"),
]
