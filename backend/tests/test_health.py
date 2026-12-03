import pytest
from django.urls import reverse


@pytest.mark.django_db
def test_health_reports_ok_with_database(client):
    response = client.get(reverse("health"))

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["database"] == "ok"


def test_root_lists_useful_links(client):
    response = client.get("/")

    assert response.status_code == 200
    assert {"health", "docs", "api", "admin"} <= response.json().keys()
