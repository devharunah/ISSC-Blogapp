from django.db import connection
from django.db.utils import DatabaseError
from django.http import JsonResponse
from django.urls import reverse


def api_root(request):
    """Landing page for http://localhost:8000/ — points to the useful URLs."""
    return JsonResponse(
        {
            "name": "Quill API",
            "health": request.build_absolute_uri(reverse("health")),
            "docs": request.build_absolute_uri(reverse("swagger-ui")),
            "api": request.build_absolute_uri("/api/"),
            "admin": request.build_absolute_uri("/admin/"),
        }
    )


def health(request):
    """Liveness + database check. 200 when everything works, 503 when the DB is unreachable."""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        database = "ok"
    except DatabaseError:
        database = "unavailable"

    healthy = database == "ok"
    return JsonResponse(
        {"status": "ok" if healthy else "error", "database": database, "engine": connection.vendor},
        status=200 if healthy else 503,
    )
