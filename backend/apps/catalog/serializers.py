from rest_framework import serializers

from .models import Product, ProductImage


class ProductImageSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ["id", "site", "product", "file", "media_url", "url", "sort_order"]
        read_only_fields = ["id"]

    def get_url(self, obj):
        request = self.context.get("request")
        if obj.file:
            return request.build_absolute_uri(obj.file.url) if request else obj.file.url
        return obj.media_url


class ProductSerializer(serializers.ModelSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    stock_status = serializers.CharField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id", "site", "sku", "name", "slug", "description", "price_minor", "currency",
            "status", "stock_quantity", "stock_status", "created_at", "updated_at", "images",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]
