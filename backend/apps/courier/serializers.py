from rest_framework import serializers

from .models import CourierIntegration, Shipment


class CourierIntegrationSerializer(serializers.ModelSerializer):
    class Meta:
        model = CourierIntegration
        fields = ["id", "site", "provider", "credentials_secret_ref", "settings_json", "status", "updated_at"]
        read_only_fields = ["id", "updated_at"]


class ShipmentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source="order.order_number", read_only=True)

    class Meta:
        model = Shipment
        fields = [
            "id", "site", "order", "order_number", "provider", "tracking_number",
            "status", "provider_reference", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]
