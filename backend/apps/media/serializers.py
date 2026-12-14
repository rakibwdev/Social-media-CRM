from rest_framework import serializers
from .models import MediaFile

class MediaFileSerializer(serializers.ModelSerializer):
    class Meta:
        model = MediaFile
        fields = ["id", "site", "img_url", "created_at"]
        read_only_fields = ["id", "created_at"]
