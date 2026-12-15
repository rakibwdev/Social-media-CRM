"""Subscription / business-limit helpers shared by billing and sites apps."""

from django.utils import timezone

from apps.sites.models import SiteMembership

from .models import Subscription


def get_active_subscription(user):
    if not user or not user.is_authenticated:
        return None
    now = timezone.now()
    return (
        Subscription.objects.select_related("plan")
        .filter(user=user, status="active")
        .filter(models_q_expires(now))
        .order_by("-created_at")
        .first()
    )


def models_q_expires(now):
    from django.db.models import Q

    return Q(expires_at__isnull=True) | Q(expires_at__gt=now)


def get_current_subscription(user):
    """Active (unexpired) first, then latest pending, then latest overall."""
    if not user or not user.is_authenticated:
        return None
    active = get_active_subscription(user)
    if active:
        return active
    pending = (
        Subscription.objects.select_related("plan")
        .filter(user=user, status="pending")
        .order_by("-created_at")
        .first()
    )
    if pending:
        return pending
    return (
        Subscription.objects.select_related("plan")
        .filter(user=user)
        .order_by("-created_at")
        .first()
    )


def owned_business_count(user):
    if not user or not user.is_authenticated:
        return 0
    return (
        SiteMembership.objects.filter(user=user, role="owner")
        .values("site_id")
        .distinct()
        .count()
    )


def business_limit_for_user(user):
    """
    Max businesses the user may own.
    - Superuser: unlimited (None)
    - Active subscription: plan.business_limit (None = unlimited)
    - No active subscription: 1 (first business allowed during onboarding)
    """
    if not user or not user.is_authenticated:
        return 0
    if user.is_superuser:
        return None
    sub = get_active_subscription(user)
    if sub:
        return sub.plan.business_limit
    return 1


def business_limit_info(user):
    limit = business_limit_for_user(user)
    used = owned_business_count(user)
    return {
        "business_limit": limit,
        "businesses_used": used,
        "can_create_business": limit is None or used < limit,
    }
