from django.db import models


class CourierIntegration(models.Model):
    STATUS_CHOICES = [("active", "Active"), ("inactive", "Inactive")]

    site = models.ForeignKey("sites.Site", on_delete=models.CASCADE, related_name="courier_integrations")
    provider = models.CharField(max_length=100)  # e.g. steadfast, pathao, redx
    credentials_secret_ref = models.CharField(max_length=255, blank=True, help_text="Reference to secret manager/vault")
    settings_json = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="active")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "courier_integrations"

    def __str__(self):
        return f"{self.site_id}:{self.provider}"


class Shipment(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("created", "Created"),
        ("in_transit", "In Transit"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
        ("failed", "Failed"),
    ]

    site = models.ForeignKey("sites.Site", on_delete=models.CASCADE, related_name="shipments")
    order = models.ForeignKey("orders.Order", on_delete=models.CASCADE, related_name="shipments")
    provider = models.CharField(max_length=100)
    tracking_number = models.CharField(max_length=255, blank=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default="pending")
    provider_reference = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "shipments"
        ordering = ["-created_at"]
