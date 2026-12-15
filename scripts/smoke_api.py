#!/usr/bin/env python3
"""End-to-end smoke harness for the registration → plans → payment →
verification → multi-business flow.

Usage:
    python3 scripts/smoke_api.py [--base-url http://localhost:8000/api]

Optional admin verification step (set both):
    SMOKE_ADMIN_EMAIL=you@example.com SMOKE_ADMIN_PASSWORD=... \
        python3 scripts/smoke_api.py

Creates a throwaway user `smoke<timestamp>@example.com`.
Cleanup (delete harness users/sites):
    docker compose exec backend python -c \
      "import django,os; os.environ.setdefault('DJANGO_SETTINGS_MODULE','config.settings'); django.setup(); \
       from apps.sites.models import Site; from apps.accounts.models import User; \
       u=User.objects.filter(email__startswith='smoke'); \
       Site.objects.filter(created_by__in=u).delete(); u.delete()"
"""

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request

BASE = "http://localhost:8000/api"
TS = str(int(time.time()))
EMAIL = f"smoke{TS}@example.com"
PASSWORD = "secret123"
TXN = f"SMOKE{TS}"

passed = []
failed = []


def call(method, path, data=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Token {token}"
    req = urllib.request.Request(
        BASE + path,
        data=json.dumps(data).encode() if data is not None else None,
        headers=headers,
        method=method,
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        body = e.read() or b"{}"
        try:
            return e.code, json.loads(body)
        except Exception:
            return e.code, {}


def check(name, condition, extra=""):
    if condition:
        passed.append(name)
        print(f"PASS  {name} {extra}")
    else:
        failed.append(name)
        print(f"FAIL  {name} {extra}")


def main():
    global BASE
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default=BASE)
    args = parser.parse_args()
    BASE = args.base_url.rstrip("/")

    print(f"== Smoke harness against {BASE} (user {EMAIL}) ==")

    # 1. Plans (public)
    s, plans = call("GET", "/plans/")
    slugs = [p.get("slug") for p in plans] if isinstance(plans, list) else []
    check("plans list seeded", s == 200 and slugs == ["starter", "growth", "scale"], f"got {slugs}")
    if s != 200 or not slugs:
        print("Cannot continue without plans.")
        sys.exit(1)
    plan = {p["slug"]: p for p in plans}

    # 2. Register + login
    s, d = call("POST", "/auth/register/", {"name": "Smoke User", "email": EMAIL, "phone": "01711000000", "password": PASSWORD})
    check("register", s == 201, f"status={s} {d if s != 201 else ''}")
    s, d = call("POST", "/auth/login/", {"email": EMAIL, "password": PASSWORD})
    check("login by email", s == 200 and "token" in d)
    token = d.get("token", "")

    s, d = call("POST", "/auth/login/", {"email": EMAIL, "password": "wrong-password"})
    check("wrong password rejected", s == 400)

    # 3. Subscription state before purchase
    s, me = call("GET", "/subscriptions/me/", token=token)
    check(
        "me: no subscription, limit 1",
        s == 200 and me.get("subscription") is None and me.get("business_limit") == 1 and me.get("businesses_used") == 0,
    )

    # 4. First business allowed, second blocked (limit 1 without active plan)
    s, d = call("POST", "/sites/", {"name": "Smoke Biz One", "slug": f"smoke-one-{TS}", "business_type": "Retail Shop"}, token=token)
    check("create business #1", s == 201, f"status={s}")
    s, d = call("POST", "/sites/", {"name": "Smoke Biz Two", "slug": f"smoke-two-{TS}"}, token=token)
    check("business #2 blocked at limit 1", s == 403, f"status={s}")

    # 5. Payment: wrong amount → 400, correct → pending, duplicate pending → 409
    starter = plan["starter"]
    s, d = call("POST", "/payments/", {"plan_id": starter["id"], "provider": "bkash", "sender_phone": "01711000000", "transaction_id": TXN, "amount_minor": 100}, token=token)
    check("wrong amount rejected", s == 400)
    s, d = call("POST", "/payments/", {"plan_id": starter["id"], "provider": "bkash", "sender_phone": "01711000000", "transaction_id": TXN, "amount_minor": starter["price_minor"]}, token=token)
    check("payment submitted (pending)", s == 201 and d.get("status") == "pending", f"status={s}")
    payment_id = d.get("id")
    s, d = call("POST", "/payments/", {"plan_id": starter["id"], "provider": "bkash", "sender_phone": "01711000000", "transaction_id": TXN + "B", "amount_minor": starter["price_minor"]}, token=token)
    check("second pending payment conflict", s == 409, f"status={s}")

    # 6. Admin verification (optional)
    admin_email = os.environ.get("SMOKE_ADMIN_EMAIL")
    admin_password = os.environ.get("SMOKE_ADMIN_PASSWORD")
    if admin_email and admin_password and payment_id:
        s, d = call("POST", "/auth/login/", {"email": admin_email, "password": admin_password})
        admin_token = d.get("token", "")
        check("admin login", s == 200)
        s, d = call("POST", f"/payments/{payment_id}/verify/", {}, token=admin_token)
        check("admin verifies payment", s == 200 and d.get("status") == "verified", f"status={s}")
        s, me = call("GET", "/subscriptions/me/", token=token)
        sub = me.get("subscription") or {}
        check("subscription active after verify", sub.get("status") == "active" and bool(sub.get("expires_at")))
    else:
        print("SKIP  admin verification (set SMOKE_ADMIN_EMAIL / SMOKE_ADMIN_PASSWORD to enable)")

    print(f"\n== {len(passed)} passed, {len(failed)} failed ==")
    print(f"Cleanup smoke user {EMAIL} afterwards (see docstring).")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
