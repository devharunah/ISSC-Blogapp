from datetime import timedelta

import pytest
from django.urls import reverse
from django.utils import timezone

from posts.models import Post

from .factories import PostFactory, UserFactory

pytestmark = pytest.mark.django_db

LIST_URL = reverse("post-list")
MINE_URL = reverse("post-mine")


def detail_url(post):
    return reverse("post-detail", args=[post.id])


def titles(response):
    return [p["title"] for p in response.data["results"]]


class TestPublicFeed:
    def test_lists_only_published_posts_with_author_details(self, api_client):
        published = PostFactory()
        PostFactory(status=Post.Status.DRAFT)

        response = api_client.get(LIST_URL)

        assert response.status_code == 200
        assert response.data["count"] == 1
        result = response.data["results"][0]
        assert result["id"] == published.id
        assert result["author"] == {
            "id": published.author.id,
            "username": published.author.username,
            "full_name": published.author.full_name,
            "avatar": None,  # no email or other private fields
        }

    def test_feed_uses_constant_number_of_queries(self, api_client, django_assert_num_queries):
        # No N+1: author is JOINed, so 1 COUNT query + 1 SELECT, however many posts.
        PostFactory.create_batch(8)
        with django_assert_num_queries(2):
            api_client.get(LIST_URL)

    def test_search_matches_title_or_content(self, api_client):
        PostFactory(title="Learning Django", content="...")
        PostFactory(title="Other", content="I love django a lot")
        PostFactory(title="Unrelated", content="Nothing here")

        response = api_client.get(LIST_URL, {"search": "DJANGO"})
        assert sorted(titles(response)) == ["Learning Django", "Other"]

    def test_filter_by_author(self, api_client):
        alice = UserFactory(username="alice")
        PostFactory(author=alice, title="By Alice")
        PostFactory(title="By someone else")

        response = api_client.get(LIST_URL, {"author": "alice"})
        assert titles(response) == ["By Alice"]

    def test_sort_newest_and_oldest(self, api_client):
        now = timezone.now()
        PostFactory(title="old", published_at=now - timedelta(days=5))
        PostFactory(title="new", published_at=now)

        assert titles(api_client.get(LIST_URL)) == ["new", "old"]  # default newest first
        assert titles(api_client.get(LIST_URL, {"ordering": "published_at"})) == ["old", "new"]

    def test_pagination(self, api_client):
        PostFactory.create_batch(12)

        first = api_client.get(LIST_URL)
        second = api_client.get(LIST_URL, {"page": 2})

        assert first.data["count"] == 12
        assert first.data["total_pages"] == 2
        assert len(first.data["results"]) == 10
        assert len(second.data["results"]) == 2

    def test_date_range_filter(self, api_client):
        now = timezone.now()
        PostFactory(title="too old", published_at=now - timedelta(days=30))
        PostFactory(title="in range", published_at=now - timedelta(days=10))
        PostFactory(title="too new", published_at=now)

        response = api_client.get(LIST_URL, {
            "published_after": (now - timedelta(days=15)).date().isoformat(),
            "published_before": (now - timedelta(days=5)).date().isoformat(),
        })
        assert titles(response) == ["in range"]


class TestPostDetail:
    def test_anyone_can_read_a_published_post(self, api_client):
        post = PostFactory()
        assert api_client.get(detail_url(post)).status_code == 200

    def test_drafts_are_hidden_from_other_users(self, auth_client):
        draft = PostFactory(status=Post.Status.DRAFT)
        assert auth_client.get(detail_url(draft)).status_code == 404

    def test_author_can_read_own_draft(self, auth_client, user):
        draft = PostFactory(author=user, status=Post.Status.DRAFT)
        assert auth_client.get(detail_url(draft)).status_code == 200


