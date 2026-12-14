from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import DomainViewSet, MembershipViewSet, PageViewSet, SiteViewSet

router = DefaultRouter()
router.register(r"sites", SiteViewSet, basename="site")
router.register(r"domains", DomainViewSet, basename="domain")
router.register(r"pages", PageViewSet, basename="page")
router.register(r"memberships", MembershipViewSet, basename="membership")

urlpatterns = [
    path("", include(router.urls)),
]
