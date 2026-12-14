from rest_framework.permissions import BasePermission

from .models import SiteMembership


def get_membership(user, site_id):
    if not user or not user.is_authenticated:
        return None
    if user.is_superuser:
        return "super_admin"
    return (
        SiteMembership.objects.filter(user=user, site_id=site_id)
        .values_list("role", flat=True)
        .first()
    )


class IsSiteMember(BasePermission):
    """Requires the user to be a member of the site (or super admin). Expects site_id in view kwargs or query."""

    def has_permission(self, request, view):
        site_id = view.kwargs.get("site_id") or request.query_params.get("site_id") or request.data.get("site_id")
        if not site_id:
            # Some views resolve site from request.site (public domain). Allow read; object checks handle writes.
            return True
        role = get_membership(request.user, site_id)
        if not role:
            return False
        request.site_role = role
        return True
