"""Where files live: the local disk in development, Cloudflare R2 in production."""

from collections.abc import Callable


def storages_setting(env: Callable[..., str]) -> dict:
    """
    Build Django's STORAGES setting from environment variables.

    `env` is python-decouple's `config` (or any `env(name, default=...)` callable),
    which keeps this testable without touching the real environment.

    * Static files (admin, Swagger UI) are always served by WhiteNoise, which
      fingerprints and compresses them so browsers can cache them forever.
    * Uploads (post covers, avatars) go to Cloudflare R2 when `R2_BUCKET` is set.
      R2 speaks the S3 API, so django-storages' S3 backend works unchanged.
      Render's free servers have a throwaway disk, so uploads can't live there.
    """
    static = {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"}
    bucket = env("R2_BUCKET", default="")

    if not bucket:
        return {
            "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
            "staticfiles": static,
        }

    return {
        "default": {
            "BACKEND": "storages.backends.s3.S3Storage",
            "OPTIONS": {
                "bucket_name": bucket,
                "endpoint_url": env("R2_ENDPOINT_URL"),
                "access_key": env("R2_ACCESS_KEY_ID"),
                "secret_key": env("R2_SECRET_ACCESS_KEY"),
                "region_name": "auto",
                "signature_version": "s3v4",
                # Public bucket URL (e.g. pub-xxxx.r2.dev): plain, cacheable image links.
                "custom_domain": env("R2_PUBLIC_DOMAIN"),
                "url_protocol": "https:",
                "querystring_auth": False,
                "file_overwrite": False,  # two "photo.jpg" uploads get different names
                "default_acl": None,  # R2 has no per-object ACLs
            },
        },
        "staticfiles": static,
    }
