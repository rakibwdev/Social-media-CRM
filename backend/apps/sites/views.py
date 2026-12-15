from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from .models import Domain, Page, Site, SiteMembership
from .permissions import get_membership
from .serializers import DomainSerializer, PageSerializer, SiteMembershipSerializer, SiteSerializer


class IsAuthenticated(permissions.IsAuthenticated):
    pass


class SiteViewSet(viewsets.ModelViewSet):
    serializer_class = SiteSerializer
    permission_classes = [IsAuthenticated]
    # Business form posts multipart (logo upload) as well as JSON.
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        user = self.request.user
        if user.is_superuser:
            return Site.objects.all().order_by("-created_at")
        return Site.objects.filter(memberships__user=user).distinct().order_by("-created_at")

    def perform_create(self, serializer):
        # Enforce the subscription plan's business limit (superusers exempt;
        # users without an active subscription get the 1-business allowance).
        from apps.billing.services import business_limit_info

        info = business_limit_info(self.request.user)
        if not info["can_create_business"]:
            limit = info["business_limit"]
            raise PermissionDenied(
                f"Your current plan allows {limit} business(es) and you already have {info['businesses_used']}. "
                "Please upgrade your subscription to add more businesses."
            )
        site = serializer.save(created_by=self.request.user)
        SiteMembership.objects.get_or_create(site=site, user=self.request.user, defaults={"role": "owner"})

    @action(detail=False, methods=["get"], url_path="by-domain")
    def by_domain(self, request):
        hostname = request.query_params.get("hostname", "").strip().lower()
        domain = Domain.objects.select_related("site").filter(hostname__iexact=hostname).first()
        if not domain:
            return Response({"detail": "Domain not found"}, status=404)
        return Response({"site": SiteSerializer(domain.site).data, "domain": DomainSerializer(domain).data})

    @action(detail=False, methods=["get"], url_path="current")
    def current(self, request):
        """Resolve site from request host (custom domain)."""
        site = getattr(request, "site", None)
        if not site:
            return Response({"detail": "No site for this domain"}, status=404)
        return Response(SiteSerializer(site).data)


class SiteScopedMixin:
    """Filter queryset by site_id and enforce membership."""

    def get_site_id(self):
        return (
            self.kwargs.get("site_id")
            or self.request.query_params.get("site_id")
            or self.request.data.get("site_id")
        )

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        site_id = self.get_site_id()
        if user.is_superuser:
            return qs.filter(site_id=site_id) if site_id else qs
        member_site_ids = SiteMembership.objects.filter(user=user).values_list("site_id", flat=True)
        qs = qs.filter(site_id__in=member_site_ids)
        if site_id:
            qs = qs.filter(site_id=site_id)
        return qs

    def perform_create(self, serializer):
        site_id = self.get_site_id() or self.request.data.get("site")
        role = get_membership(self.request.user, site_id)
        if role not in ("super_admin", "owner", "staff", "employee"):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("No access to this site")
        serializer.save()


class DomainViewSet(SiteScopedMixin, viewsets.ModelViewSet):
    serializer_class = DomainSerializer
    permission_classes = [IsAuthenticated]
    queryset = Domain.objects.all().order_by("-created_at")


class PageViewSet(SiteScopedMixin, viewsets.ModelViewSet):
    serializer_class = PageSerializer
    permission_classes = [IsAuthenticated]
    queryset = Page.objects.all().order_by("-updated_at")

    def get_permissions(self):
        # Public read for published pages on the resolved site
        if self.action in ("list", "retrieve") and getattr(self.request, "site", None):
            return [permissions.AllowAny()]
        return super().get_permissions()

    def get_queryset(self):
        site = getattr(self.request, "site", None)
        if self.action in ("list", "retrieve") and site and not self.request.user.is_authenticated:
            return Page.objects.filter(site=site, status="published")
        return super().get_queryset()


class MembershipViewSet(SiteScopedMixin, viewsets.ModelViewSet):
    serializer_class = SiteMembershipSerializer
    permission_classes = [IsAuthenticated]
    queryset = SiteMembership.objects.select_related("user").all().order_by("-created_at")