class TestPostManagement:
    def test_create_requires_authentication(self, api_client):
        response = api_client.post(LIST_URL, {"title": "x", "content": "y"})
        assert response.status_code == 401

    def test_create_draft_by_default(self, auth_client, user):
        response = auth_client.post(LIST_URL, {"title": "Hello", "content": "World"})

        assert response.status_code == 201
        assert response.data["status"] == "draft"
        assert response.data["published_at"] is None
        assert response.data["author"]["id"] == user.id

    def test_create_published_sets_published_at(self, auth_client):
        response = auth_client.post(LIST_URL, {"title": "Hi", "content": "There", "status": "published"})
        assert response.data["published_at"] is not None

    @pytest.mark.parametrize("field", ["title", "content"])
    def test_title_and_content_are_required(self, auth_client, field):
        data = {"title": "T", "content": "C", field: "   "}
        response = auth_client.post(LIST_URL, data)
        assert response.status_code == 400
        assert field in response.data

    def test_author_can_edit(self, auth_client, user):
        post = PostFactory(author=user)
        response = auth_client.patch(detail_url(post), {"title": "Updated"})
        assert response.status_code == 200
        assert response.data["title"] == "Updated"

    def test_other_users_cannot_edit_or_delete(self, auth_client):
        post = PostFactory()  # published, owned by someone else
        assert auth_client.patch(detail_url(post), {"title": "Hacked"}).status_code == 403
        assert auth_client.delete(detail_url(post)).status_code == 403

    def test_author_can_delete(self, auth_client, user):
        post = PostFactory(author=user)
        assert auth_client.delete(detail_url(post)).status_code == 204
        assert not Post.objects.filter(id=post.id).exists()

    def test_publish_and_unpublish(self, auth_client, user):
        post = PostFactory(author=user, status=Post.Status.DRAFT)

        response = auth_client.post(reverse("post-publish", args=[post.id]))
        assert response.data["status"] == "published"
        assert response.data["published_at"] is not None

        response = auth_client.post(reverse("post-unpublish", args=[post.id]))
        assert response.data["status"] == "draft"
        assert response.data["published_at"] is None

    def test_cannot_publish_someone_elses_draft(self, auth_client):
        draft = PostFactory(status=Post.Status.DRAFT)
        response = auth_client.post(reverse("post-publish", args=[draft.id]))
        assert response.status_code == 404


class TestMyPosts:
    def test_requires_authentication(self, api_client):
        assert api_client.get(MINE_URL).status_code == 401

    def test_returns_only_my_posts_including_drafts(self, auth_client, user):
        PostFactory(author=user, title="mine published")
        PostFactory(author=user, title="mine draft", status=Post.Status.DRAFT)
        PostFactory(title="not mine")

        response = auth_client.get(MINE_URL)
        assert sorted(titles(response)) == ["mine draft", "mine published"]

    def test_default_order_is_newest_created_first(self, auth_client, user):
        PostFactory(author=user, title="older published")
        PostFactory(author=user, title="newer draft", status=Post.Status.DRAFT)

        assert titles(auth_client.get(MINE_URL)) == ["newer draft", "older published"]

    def test_filter_by_status(self, auth_client, user):
        PostFactory(author=user, title="pub")
        PostFactory(author=user, title="draft", status=Post.Status.DRAFT)

        assert titles(auth_client.get(MINE_URL, {"status": "draft"})) == ["draft"]
        assert titles(auth_client.get(MINE_URL, {"status": "published"})) == ["pub"]


class TestAuthors:
    def test_authors_with_published_post_counts(self, api_client):
        alice, bob = UserFactory(username="alice"), UserFactory(username="bob")
        PostFactory.create_batch(2, author=alice)
        PostFactory(author=alice, status=Post.Status.DRAFT)  # drafts don't count
        PostFactory(author=bob)
        UserFactory(username="nobody")  # no published posts -> excluded

        response = api_client.get(reverse("author-list"))

        counts = {a["username"]: a["published_post_count"] for a in response.data}
        assert counts == {"alice": 2, "bob": 1}

    def test_top_five_authors_ordered_by_count(self, api_client, django_assert_num_queries):
        for count in range(1, 8):  # 7 authors with 1..7 published posts
            PostFactory.create_batch(count, author=UserFactory(username=f"author{count}"))

        with django_assert_num_queries(1):  # single aggregate query
            response = api_client.get(reverse("author-top"))

        assert [a["username"] for a in response.data] == [f"author{n}" for n in (7, 6, 5, 4, 3)]
        assert response.data[0]["published_post_count"] == 7
