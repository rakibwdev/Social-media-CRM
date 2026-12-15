from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/", include("apps.sites.urls")),
    path("api/", include("apps.catalog.urls")),
    path("api/", include("apps.orders.urls")),
    path("api/", include("apps.courier.urls")),
    path("api/", include("apps.media.urls")),
    path("api/", include("apps.billing.urls")),
]

# In production (DEBUG=0) uploaded media should be served by the reverse
# proxy (see README) from the media volume; in development serve it here.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
