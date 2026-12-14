from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import OrderViewSet, PublicOrderCreateView, SalesReportView

router = DefaultRouter()
router.register(r"orders", OrderViewSet, basename="order")

urlpatterns = [
    path("", include(router.urls)),
    path("public/orders/", PublicOrderCreateView.as_view(), name="public-order-create"),
    path("reports/sales/", SalesReportView.as_view(), name="sales-report"),
]
