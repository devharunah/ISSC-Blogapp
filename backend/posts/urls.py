from rest_framework.routers import DefaultRouter

from .views import AuthorViewSet, PostViewSet

# A router generates the list/detail URLs (and @action URLs) for each ViewSet.
router = DefaultRouter()
router.register("posts", PostViewSet, basename="post")
router.register("authors", AuthorViewSet, basename="author")

urlpatterns = router.urls
