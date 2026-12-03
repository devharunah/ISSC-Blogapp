"""Shared handling for uploaded images (post covers and user avatars)."""

from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"]

# Demo images copied in by `manage.py seed` live here and are shared by many
# rows, so they must never be deleted when one row changes its image.
SEED_MEDIA_PREFIX = "seed/"


def validate_image_size(file) -> None:
    if file.size > MAX_IMAGE_BYTES:
        raise ValidationError("Image must be 5 MB or smaller.", code="file_too_large")


# ImageField already checks the bytes are a real image (via Pillow); this
# narrows the formats to the ones every browser can display.
validate_image_extension = FileExtensionValidator(ALLOWED_IMAGE_EXTENSIONS)

IMAGE_VALIDATORS = [validate_image_extension, validate_image_size]


class ImageFieldsMixin:
    """
    For ModelSerializers with image fields listed in `image_fields`:

    * sending `null` removes the image (stored as "" – the column is NOT NULL);
    * a replaced or removed upload is deleted from storage, so files don't pile up.
    """

    image_fields: tuple[str, ...] = ()

    def update(self, instance, validated_data):
        old_names = {}
        for field in self.image_fields:
            if field in validated_data:
                old_names[field] = getattr(instance, field).name
                if validated_data[field] is None:
                    validated_data[field] = ""

        instance = super().update(instance, validated_data)

        for field, old_name in old_names.items():
            stored = getattr(instance, field)
            if old_name and old_name != stored.name and not old_name.startswith(SEED_MEDIA_PREFIX):
                stored.storage.delete(old_name)
        return instance
