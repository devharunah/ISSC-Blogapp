import django_filters

from .models import Post


class PostFilter(django_filters.FilterSet):
    """
    Query-string filters for post lists:
      ?author=<username>          relationship filtering (JOIN on users)
      ?status=draft|published     conditional filtering (used by "My posts")
      ?published_after=YYYY-MM-DD date range (inclusive)
      ?published_before=YYYY-MM-DD
    Free-text search (?search=) and ordering (?ordering=) are handled by DRF's
    SearchFilter / OrderingFilter configured on the view.
    """

    author = django_filters.CharFilter(field_name="author__username", lookup_expr="iexact")
    status = django_filters.ChoiceFilter(choices=Post.Status.choices)
    published_after = django_filters.DateFilter(field_name="published_at", lookup_expr="date__gte")
    published_before = django_filters.DateFilter(field_name="published_at", lookup_expr="date__lte")

    class Meta:
        model = Post
        fields = ["author", "status", "published_after", "published_before"]
