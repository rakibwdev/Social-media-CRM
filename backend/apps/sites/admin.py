from django.contrib import admin
from .models import Domain, Page, Site, SiteMembership

admin.site.register(Site)
admin.site.register(SiteMembership)
admin.site.register(Domain)
admin.site.register(Page)
