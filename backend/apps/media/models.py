from django.db import models


class MediaFile(models.Model):
    site = models.ForeignKey("sites.Site", on_delete=models.CASCADE, related_name="media_files")
    # Uploaded file (served from MEDIA_ROOT); img_url kept for externally hosted images.
    file = models.FileField(upload_to="media/%Y/%m/", blank=True)
    img_url = models.URLField(max_length=1000, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def url(self):
        if self.file:
            return self.file.url
        return self.img_url

    class Meta:
        db_table = "media_files"
        ordering = ["-created_at"]
