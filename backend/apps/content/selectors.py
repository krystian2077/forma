from typing import Any

from apps.content.models import ContentItem, ContentMeta, Exercise, Program

KINDS: dict[str, type[ContentItem]] = {"exercises": Exercise, "programs": Program}


def versions() -> dict[str, int]:
    stored = dict(ContentMeta.objects.values_list("kind", "version"))
    return {kind: stored.get(kind, 0) for kind in KINDS}


def published_exercises() -> dict[str, Any]:
    return dict(Exercise.objects.filter(is_retired=False).values_list("key", "data"))


def changed_since(kind: str, since_version: int) -> dict[str, Any]:
    # The version is read first: items of an import in progress come again next time.
    version = versions()[kind]
    items = KINDS[kind]._default_manager.filter(
        content_version__gt=since_version, content_version__lte=version
    )
    return {
        "version": version,
        "items": [
            {"id": item.pk, "is_retired": item.is_retired, "data": item.data}
            for item in items.order_by("key")
        ],
    }
