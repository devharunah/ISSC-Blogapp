"""Post cover images, user avatars, and the demo images added by `manage.py seed`."""

from io import BytesIO, StringIO

import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from PIL import Image

from config import images
from posts.models import Post

from .factories import PostFactory, UserFactory

POSTS_URL = "/api/posts/"
ME_URL = "/api/auth/me/"


@pytest.fixture(autouse=True)
def media_root(settings, tmp_path):
    """Write uploads to a throwaway folder, never the real MEDIA_ROOT."""
    settings.MEDIA_ROOT = tmp_path
    return tmp_path


def image_upload(name="photo.png", fmt="PNG", size=(8, 8)) -> SimpleUploadedFile:
    buffer = BytesIO()
    Image.new("RGB", size, "teal").save(buffer, fmt)
    return SimpleUploadedFile(name, buffer.getvalue(), content_type=f"image/{fmt.lower()}")


@pytest.mark.django_db
class TestPostCoverImage:
    def test_create_with_cover_returns_absolute_url(self, auth_client, media_root):
        response = auth_client.post(
            POSTS_URL, {"title": "Hi", "content": "Body", "cover_image": image_upload()}, format="multipart"
        )
        assert response.status_code == 201
        url = response.data["cover_image"]
        assert url.startswith("http://testserver/media/covers/")
        stored = Post.objects.get().cover_image
        assert (media_root / stored.name).exists()

    def test_cover_is_optional(self, auth_client):
        response = auth_client.post(POSTS_URL, {"title": "Hi", "content": "Body"}, format="json")
        assert response.status_code == 201
        assert response.data["cover_image"] is None

    def test_replacing_a_cover_deletes_the_old_file(self, auth_client, media_root):
        data = {"title": "Hi", "content": "Body", "cover_image": image_upload("a.png")}
        created = auth_client.post(POSTS_URL, data, format="multipart")
        old_name = Post.objects.get().cover_image.name

        response = auth_client.patch(
            f"{POSTS_URL}{created.data['id']}/", {"cover_image": image_upload("b.png")}, format="multipart"
        )
        assert response.status_code == 200
        assert not (media_root / old_name).exists()
        assert (media_root / Post.objects.get().cover_image.name).exists()

    def test_sending_null_removes_the_cover(self, auth_client, media_root):
        created = auth_client.post(
            POSTS_URL, {"title": "Hi", "content": "Body", "cover_image": image_upload()}, format="multipart"
        )
        old_name = Post.objects.get().cover_image.name

        url = f"{POSTS_URL}{created.data['id']}/"
        response = auth_client.patch(url, {"cover_image": None}, format="json")
        assert response.status_code == 200
        assert response.data["cover_image"] is None
        assert Post.objects.get().cover_image.name == ""
        assert not (media_root / old_name).exists()

    def test_shared_seed_images_are_never_deleted(self, user, auth_client, media_root):
        (media_root / "seed").mkdir()
        (media_root / "seed" / "cover.jpg").write_bytes(b"shared")
        post = PostFactory(author=user, cover_image="seed/cover.jpg")

        auth_client.patch(f"{POSTS_URL}{post.id}/", {"cover_image": None}, format="json")
        assert (media_root / "seed" / "cover.jpg").exists()

    def test_rejects_files_that_are_not_images(self, auth_client):
        fake = SimpleUploadedFile("notes.png", b"definitely not an image", content_type="image/png")
        response = auth_client.post(
            POSTS_URL, {"title": "Hi", "content": "Body", "cover_image": fake}, format="multipart"
        )
        assert response.status_code == 400
        assert "cover_image" in response.data

    def test_rejects_unsupported_formats(self, auth_client):
        response = auth_client.post(
            POSTS_URL,
            {"title": "Hi", "content": "Body", "cover_image": image_upload("photo.gif", "GIF")},
            format="multipart",
        )
        assert response.status_code == 400
        assert "cover_image" in response.data

    def test_rejects_images_over_the_size_limit(self, auth_client, monkeypatch):
        # Shrink the limit rather than building a real 5 MB file in memory.
        monkeypatch.setattr(images, "MAX_IMAGE_BYTES", 10)
        response = auth_client.post(
            POSTS_URL, {"title": "Hi", "content": "Body", "cover_image": image_upload()}, format="multipart"
        )
        assert response.status_code == 400
        assert "5 MB or smaller" in str(response.data["cover_image"])

    def test_feed_includes_cover_and_author_avatar(self, api_client):
        author = UserFactory(avatar="avatars/me.jpg")
        PostFactory(author=author, cover_image="covers/a.jpg")

        result = api_client.get(POSTS_URL).data["results"][0]
        assert result["cover_image"] == "http://testserver/media/covers/a.jpg"
        assert result["author"]["avatar"] == "http://testserver/media/avatars/me.jpg"


@pytest.mark.django_db
class TestAvatar:
    def test_upload_avatar_on_profile(self, auth_client, user, media_root):
        response = auth_client.patch(ME_URL, {"avatar": image_upload()}, format="multipart")
        assert response.status_code == 200
        assert response.data["avatar"].startswith("http://testserver/media/avatars/")
        user.refresh_from_db()
        assert (media_root / user.avatar.name).exists()

    def test_remove_avatar(self, auth_client, user):
        auth_client.patch(ME_URL, {"avatar": image_upload()}, format="multipart")
        response = auth_client.patch(ME_URL, {"avatar": None}, format="json")
        assert response.data["avatar"] is None

    def test_register_response_has_avatar_field(self, api_client):
        response = api_client.post("/api/auth/register/", {
            "full_name": "New Person", "username": "newbie", "email": "new@example.com",
            "password": "S3cure-Pass!", "confirm_password": "S3cure-Pass!",
        }, format="json")
        assert response.status_code == 201
        assert response.data["user"]["avatar"] is None


@pytest.mark.django_db
class TestSeedImages:
    def test_seed_assigns_demo_avatars_and_covers(self, media_root):
        call_command("seed", stdout=StringIO())

        users = {u.username: u for u in get_user_model().objects.all()}
        assert users["amina"].avatar.name == "seed/avatars/amina.jpg"
        assert users["david"].avatar.name == ""  # no photo: the UI shows initials
        assert not Post.objects.filter(cover_image="").exists()
        # Each bundled photo is stored once, however many rows use it.
        assert len(list((media_root / "seed" / "covers").iterdir())) == 4

    def test_seed_backfills_images_on_an_existing_database(self, media_root):
        out = StringIO()
        call_command("seed", stdout=out)
        Post.objects.update(cover_image="")

        call_command("seed", stdout=out)
        assert not Post.objects.filter(cover_image="").exists()
