from django.contrib import admin
from django.urls import path, re_path
from django.views.generic import RedirectView

from apps.sharing.views import open_in_app
from config.api import api

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/docs", RedirectView.as_view(url="/api/v1/docs")),
    path("api/v1/", api.urls),
    re_path(r"^p/(?P<token>[A-Za-z0-9_-]{22})$", open_in_app, name="shared-plan"),
]
