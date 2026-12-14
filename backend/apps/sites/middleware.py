from .models import Domain


class CurrentSiteMiddleware:
    """
    Resolves request.site from the Host header.
    Each custom domain resolves to exactly one site.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.site = None
        host = request.get_host().split(":")[0].strip().lower()
        if host:
            domain = (
                Domain.objects.select_related("site")
                .filter(hostname__iexact=host, site__status="active")
                .first()
            )
            if domain:
                request.site = domain.site
        return self.get_response(request)
