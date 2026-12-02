from django.contrib import admin

from .models import Post


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ["title", "author", "status", "published_at", "created_at"]
    list_filter = ["status"]
    search_fields = ["title", "content", "author__username"]
    list_select_related = ["author"]
