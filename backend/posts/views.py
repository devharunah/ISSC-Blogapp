from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.response import Response

from .filters import PostFilter
from .models import Post
from .permissions import IsAuthorOrReadOnly
from .serializers import AuthorStatsSerializer, PostSerializer

User = get_user_model()


class PostViewSet(viewsets.ModelViewSet):
    """
    /api/posts/                 GET  public feed of published posts (search, filter, sort, paginate)
                                POST create a post (auth)
    /api/posts/{id}/            GET  read one post; PATCH/PUT/DELETE (author only)
    /api/posts/{id}/publish/    POST publish (author only)
    /api/posts/{id}/unpublish/  POST back to draft (author only)
    /api/posts/mine/            GET  the logged-in user's posts, drafts included
    """

    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsAuthorOrReadOnly]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_class = PostFilter
    search_fields = ["title", "content"]  # ?search=django -> case-insensitive LIKE on title OR content
    ordering_fields = ["published_at", "created_at", "updated_at", "title"]

    @property
    def ordering(self):
        """Default sort when no ?ordering= is given (read by OrderingFilter)."""
        if self.action == "mine":
            # Drafts have no published_at, so sort "my posts" by creation date.
            return ["-created_at"]
        return ["-published_at", "-created_at"]  # public feed: newest published first

    def get_queryset(self):
        posts = Post.objects.with_author()
        if self.action == "list":
            return posts.published()
        if self.action == "mine":
            return posts.filter(author=self.request.user)
        # Detail routes: published posts + the user's own drafts. Someone
        # else's draft is simply "not found" (404), so it isn't leaked.
        return posts.visible_to(self.request.user)

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)

    @extend_schema(request=None)
    @action(detail=True, methods=["post"])
    def publish(self, request, pk=None):
        post = self.get_object()  # runs IsAuthorOrReadOnly
        post.publish()
        return Response(self.get_serializer(post).data)

    @extend_schema(request=None)
    @action(detail=True, methods=["post"])
    def unpublish(self, request, pk=None):
        post = self.get_object()
        post.unpublish()
        return Response(self.get_serializer(post).data)

    @action(detail=False, methods=["get"], permission_classes=[permissions.IsAuthenticated])
    def mine(self, request):
        # Re-use the standard list behaviour (filters, ordering, pagination)
        # on top of the "mine" queryset from get_queryset().
        return self.list(request)


class AuthorViewSet(viewsets.ReadOnlyModelViewSet):
    """
    /api/authors/      GET  authors with their published post counts
    /api/authors/top/  GET  top five authors by published post count
    """

    serializer_class = AuthorStatsSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None  # small list, used to populate the author filter

    def get_queryset(self):
        # One SQL query: GROUP BY user with a filtered COUNT of their posts.
        return (
            User.objects.annotate(
                published_post_count=Count("posts", filter=Q(posts__status=Post.Status.PUBLISHED))
            )
            .filter(published_post_count__gt=0)
            .order_by("-published_post_count", "username")
        )

    @action(detail=False, methods=["get"])
    def top(self, request):
        top_five = self.get_queryset()[:5]  # SQL LIMIT 5
        return Response(self.get_serializer(top_five, many=True).data)
