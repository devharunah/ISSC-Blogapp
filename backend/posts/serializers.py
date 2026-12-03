from django.contrib.auth import get_user_model
from rest_framework import serializers

from config.images import ImageFieldsMixin

from .models import Post

User = get_user_model()


class AuthorSerializer(serializers.ModelSerializer):
    """Author info embedded in every post (no email – keep it private)."""

    class Meta:
        model = User
        fields = ["id", "username", "full_name", "avatar"]


class AuthorStatsSerializer(AuthorSerializer):
    """Author plus their number of published posts (comes from an annotation)."""

    published_post_count = serializers.IntegerField(read_only=True)

    class Meta(AuthorSerializer.Meta):
        fields = AuthorSerializer.Meta.fields + ["published_post_count"]


class PostSerializer(ImageFieldsMixin, serializers.ModelSerializer):
    author = AuthorSerializer(read_only=True)
    image_fields = ("cover_image",)

    class Meta:
        model = Post
        fields = [
            "id", "title", "content", "cover_image", "status", "author",
            "created_at", "updated_at", "published_at",
        ]
        read_only_fields = ["id", "author", "created_at", "updated_at", "published_at"]
        # Optional. Upload with multipart/form-data; send null (JSON) to remove it.
        # (Built from the model field, so the size/format validators apply.)
        extra_kwargs = {"cover_image": {"allow_null": True}}
