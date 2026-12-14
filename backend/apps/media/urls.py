from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import MediaFileViewSet

router = DefaultRouter()
router.register(r"media-files", MediaFileViewSet, basename="media-file")
urlpatterns = [path("", include(router.urls))]
