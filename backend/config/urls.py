from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from .views import api_root, health

urlpatterns = [
    path("", api_root, name="root"),
    path("api/health/", health, name="health"),
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("posts.urls")),
    # Auto-generated API documentation (OpenAPI 3)
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
]

# Serve uploaded images in development (in production a web server/CDN does this).
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
