from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import PaymentViewSet, PlanViewSet, SubscriptionViewSet

router = DefaultRouter()
router.register(r"plans", PlanViewSet, basename="plan")
router.register(r"subscriptions", SubscriptionViewSet, basename="subscription")
router.register(r"payments", PaymentViewSet, basename="payment")

urlpatterns = [path("", include(router.urls))]
