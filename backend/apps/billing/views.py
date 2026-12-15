from datetime import timedelta

from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.serializers import UserSerializer

from .models import Payment, Plan, Subscription
from .permissions import IsSuperUser
from .serializers import (
    PaymentCreateSerializer,
    PaymentSerializer,
    PlanSerializer,
    SubscriptionSerializer,
)
from .services import business_limit_info, get_current_subscription


class PlanViewSet(viewsets.ModelViewSet):
    serializer_class = PlanSerializer
    queryset = Plan.objects.all()

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if self.action in ("list", "retrieve") and not (user.is_authenticated and user.is_superuser):
            qs = qs.filter(is_active=True)
        return qs

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsSuperUser()]


class SubscriptionViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SubscriptionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_superuser:
            return Subscription.objects.select_related("plan").all()
        return Subscription.objects.select_related("plan").filter(user=user)

    @action(detail=False, methods=["get"], url_path="me")
    def me(self, request):
        sub = get_current_subscription(request.user)
        latest_payment = (
            Payment.objects.select_related("plan", "subscription")
            .filter(user=request.user)
            .order_by("-created_at")
            .first()
        )
        info = business_limit_info(request.user)
        return Response(
            {
                "subscription": SubscriptionSerializer(sub).data if sub else None,
                "payment_status": latest_payment.status if latest_payment else None,
                "latest_payment": PaymentSerializer(latest_payment).data if latest_payment else None,
                "business_limit": info["business_limit"],
                "businesses_used": info["businesses_used"],
                "can_create_business": info["can_create_business"],
                "user": UserSerializer(request.user).data,
            }
        )


class PaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "post", "head", "options"]

    def get_serializer_class(self):
        if self.action == "create":
            return PaymentCreateSerializer
        return PaymentSerializer

    def get_queryset(self):
        user = self.request.user
        qs = Payment.objects.select_related("plan", "subscription", "user").all()
        if not user.is_superuser:
            qs = qs.filter(user=user)
        status_filter = self.request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        plan = data.pop("plan")

        # One pending purchase at a time per user.
        if Subscription.objects.filter(user=request.user, status="pending").exists():
            return Response(
                {"detail": "You already have a payment pending verification. Please wait for admin review or contact support."},
                status=status.HTTP_409_CONFLICT,
            )

        try:
            with transaction.atomic():
                subscription = Subscription.objects.create(
                    user=request.user, plan=plan, status="pending"
                )
                payment = Payment.objects.create(
                    user=request.user,
                    plan=plan,
                    subscription=subscription,
                    provider=data["provider"],
                    sender_phone=data["sender_phone"],
                    transaction_id=data["transaction_id"],
                    amount_minor=data["amount_minor"],
                    status="pending",
                )
        except IntegrityError:
            return Response(
                {"detail": "This transaction ID has already been submitted."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            PaymentSerializer(payment).data, status=status.HTTP_201_CREATED
        )

    def _review(self, request, payment, new_status):
        if not (request.user.is_authenticated and request.user.is_superuser):
            return Response({"detail": "Only administrators can verify payments."}, status=403)
        note = (request.data.get("admin_note") or "").strip()
        with transaction.atomic():
            payment.status = new_status
            payment.admin_note = note
            payment.reviewed_by = request.user
            payment.reviewed_at = timezone.now()
            payment.save(update_fields=["status", "admin_note", "reviewed_by", "reviewed_at", "updated_at"])
            sub = payment.subscription
            if sub:
                if new_status == "verified":
                    now = timezone.now()
                    sub.status = "active"
                    sub.started_at = now
                    sub.expires_at = now + timedelta(days=sub.plan.billing_duration_days)
                else:
                    sub.status = "cancelled"
                    sub.expires_at = None
                sub.save(update_fields=["status", "started_at", "expires_at", "updated_at"])
        return Response(PaymentSerializer(payment).data)

    @action(detail=True, methods=["post"], url_path="verify")
    def verify(self, request, pk=None):
        payment = self.get_object()
        return self._review(request, payment, "verified")

    @action(detail=True, methods=["post"], url_path="reject")
    def reject(self, request, pk=None):
        payment = self.get_object()
        return self._review(request, payment, "rejected")
