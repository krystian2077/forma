from typing import Any

from django.contrib import admin

from apps.content.models import ContentItem, ContentMeta, Exercise, Program


class ReadOnlyAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    """Content changes through files in the repository; an edit here would be overwritten."""

    def has_add_permission(self, *_args: Any) -> bool:
        return False

    def has_change_permission(self, *_args: Any) -> bool:
        return False

    def has_delete_permission(self, *_args: Any) -> bool:
        return False


@admin.register(Exercise, Program)
class ContentItemAdmin(ReadOnlyAdmin):
    list_display = ("key", "name", "content_version", "is_retired")
    list_filter = ("is_retired",)
    search_fields = ("key", "data__name_pl")

    @admin.display
    def name(self, item: ContentItem) -> str:
        return str(item.data.get("name_pl", ""))


admin.site.register(ContentMeta, ReadOnlyAdmin)
