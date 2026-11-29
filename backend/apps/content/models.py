import uuid

from django.db import models

# Frozen: the ids of shared content are derived from it on every device (docs/design/001).
NAMESPACE = uuid.UUID("8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21")


class ContentItem(models.Model):
    id = models.UUIDField(primary_key=True, editable=False)
    key = models.CharField(max_length=100, unique=True)
    # The file from `content/`, validated. Only the importer writes it.
    data = models.JSONField()
    content_version = models.PositiveIntegerField(db_index=True)
    # Withdrawn items stay, because plans and history point at them.
    is_retired = models.BooleanField(default=False)

    class Meta:
        abstract = True

    def __str__(self) -> str:
        return self.key


class Exercise(ContentItem):
    pass


class Program(ContentItem):
    pass


class ContentMeta(models.Model):
    kind = models.CharField(max_length=20, primary_key=True)
    version = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"{self.kind} {self.version}"
