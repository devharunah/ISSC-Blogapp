from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone

from config.images import IMAGE_VALIDATORS


class PostQuerySet(models.QuerySet):
    """Reusable, chainable query building blocks, e.g. Post.objects.published().with_author()."""

    def published(self):
        return self.filter(status=Post.Status.PUBLISHED)

    def with_author(self):
        # JOIN the author table in the same SQL query -> avoids the N+1 problem
        # when serializing author details for every post in a list.
        return self.select_related("author")

    def visible_to(self, user):
        """Published posts for everyone, plus the user's own drafts."""
        if user.is_authenticated:
            return self.filter(Q(status=Post.Status.PUBLISHED) | Q(author=user))
        return self.published()


class Post(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,  # deleting a user deletes their posts
        related_name="posts",  # user.posts.all()
    )
    title = models.CharField(max_length=200)
    content = models.TextField()
    # Optional; the file lives in MEDIA_ROOT and the DB stores its path.
    cover_image = models.ImageField(upload_to="covers/%Y/%m/", blank=True, validators=IMAGE_VALIDATORS)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.DRAFT)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    published_at = models.DateTimeField(null=True, blank=True)

    objects = PostQuerySet.as_manager()

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            # Public feed: WHERE status='published' ORDER BY published_at
            models.Index(fields=["status", "-published_at"], name="post_status_pub_idx"),
            # "My posts" filtered by status: WHERE author_id=? AND status=?
            models.Index(fields=["author", "status"], name="post_author_status_idx"),
        ]

    def __str__(self) -> str:
        return self.title

    def save(self, *args, **kwargs):
        # Single place that keeps `published_at` consistent with `status`,
        # no matter which code path (API, admin, seed) changes the post.
        if self.is_published and self.published_at is None:
            self.published_at = timezone.now()
        elif not self.is_published:
            self.published_at = None
        super().save(*args, **kwargs)

    @property
    def is_published(self) -> bool:
        return self.status == self.Status.PUBLISHED

    def publish(self):
        self.status = self.Status.PUBLISHED
        self.save()

    def unpublish(self):
        self.status = self.Status.DRAFT
        self.save()
