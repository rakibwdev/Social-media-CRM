from django.db import migrations

PLANS = [
    {
        "name": "Starter",
        "slug": "starter",
        "description": "For new sellers getting started with social sales.",
        "price_minor": 48000,
        "billing_duration_days": 30,
        "business_limit": 1,
        "features": [
            "1 business",
            "Own storefront & product pages",
            "Up to 1,000 items/month included",
            "Fraud detection & spam queue",
            "Delivery tracking & label printing",
        ],
        "sort_order": 1,
    },
    {
        "name": "Growth",
        "slug": "growth",
        "description": "For growing stores with steady daily orders.",
        "price_minor": 88000,
        "billing_duration_days": 30,
        "business_limit": 3,
        "features": [
            "Up to 3 businesses",
            "Own storefront & product pages",
            "Up to 1,500 items/month included",
            "Fraud detection & spam queue",
            "Courier integrations & label printing",
        ],
        "sort_order": 2,
    },
    {
        "name": "Scale",
        "slug": "scale",
        "description": "For high-volume sellers who need the best rate.",
        "price_minor": 148000,
        "billing_duration_days": 30,
        "business_limit": None,
        "features": [
            "Unlimited businesses",
            "Own storefront & product pages",
            "Up to 2,500 items/month included",
            "Priority fraud detection",
            "Courier integrations & label printing",
        ],
        "sort_order": 3,
    },
]


def seed_plans(apps, schema_editor):
    Plan = apps.get_model("billing", "Plan")
    for data in PLANS:
        Plan.objects.get_or_create(slug=data["slug"], defaults=data)


def remove_plans(apps, schema_editor):
    Plan = apps.get_model("billing", "Plan")
    Plan.objects.filter(slug__in=[p["slug"] for p in PLANS]).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("billing", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_plans, remove_plans),
    ]
