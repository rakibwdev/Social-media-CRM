import re

from rest_framework import serializers

from .models import Payment, Plan, Subscription

PHONE_RE = re.compile(r"^\+?[0-9][0-9\s\-]{8,19}$")


class PlanSerializer(serializers.ModelSerializer):
    price = serializers.FloatField(read_only=True)

    class Meta:
        model = Plan
        fields = [
            "id", "name", "slug", "description", "price_minor", "price",
            "billing_duration_days", "features", "business_limit",
            "is_active", "sort_order", "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class SubscriptionSerializer(serializers.ModelSerializer):
    plan = PlanSerializer(read_only=True)

    class Meta:
        model = Subscription
        fields = [
            "id", "plan", "status", "started_at", "expires_at",
            "created_at", "updated_at",
        ]
        read_only_fields = fields


class PaymentSerializer(serializers.ModelSerializer):
    plan_name = serializers.CharField(source="plan.name", read_only=True)
    subscription_status = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = [
            "id", "plan", "plan_name", "provider", "sender_phone",
            "transaction_id", "amount_minor", "status", "subscription",
            "subscription_status", "admin_note", "reviewed_at",
            "created_at", "updated_at",
        ]
        read_only_fields = fields

    def get_subscription_status(self, obj):
        return obj.subscription.status if obj.subscription else None


class PaymentCreateSerializer(serializers.Serializer):
    plan_id = serializers.IntegerField()
    provider = serializers.ChoiceField(choices=Payment.PROVIDER_CHOICES)
    sender_phone = serializers.CharField(max_length=30)
    transaction_id = serializers.CharField(max_length=100)
    amount_minor = serializers.IntegerField(min_value=1)

    def validate_sender_phone(self, value):
        value = value.strip()
        if not PHONE_RE.match(value):
            raise serializers.ValidationError("Enter a valid sender phone number.")
        return value

    def validate_transaction_id(self, value):
        value = value.strip()
        if Payment.objects.filter(transaction_id__iexact=value).exists():
            raise serializers.ValidationError("This transaction ID has already been submitted.")
        return value

    def validate(self, attrs):
        plan = Plan.objects.filter(id=attrs["plan_id"], is_active=True).first()
        if not plan:
            raise serializers.ValidationError({"plan_id": "Selected plan is not available."})
        if attrs["amount_minor"] != plan.price_minor:
            raise serializers.ValidationError(
                {"amount_minor": f"Amount must be exactly ৳{plan.price_minor / 100:,.0f} for the {plan.name} plan."}
            )
        attrs["plan"] = plan
        return attrs
