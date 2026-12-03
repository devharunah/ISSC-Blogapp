import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse

from .factories import PASSWORD, UserFactory

User = get_user_model()
pytestmark = pytest.mark.django_db

VALID_REGISTRATION = {
    "full_name": "Jane Doe",
    "username": "jane",
    "email": "jane@example.com",
    "password": "Str0ng-Passw0rd!",
    "confirm_password": "Str0ng-Passw0rd!",
}


class TestRegister:
    url = reverse("register")

    def test_creates_user_with_hashed_password_and_returns_tokens(self, api_client):
        response = api_client.post(self.url, VALID_REGISTRATION)

        assert response.status_code == 201
        assert {"access", "refresh", "user"} <= response.data.keys()
        assert "password" not in response.data["user"]
        user = User.objects.get(username="jane")
        assert user.password != VALID_REGISTRATION["password"]  # stored hashed
        assert user.check_password(VALID_REGISTRATION["password"])

    def test_rejects_mismatched_passwords(self, api_client):
        data = {**VALID_REGISTRATION, "confirm_password": "something-else"}
        response = api_client.post(self.url, data)
        assert response.status_code == 400
        assert "confirm_password" in response.data

    @pytest.mark.parametrize("field", ["full_name", "username", "email", "password", "confirm_password"])
    def test_requires_every_field(self, api_client, field):
        data = {k: v for k, v in VALID_REGISTRATION.items() if k != field}
        response = api_client.post(self.url, data)
        assert response.status_code == 400
        assert field in response.data

    def test_rejects_duplicate_email_case_insensitively(self, api_client):
        UserFactory(email="jane@example.com")
        response = api_client.post(self.url, {**VALID_REGISTRATION, "email": "JANE@example.com"})
        assert response.status_code == 400
        assert "email" in response.data

    def test_rejects_duplicate_username(self, api_client):
        UserFactory(username="jane")
        response = api_client.post(self.url, VALID_REGISTRATION)
        assert response.status_code == 400
        assert "username" in response.data

    def test_rejects_duplicate_username_case_insensitively(self, api_client):
        UserFactory(username="Jane")
        response = api_client.post(self.url, VALID_REGISTRATION)  # "jane"
        assert response.status_code == 400
        assert "username" in response.data

    def test_rejects_weak_password_under_password_field(self, api_client):
        data = {**VALID_REGISTRATION, "password": "123", "confirm_password": "123"}
        response = api_client.post(self.url, data)
        assert response.status_code == 400
        assert "password" in response.data

    def test_database_enforces_case_insensitive_email(self):
        from django.db import IntegrityError, transaction

        UserFactory(email="dup@example.com")
        with pytest.raises(IntegrityError), transaction.atomic():
            UserFactory(email="DUP@example.com")


class TestLoginLogout:
    def test_login_with_username_or_email(self, api_client):
        user = UserFactory()
        for identifier in (user.username, user.email):
            response = api_client.post(reverse("login"), {"username": identifier, "password": PASSWORD})
            assert response.status_code == 200, identifier
            assert {"access", "refresh"} <= response.data.keys()

    def test_login_with_wrong_password_fails(self, api_client):
        user = UserFactory()
        response = api_client.post(reverse("login"), {"username": user.username, "password": "nope"})
        assert response.status_code == 401

    def test_logout_blacklists_refresh_token(self, api_client):
        user = UserFactory()
        tokens = api_client.post(reverse("login"), {"username": user.username, "password": PASSWORD}).data
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")

        response = api_client.post(reverse("logout"), {"refresh": tokens["refresh"]})
        assert response.status_code == 205

        # The refresh token can no longer be used to get new access tokens.
        response = api_client.post(reverse("token-refresh"), {"refresh": tokens["refresh"]})
        assert response.status_code == 401

    def test_cannot_logout_someone_elses_session(self, api_client):
        victim = UserFactory()
        victim_refresh = api_client.post(
            reverse("login"), {"username": victim.username, "password": PASSWORD}
        ).data["refresh"]
        api_client.force_authenticate(user=UserFactory())

        response = api_client.post(reverse("logout"), {"refresh": victim_refresh})

        assert response.status_code == 403
        # The victim's token still works.
        api_client.force_authenticate(user=None)
        assert api_client.post(reverse("token-refresh"), {"refresh": victim_refresh}).status_code == 200

    def test_refresh_for_deleted_user_returns_401_not_500(self, api_client):
        user = UserFactory()
        refresh = api_client.post(
            reverse("login"), {"username": user.username, "password": PASSWORD}
        ).data["refresh"]
        user.delete()

        response = api_client.post(reverse("token-refresh"), {"refresh": refresh})

        assert response.status_code == 401

    def test_logout_requires_authentication(self, api_client):
        response = api_client.post(reverse("logout"), {"refresh": "whatever"})
        assert response.status_code == 401


class TestMe:
    url = reverse("me")

    def test_requires_authentication(self, api_client):
        assert api_client.get(self.url).status_code == 401

    def test_returns_current_user(self, auth_client, user):
        response = auth_client.get(self.url)
        assert response.status_code == 200
        assert response.data["username"] == user.username
        assert response.data["email"] == user.email

    def test_updates_profile(self, auth_client, user):
        response = auth_client.patch(self.url, {"full_name": "New Name"})
        assert response.status_code == 200
        user.refresh_from_db()
        assert user.full_name == "New Name"

    def test_cannot_take_someone_elses_email(self, auth_client):
        other = UserFactory()
        response = auth_client.patch(self.url, {"email": other.email})
        assert response.status_code == 400
