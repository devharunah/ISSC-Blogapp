from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models.functions import Lower

from config.images import IMAGE_VALIDATORS


class User(AbstractUser):
    """
    Custom user model.

    Extends Django's built-in AbstractUser, which already provides:
    `username` (unique), `password` (stored hashed), `is_active`, `date_joined`…
    We add a required `full_name`, make `email` unique, and keep our own
    created/updated timestamps as required by the spec.
    """

    full_name = models.CharField(max_length=150)
    email = models.EmailField(unique=True)
    avatar = models.ImageField(upload_to="avatars/", blank=True, validators=IMAGE_VALIDATORS)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Fields prompted for by `createsuperuser` (besides username & password).
    REQUIRED_FIELDS = ["email", "full_name"]

    class Meta:
        ordering = ["username"]
        constraints = [
            # Database-level guarantee that "Amina"/"amina" can't both exist,
            # even if two sign-ups race past the serializer check.
            models.UniqueConstraint(Lower("username"), name="user_username_ci_unique"),
            models.UniqueConstraint(Lower("email"), name="user_email_ci_unique"),
        ]

    def __str__(self) -> str:
        return self.username
