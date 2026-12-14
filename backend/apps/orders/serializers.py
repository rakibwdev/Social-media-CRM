from rest_framework import serializers

from .models import Order, OrderItem, OrderStatusHistory


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            "id", "site", "order", "product", "product_name_snapshot", "sku_snapshot",
            "unit_price_minor", "quantity", "line_total_minor",
        ]
        read_only_fields = ["id", "site", "order", "product_name_snapshot", "sku_snapshot", "unit_price_minor", "line_total_minor"]


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.CharField(source="changed_by.name", read_only=True)

    class Meta:
        model = OrderStatusHistory
        fields = ["id", "site", "order", "old_status", "new_status", "changed_by", "changed_by_name", "created_at"]
        read_only_fields = ["id", "created_at"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_history = OrderStatusHistorySerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "site", "order_number", "status", "customer_name", "phone", "email",
            "delivery_address_json", "subtotal_minor", "delivery_minor", "total_minor",
            "currency", "created_at", "updated_at", "items", "status_history",
        ]
        read_only_fields = ["id", "order_number", "subtotal_minor", "total_minor", "created_at", "updated_at"]


class PublicOrderItemInputSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1)


class PublicOrderCreateSerializer(serializers.Serializer):
    site_id = serializers.IntegerField()
    customer_name = serializers.CharField(max_length=255)
    phone = serializers.CharField(max_length=50)
    email = serializers.EmailField(required=False, allow_blank=True)
    delivery_address_json = serializers.JSONField()
    currency = serializers.CharField(max_length=10, default="BDT")
    delivery_minor = serializers.IntegerField(min_value=0, default=0)
    items = PublicOrderItemInputSerializer(many=True)

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError("At least one item is required.")
        return value
