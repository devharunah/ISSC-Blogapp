from django.contrib.auth.models import AbstractUser
from django.db import models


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
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Fields prompted for by `createsuperuser` (besides username & password).
    REQUIRED_FIELDS = ["email", "full_name"]

    class Meta:
        ordering = ["username"]

    def __str__(self) -> str:
        return self.username
