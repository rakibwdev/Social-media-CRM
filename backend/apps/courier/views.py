import uuid

from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.sites.views import SiteScopedMixin

from .models import CourierIntegration, Shipment
from .serializers import CourierIntegrationSerializer, ShipmentSerializer


class CourierIntegrationViewSet(SiteScopedMixin, viewsets.ModelViewSet):
    serializer_class = CourierIntegrationSerializer
    queryset = CourierIntegration.objects.all().order_by("-updated_at")
    permission_classes = [permissions.IsAuthenticated]


class ShipmentViewSet(SiteScopedMixin, viewsets.ModelViewSet):
    serializer_class = ShipmentSerializer
    queryset = Shipment.objects.select_related("order").all().order_by("-created_at")
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=["post"], url_path="create-request")
    def create_request(self, request):
        """
        Create a shipment request for an order.
        This stores the shipment record locally. Real courier API calls can be plugged in per provider.
        """
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        shipment = serializer.save()
        # Stub: mark as created and generate a tracking number if not provided
        if not shipment.tracking_number:
            shipment.tracking_number = f"{shipment.provider.upper()}-{uuid.uuid4().hex[:10].upper()}"
        if shipment.status == "pending":
            shipment.status = "created"
        shipment.provider_reference = shipment.provider_reference or f"LOCAL-{shipment.id}"
        shipment.save()
        return Response(ShipmentSerializer(shipment).data, status=status.HTTP_201_CREATED)
