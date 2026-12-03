"""Production configuration that is chosen from environment variables."""

from config.storage import storages_setting


def fake_env(values: dict[str, str]):
    """Stands in for python-decouple's `config(name, default=...)`."""

    def env(name, default=None):
        return values.get(name, default)

    return env


def test_uploads_use_local_disk_without_r2():
    storages = storages_setting(fake_env({}))
    assert storages["default"]["BACKEND"] == "django.core.files.storage.FileSystemStorage"
    assert "whitenoise" in storages["staticfiles"]["BACKEND"]


def test_uploads_go_to_r2_when_configured():
    storages = storages_setting(fake_env({
        "R2_BUCKET": "quill-media",
        "R2_ENDPOINT_URL": "https://abc123.r2.cloudflarestorage.com",
        "R2_ACCESS_KEY_ID": "key",
        "R2_SECRET_ACCESS_KEY": "secret",
        "R2_PUBLIC_DOMAIN": "pub-example.r2.dev",
    }))

    default = storages["default"]
    assert default["BACKEND"] == "storages.backends.s3.S3Storage"
    options = default["OPTIONS"]
    assert options["bucket_name"] == "quill-media"
    assert options["endpoint_url"] == "https://abc123.r2.cloudflarestorage.com"
    assert options["custom_domain"] == "pub-example.r2.dev"
    assert options["querystring_auth"] is False  # plain public image URLs


def test_r2_storage_builds_public_https_urls():
    from storages.backends.s3 import S3Storage

    storage = S3Storage(**storages_setting(fake_env({
        "R2_BUCKET": "quill-media",
        "R2_ENDPOINT_URL": "https://abc123.r2.cloudflarestorage.com",
        "R2_ACCESS_KEY_ID": "key",
        "R2_SECRET_ACCESS_KEY": "secret",
        "R2_PUBLIC_DOMAIN": "pub-example.r2.dev",
    }))["default"]["OPTIONS"])

    assert storage.url("covers/2026/12/a.jpg") == "https://pub-example.r2.dev/covers/2026/12/a.jpg"
