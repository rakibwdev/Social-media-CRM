from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import CourierIntegrationViewSet, ShipmentViewSet

router = DefaultRouter()
router.register(r"courier-integrations", CourierIntegrationViewSet, basename="courier-integration")
router.register(r"shipments", ShipmentViewSet, basename="shipment")

urlpatterns = [path("", include(router.urls))]
