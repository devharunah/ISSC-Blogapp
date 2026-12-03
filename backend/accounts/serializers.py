from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.validators import UniqueValidator
from rest_framework_simplejwt.serializers import TokenRefreshSerializer

from config.images import ImageFieldsMixin

User = get_user_model()

# Case-insensitive uniqueness: "Amina" and "amina" are the same account.
# (Also enforced in the database by constraints on Lower(username) / Lower(email).)
unique_email = UniqueValidator(
    User.objects.all(), lookup="iexact", message="This email is already registered."
)
unique_username = UniqueValidator(
    User.objects.all(), lookup="iexact", message="This username is already taken."
)


class UserSerializer(ImageFieldsMixin, serializers.ModelSerializer):
    """Public/own profile representation. Used by GET/PATCH /auth/me/."""

    image_fields = ("avatar",)

    class Meta:
        model = User
        fields = ["id", "full_name", "username", "email", "avatar", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]
        extra_kwargs = {
            "email": {"validators": [unique_email]},
            "username": {"validators": [unique_username]},
            # Optional. Upload with multipart/form-data; send null (JSON) to remove it.
            "avatar": {"allow_null": True},
        }


class RegisterSerializer(serializers.ModelSerializer):
    """Validates sign-up data and creates a user with a hashed password."""

    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    confirm_password = serializers.CharField(write_only=True, style={"input_type": "password"})

    class Meta:
        model = User
        fields = ["id", "full_name", "username", "email", "password", "confirm_password"]
        extra_kwargs = {
            "full_name": {"required": True, "allow_blank": False},
            "email": {"required": True, "validators": [unique_email]},
            "username": {"validators": [unique_username]},
        }

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})

        # Run Django's password validators (length, common passwords, etc.) and
        # report their messages under the `password` field.
        candidate = User(username=attrs["username"], email=attrs["email"], full_name=attrs["full_name"])
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)}) from error
        return attrs

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        # create_user() hashes the password via set_password().
        return User.objects.create_user(**validated_data)


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()


class SafeTokenRefreshSerializer(TokenRefreshSerializer):
    """simplejwt's refresh serializer crashes (500) if the token's user was deleted.
    Answer 401 instead, so the client simply logs out."""

    def validate(self, attrs):
        try:
            return super().validate(attrs)
        except User.DoesNotExist as error:
            raise AuthenticationFailed(
                self.error_messages["no_active_account"], "no_active_account"
            ) from error
