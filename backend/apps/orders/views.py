import uuid
from django.db import transaction
from django.db.models import Count, Sum
from django.db.models.functions import TruncDate
from django.utils.dateparse import parse_date
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product
from apps.sites.models import Site, SiteMembership
from apps.sites.views import SiteScopedMixin

from .models import Order, OrderItem, OrderStatusHistory
from .serializers import OrderSerializer, PublicOrderCreateSerializer


class OrderViewSet(SiteScopedMixin, viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    queryset = Order.objects.prefetch_related("items", "status_history").all()
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        status_param = self.request.query_params.get("status")
        q = self.request.query_params.get("q")
        date_from = self.request.query_params.get("date_from")
        date_to = self.request.query_params.get("date_to")
        if status_param:
            qs = qs.filter(status=status_param)
        if q:
            qs = qs.filter(order_number__icontains=q) | qs.filter(phone__icontains=q) | qs.filter(customer_name__icontains=q)
        if date_from:
            qs = qs.filter(created_at__date__gte=parse_date(date_from))
        if date_to:
            qs = qs.filter(created_at__date__lte=parse_date(date_to))
        return qs

    def perform_update(self, serializer):
        old = self.get_object()
        old_status = old.status
        order = serializer.save()
        if old_status != order.status:
            OrderStatusHistory.objects.create(
                site=order.site,
                order=order,
                old_status=old_status,
                new_status=order.status,
                changed_by=self.request.user if self.request.user.is_authenticated else None,
            )


class PublicOrderCreateView(APIView):
    permission_classes = [permissions.AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = PublicOrderCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        site = Site.objects.filter(id=data["site_id"], status="active").first()
        if not site:
            return Response({"detail": "Site not found"}, status=404)

        # Build items from published products
        subtotal = 0
        items_to_create = []
        for item in data["items"]:
            product = Product.objects.filter(
                id=item["product_id"], site=site, status="published"
            ).first()
            if not product:
                return Response({"detail": f"Product {item['product_id']} not available"}, status=400)
            qty = item["quantity"]
            if product.stock_quantity < qty:
                return Response({"detail": f"Insufficient stock for {product.name}"}, status=400)
            line_total = product.price_minor * qty
            subtotal += line_total
            items_to_create.append((product, qty, line_total))

        delivery_minor = data.get("delivery_minor", 0)
        total = subtotal + delivery_minor
        order_number = f"ORD-{uuid.uuid4().hex[:8].upper()}"

        order = Order.objects.create(
            site=site,
            order_number=order_number,
            status="pending",
            customer_name=data["customer_name"],
            phone=data["phone"],
            email=data.get("email", ""),
            delivery_address_json=data["delivery_address_json"],
            subtotal_minor=subtotal,
            delivery_minor=delivery_minor,
            total_minor=total,
            currency=data.get("currency", "BDT"),
        )

        for product, qty, line_total in items_to_create:
            OrderItem.objects.create(
                site=site,
                order=order,
                product=product,
                product_name_snapshot=product.name,
                sku_snapshot=product.sku,
                unit_price_minor=product.price_minor,
                quantity=qty,
                line_total_minor=line_total,
            )
            # decrement stock
            product.stock_quantity = max(0, product.stock_quantity - qty)
            product.save(update_fields=["stock_quantity", "updated_at"])

        OrderStatusHistory.objects.create(
            site=site, order=order, old_status="", new_status="pending", changed_by=None
        )

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class SalesReportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        site_id = request.query_params.get("site_id")
        if not site_id:
            return Response({"detail": "site_id is required"}, status=400)

        user = request.user
        if not user.is_superuser and not SiteMembership.objects.filter(user=user, site_id=site_id).exists():
            return Response({"detail": "Forbidden"}, status=403)

        qs = Order.objects.filter(site_id=site_id)
        date_from = request.query_params.get("date_from")
        date_to = request.query_params.get("date_to")
        statuses = request.query_params.get("statuses")  # comma separated
        if date_from:
            qs = qs.filter(created_at__date__gte=parse_date(date_from))
        if date_to:
            qs = qs.filter(created_at__date__lte=parse_date(date_to))
        if statuses:
            qs = qs.filter(status__in=[s.strip() for s in statuses.split(",") if s.strip()])

        totals = qs.aggregate(
            orders_count=Count("id"),
            subtotal_minor=Sum("subtotal_minor"),
            delivery_minor=Sum("delivery_minor"),
            total_minor=Sum("total_minor"),
        )
        by_day = (
            qs.annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(orders_count=Count("id"), total_minor=Sum("total_minor"))
            .order_by("day")
        )
        by_status = qs.values("status").annotate(orders_count=Count("id"), total_minor=Sum("total_minor")).order_by("status")

        return Response({
            "site_id": int(site_id),
            "filters": {"date_from": date_from, "date_to": date_to, "statuses": statuses},
            "totals": {
                "orders_count": totals["orders_count"] or 0,
                "subtotal_minor": totals["subtotal_minor"] or 0,
                "delivery_minor": totals["delivery_minor"] or 0,
                "total_minor": totals["total_minor"] or 0,
            },
            "by_day": list(by_day),
            "by_status": list(by_status),
        })
