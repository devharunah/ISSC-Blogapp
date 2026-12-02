from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.validators import UniqueValidator

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Public/own profile representation. Used by GET/PATCH /auth/me/."""

    email = serializers.EmailField(
        validators=[UniqueValidator(User.objects.all(), lookup="iexact",
                                    message="This email is already registered.")]
    )

    class Meta:
        model = User
        fields = ["id", "full_name", "username", "email", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]


class RegisterSerializer(serializers.ModelSerializer):
    """Validates sign-up data and creates a user with a hashed password."""

    email = serializers.EmailField(
        validators=[UniqueValidator(User.objects.all(), lookup="iexact",
                                    message="This email is already registered.")]
    )
    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    confirm_password = serializers.CharField(write_only=True, style={"input_type": "password"})

    class Meta:
        model = User
        fields = ["id", "full_name", "username", "email", "password", "confirm_password"]
        extra_kwargs = {"full_name": {"required": True, "allow_blank": False}}

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})

        # Run Django's password validators (length, common passwords, etc.).
        candidate = User(username=attrs["username"], email=attrs["email"],
                         full_name=attrs["full_name"])
        validate_password(attrs["password"], user=candidate)
        return attrs

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        # create_user() hashes the password via set_password().
        return User.objects.create_user(**validated_data)


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()
