# SosalCRM — Registration, Subscription, Payment & Multi-Business System

This document describes the implemented workflow end to end: how users
register, buy a plan with a manual Send Money payment, get verified by an
admin, onboard businesses, and manage several businesses from one account.

## User flow

```
Register (/register)
  → Login (/login)                      [token stored in browser]
  → Plans (/plans)                      [plans served by GET /api/plans/]
  → Select plan → Send Money payment    [POST /api/payments/, status=pending]
  → Admin verifies payment              [Admin → Subscriptions → Verify]
  → Business form (/dashboard/business) [POST /api/sites/]
  → Dashboard (/dashboard)              [subscription card + business switcher]
  → Switch businesses                   [sidebar business selector]
```

## Data model (PostgreSQL via Django)

| Model | App | Key fields | Notes |
|---|---|---|---|
| `User` | accounts | `email` (unique, login), `username` (unique, nullable, login User ID), `name`, `phone`, `password_hash`, `status`, `is_superuser` | Passwords hashed by Django (`set_password`). Login accepts username **or** email. |
| `Plan` | billing | `name`, `slug`, `price_minor`, `billing_duration_days`, `features[]`, `business_limit` (null = unlimited), `is_active` | Seeded by migration `billing/0002_seed_plans`: Starter ৳480/1 business, Growth ৳880/3, Scale ৳1480/unlimited, all 30 days. |
| `Subscription` | billing | `user`, `plan`, `status` (pending/active/expired/cancelled), `started_at`, `expires_at` | Created as `pending` with a payment; activated only by admin verification. |
| `Payment` | billing | `user`, `plan`, `subscription` (1:1), `provider`, `sender_phone`, `transaction_id` (unique), `amount_minor`, `status` (pending/verified/rejected), `reviewed_by/at`, `admin_note` | Amount must exactly equal the plan price. One pending purchase per user. |
| `Site` (= business) | sites | `name`, `slug`, `business_type`, `email`, `phone`, `address`, `description`, `logo`, `status`, `created_by` | A business is a Site. Its storefront is `/store/<slug>`. |
| `SiteMembership` | sites | `site`, `user`, `role` (owner/staff/employee) | Role-based access: every site-scoped API filters by membership. Creator becomes `owner`. |
| `Domain`, `Page`, `Product`, `Order`, … | sites/catalog/orders | existing | Unchanged, all scoped by `site_id`. |

Relationships: `User 1—N Subscription N—1 Plan`, `Subscription 1—1 Payment`,
`User 1—N SiteMembership N—1 Site`. Deletes cascade from user → subscriptions/
payments/memberships; sites are protected from deletion while `created_by`
points at the user (delete the business first).

## Business limits

Enforced in `SiteViewSet.perform_create` via `apps/billing/services.py`:

- Superuser: unlimited.
- Active subscription: `plan.business_limit` (null = unlimited).
- No active subscription (still onboarding / payment pending): **1 business**
  allowance, so a customer can set up their first business immediately;
  additional businesses unlock after payment verification activates a plan.

The dashboard and My Businesses page show `businesses_used / business_limit`
from `GET /api/subscriptions/me/`.

## API endpoints (core workflow)

Auth (`apps/accounts`):

- `POST /api/auth/register/` — `{name, email, phone, password, username?}` → user
- `POST /api/auth/login/` — `{login | username | email, password}` → `{token, user}`
- `GET / PATCH /api/auth/me/` — current user; PATCH updates name/email/phone/username/password

Billing (`apps/billing`):

- `GET /api/plans/` — public list of active plans (writes: superuser only)
- `POST /api/payments/` — `{plan_id, provider, sender_phone, transaction_id, amount_minor}` → pending payment + pending subscription (409 if one is already pending)
- `GET /api/payments/?status=pending` — own payments; **superuser sees all**
- `POST /api/payments/<id>/verify/` — superuser only; activates subscription (`expires_at = now + plan duration`)
- `POST /api/payments/<id>/reject/` — superuser only; cancels the subscription
- `GET /api/subscriptions/me/` — `{subscription{…,plan}, payment_status, business_limit, businesses_used, can_create_business, user}`

Businesses (`apps/sites`):

- `GET/POST /api/sites/`, `GET/PATCH /api/sites/<id>/` — membership-scoped; POST/PATCH accept multipart (logo upload) or JSON; POST enforces the plan business limit
- `GET /api/domains/?site_id=<id>` — a business's domains

## Frontend flow mapping

| Route | Purpose |
|---|---|
| `/register` | Full name, email, phone, password (+confirm) → register → auto-login → `/plans` |
| `/login` | Local demo sellers first, then backend login (username or email). Stores API token. Super-admin tab also primes the token when real superuser credentials are entered. After-login redirect honours `smcrm_after_login` (e.g. returning to `/plans`). |
| `/plans` | Live plans from the API; selecting one shows Send Money instructions (`NEXT_PUBLIC_SEND_MONEY_NUMBER`) and the payment form. Submit → pending-verification success panel. |
| `/dashboard` | Subscription card (plan, status, expiry, payment status, business usage, account) for registered users; demo sellers see the original demo dashboard unchanged. |
| `/dashboard/business` | Business onboarding/management form (name, type, email, phone, address, description, logo upload), business list, edit, and “Switch & open”. |
| Dashboard sidebar | **Business switcher** (all of the user's businesses) + “Add / manage businesses”. Switching writes `smcrm_sellerId` and every dashboard page loads that business's data. |
| Admin → Subscriptions | Demo billing overview **plus** real payment verification queue (needs a backend superuser session). |

### How multi-business switching works

Backend businesses are `Site` rows. For the dashboard UI, each backend site
is mirrored to a local seller record with id `s-<siteId>` in
`smcrm_sellers` (`src/lib/businessSync.ts`). The existing demo data
(products, orders, team, media, pages) is already keyed by seller id, so
each business gets fully independent dashboard data behind the same
switcher. Roles are enforced server-side by `SiteMembership` on every API
call; memberships are managed via `/api/memberships/` and the Team page.

## Admin operations

1. Create the verifying admin:
   `docker compose exec backend python manage.py createsuperuser`
2. Log out, then log in on the **Super Admin** tab with that email/password
   (this stores the API token), open **Admin → Subscriptions**, and use
   **Verify / Reject** on pending Send Money payments.

## Configuration

See `.env.example`. Relevant variables: `DATABASE_URL`, `DJANGO_SECRET_KEY`,
`DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`,
`CSRF_TRUSTED_ORIGINS`, `NEXT_PUBLIC_API_BASE_URL` (baked at frontend build
time — rebuild Docker after changing), `NEXT_PUBLIC_SEND_MONEY_NUMBER`.

## Scope note (what is real vs demo)

Real, database-backed: registration/login/logout, plans, Send Money payment
submission, admin verification, subscription activation/expiry, business
create/edit (incl. logo upload to the `media_data` volume), plan business
limits, and role-based site access.

Still browser-demo (per business, in local storage): products, orders,
media library, site-editor pages, courier settings, team lists. These are
keyed by business id, so switching businesses isolates them, but they are
not yet synced to the corresponding backend APIs. The backend models/APIs
for them already exist.
