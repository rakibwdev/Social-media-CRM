from rest_framework import serializers

from .models import Domain, Page, Site, SiteMembership


class SiteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Site
        fields = ["id", "name", "slug", "status", "created_by", "created_at"]
        read_only_fields = ["id", "created_by", "created_at"]


class SiteMembershipSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_name = serializers.CharField(source="user.name", read_only=True)

    class Meta:
        model = SiteMembership
        fields = ["id", "site", "user", "user_email", "user_name", "role", "created_at"]
        read_only_fields = ["id", "created_at"]


class DomainSerializer(serializers.ModelSerializer):
    class Meta:
        model = Domain
        fields = ["id", "site", "hostname", "is_primary", "verification_status", "created_at"]
        read_only_fields = ["id", "created_at", "verification_status"]


class PageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Page
        fields = ["id", "site", "slug", "title", "content_json", "status", "updated_at"]
        read_only_fields = ["id", "updated_at"]
