from rest_framework import permissions, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser

from apps.sites.views import SiteScopedMixin

from .models import MediaFile
from .serializers import MediaFileSerializer


class MediaFileViewSet(SiteScopedMixin, viewsets.ModelViewSet):
    serializer_class = MediaFileSerializer
    queryset = MediaFile.objects.all()
    permission_classes = [permissions.IsAuthenticated]
    # Accept both JSON (img_url) and multipart file uploads.
    parser_classes = [MultiPartParser, FormParser, JSONParser]
