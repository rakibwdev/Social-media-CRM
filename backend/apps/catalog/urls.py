from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import ProductImageViewSet, ProductViewSet

router = DefaultRouter()
router.register(r"products", ProductViewSet, basename="product")
router.register(r"product-images", ProductImageViewSet, basename="product-image")

urlpatterns = [path("", include(router.urls))]
