from django.db import models


class MediaFile(models.Model):
    site = models.ForeignKey("sites.Site", on_delete=models.CASCADE, related_name="media_files")
    img_url = models.URLField(max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "media_files"
        ordering = ["-created_at"]
