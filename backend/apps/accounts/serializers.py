from django.db.models import Q
from rest_framework import serializers

from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "name", "phone", "status", "created_at", "is_superuser"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True, default="")

    class Meta:
        model = User
        fields = ["id", "username", "email", "name", "phone", "password"]

    def create(self, validated_data):
        password = validated_data.pop("password")
        return User.objects.create_user(password=password, **validated_data)


class MeUpdateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6, required=False)
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "name", "phone", "password"]
        extra_kwargs = {
            "username": {"required": False, "allow_null": True},
            "email": {"required": False},
            "name": {"required": False},
        }

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        instance = super().update(instance, validated_data)
        if password:
            instance.set_password(password)
            instance.save(update_fields=["password"])
        return instance


class LoginSerializer(serializers.Serializer):
    # Accept any of these keys: {"login": ...}, {"username": ...} or the
    # legacy {"email": ...}. The value may be a username (User ID) or an email.
    login = serializers.CharField(required=False, allow_blank=True)
    username = serializers.CharField(required=False, allow_blank=True)
    email = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        identifier = (attrs.get("login") or attrs.get("username") or attrs.get("email") or "").strip()
        if not identifier:
            raise serializers.ValidationError("Username or email is required")
        user = (
            User.objects.filter(Q(email__iexact=identifier) | Q(username__iexact=identifier))
            .first()
        )
        if not user or not user.check_password(attrs["password"]):
            raise serializers.ValidationError("Invalid credentials")
        if user.status != "active":
            raise serializers.ValidationError("User is inactive")
        attrs["user"] = user
        attrs["identifier"] = identifier
        return attrs
