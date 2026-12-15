from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from apps.sites.models import SiteMembership
from apps.sites.views import SiteScopedMixin

from .models import Product, ProductImage
from .serializers import ProductImageSerializer, ProductSerializer


class ProductViewSet(SiteScopedMixin, viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    queryset = Product.objects.prefetch_related("images").all().order_by("-created_at")

    def get_permissions(self):
        if self.action in ("list", "retrieve", "public"):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        qs = Product.objects.prefetch_related("images").all().order_by("-created_at")
        # Public access: if resolved by domain and not authenticated dashboard request
        site = getattr(self.request, "site", None)
        site_id = self.get_site_id()
        if self.action in ("list", "retrieve") and (site or site_id) and not (
            self.request.user.is_authenticated and (site_id or self.request.query_params.get("dashboard"))
        ):
            target_site = site_id or (site.id if site else None)
            return qs.filter(site_id=target_site, status="published")
        # Dashboard access
        user = self.request.user
        if not user.is_authenticated:
            return qs.none()
        if user.is_superuser:
            return qs.filter(site_id=site_id) if site_id else qs
        member_site_ids = SiteMembership.objects.filter(user=user).values_list("site_id", flat=True)
        qs = qs.filter(site_id__in=member_site_ids)
        if site_id:
            qs = qs.filter(site_id=site_id)
        return qs

    @action(detail=False, methods=["get"], url_path="public")
    def public(self, request):
        site = getattr(request, "site", None)
        site_id = request.query_params.get("site_id") or (site.id if site else None)
        if not site_id:
            return Response({"detail": "site_id or site domain required"}, status=400)
        qs = Product.objects.prefetch_related("images").filter(site_id=site_id, status="published").order_by("-created_at")
        return Response(ProductSerializer(qs, many=True).data)


class ProductImageViewSet(SiteScopedMixin, viewsets.ModelViewSet):
    serializer_class = ProductImageSerializer
    queryset = ProductImage.objects.all()
    permission_classes = [permissions.IsAuthenticated]
    # Accept both JSON (media_url) and multipart file uploads.
    parser_classes = [MultiPartParser, FormParser, JSONParser]
