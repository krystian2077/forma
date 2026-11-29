from django.conf import settings
from django.db import models


class SharedPlan(models.Model):
    token = models.CharField(max_length=32, primary_key=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+"
    )
    plan_snapshot = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(db_index=True)
    opens = models.PositiveIntegerField(default=0)

    def __str__(self) -> str:
        return "shared plan"
