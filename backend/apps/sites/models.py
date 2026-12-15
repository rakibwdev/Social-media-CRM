from django.conf import settings
from django.db import models


class Site(models.Model):
    STATUS_CHOICES = [("active", "Active"), ("inactive", "Inactive"), ("draft", "Draft")]

    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True)
    # Business profile (onboarding form)
    business_type = models.CharField(max_length=100, blank=True, default="")
    email = models.EmailField(blank=True, default="")
    phone = models.CharField(max_length=30, blank=True, default="")
    address = models.TextField(blank=True, default="")
    description = models.TextField(blank=True, default="")
    logo = models.FileField(upload_to="business_logos/%Y/%m/", blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="active")
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="created_sites"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "sites"

    def __str__(self):
        return self.name


class SiteMembership(models.Model):
    ROLE_CHOICES = [
        ("owner", "Owner"),
        ("staff", "Staff"),
        ("employee", "Employee"),
    ]

    site = models.ForeignKey(Site, on_delete=models.CASCADE, related_name="memberships")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="site_memberships")
    role = models.CharField(max_length=30, choices=ROLE_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "site_memberships"
        unique_together = ("site", "user")

    def __str__(self):
        return f"{self.user_id} @ {self.site_id} ({self.role})"


class Domain(models.Model):
    VERIFICATION_CHOICES = [
        ("pending", "Pending"),
        ("verified", "Verified"),
        ("failed", "Failed"),
    ]

    site = models.ForeignKey(Site, on_delete=models.CASCADE, related_name="domains")
    hostname = models.CharField(max_length=255, unique=True)
    is_primary = models.BooleanField(default=False)
    verification_status = models.CharField(max_length=30, choices=VERIFICATION_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "domains"

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if self.is_primary:
            Domain.objects.filter(site=self.site).exclude(pk=self.pk).update(is_primary=False)

    def __str__(self):
        return self.hostname


class Page(models.Model):
    STATUS_CHOICES = [("draft", "Draft"), ("published", "Published")]

    site = models.ForeignKey(Site, on_delete=models.CASCADE, related_name="pages")
    slug = models.SlugField(max_length=255)
    title = models.CharField(max_length=255)
    content_json = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="draft")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "pages"
        unique_together = ("site", "slug")

    def __str__(self):
        return f"{self.site_id}:{self.slug}"
