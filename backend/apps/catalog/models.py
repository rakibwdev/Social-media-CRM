from django.db import models


class Product(models.Model):
    STATUS_CHOICES = [("draft", "Draft"), ("published", "Published"), ("archived", "Archived")]

    site = models.ForeignKey("sites.Site", on_delete=models.CASCADE, related_name="products")
    sku = models.CharField(max_length=100, blank=True)
    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255)
    description = models.TextField(blank=True)
    price_minor = models.PositiveIntegerField(help_text="Price in minor units (e.g. paisa/cents)")
    currency = models.CharField(max_length=10, default="BDT")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="draft")
    stock_quantity = models.IntegerField(default=0)  # supports stock status
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "products"
        unique_together = ("site", "slug")

    def __str__(self):
        return self.name

    @property
    def stock_status(self):
        return "available" if self.stock_quantity > 0 else "stock_out"


class ProductImage(models.Model):
    site = models.ForeignKey("sites.Site", on_delete=models.CASCADE, related_name="product_images")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    # Uploaded file (served from MEDIA_ROOT); media_url kept for externally hosted images.
    file = models.FileField(upload_to="products/%Y/%m/", blank=True)
    media_url = models.URLField(max_length=1000, blank=True)
    sort_order = models.PositiveIntegerField(default=0)

    @property
    def url(self):
        if self.file:
            return self.file.url
        return self.media_url

    class Meta:
        db_table = "product_images"
        ordering = ["sort_order", "id"]
