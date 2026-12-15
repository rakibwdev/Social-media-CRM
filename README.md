# Sosal Media CRM (Multi-owner storefront platform)

Multi-owner platform where each site owner gets a storefront (custom domain) and manages products/orders from an authenticated dashboard. Shoppers place cash-on-delivery (COD) orders on the public storefront.

## Stack (per spec)
- **Frontend:** Next.js (TypeScript) — this repo root
- **Backend:** Django + Django REST Framework — `backend/`
- **Database:** PostgreSQL (one DB, shared tables, every site-owned record scoped by `site_id`)
- **Deployment:** Docker containers (`docker-compose.yml`)

## Roles
- **Super admin** — platform-wide access (Django `is_superuser`)
- **Site owner** — owns a site, manages members/settings
- **Site staff / employee** — site membership roles (`site_memberships.role`)

## Dashboard
- **Super admin Dashboard - admin can add and edit saler**
- **Seller Dashboard** 

## Core features
- **Sites & domains:** each site has name/status/template/settings. Custom domains resolve to exactly one site (`domains.hostname`).
- **Public site:** landing page, product listing, product pages; COD order submission with contact + delivery details; order confirmation.
- **Dashboard:** Orders (view/search/filter/update status), Products (add/edit/publish), Stock status (Stock out/Available), Sales report (date range + status filters), Site editor (template/theme/content), Domains, Courier (credentials/settings + shipment requests/tracking).

## Database schema (Django models)
Matches the requested schema:
`users`, `sites`, `site_memberships`, `domains`, `pages`, `media_files`, `products`, `product_images`, `orders`, `order_items`, `order_status_history`, `courier_integrations`, `shipments`.
Notes: `products.stock_quantity` is included to support stock status; Django stores the user password hash in `users.password_hash`.

## Run with Docker
1. Copy env: `cp .env.example .env` (Windows: copy manually)
2. Start: `docker compose up --build`
3. Frontend: http://localhost:3000
4. Backend API: http://localhost:8000/api/
5. Admin: http://localhost:8000/admin/

## Publish on a VPS (production Docker)

The Compose setup is production-ready: the frontend is built with
`next build`/`next start`, the backend runs gunicorn (migrations + static
files handled automatically, WhiteNoise serves admin static), PostgreSQL
and uploaded media persist in Docker volumes.

1. On your server (Ubuntu/Debian with Docker installed), clone the repo:
   ```bash
   git clone <your-repo-url> sosal-crm && cd sosal-crm
   ```
2. Create and edit the env file — set your server IP/domain and a strong secret:
   ```bash
   cp .env.example .env
   nano .env   # POSTGRES_PASSWORD, DJANGO_SECRET_KEY, DJANGO_ALLOWED_HOSTS,
               # CORS_ALLOWED_ORIGINS, NEXT_PUBLIC_API_BASE_URL=http://YOUR_IP:8000/api
   ```
   Generate a secret key with:
   `python3 -c "import secrets; print(secrets.token_urlsafe(50))"`
3. Build and start in the background:
   ```bash
   docker compose up --build -d
   docker compose logs -f   # check everything started, Ctrl+C to stop following
   ```
4. Create the super admin account:
   ```bash
   docker compose exec backend python manage.py createsuperuser
   ```
5. Open your site:
   - Frontend: `http://YOUR_SERVER_IP:3000`
   - Django admin: `http://YOUR_SERVER_IP:8000/admin/`
   - API: `http://YOUR_SERVER_IP:8000/api/`

Updates later: `git pull && docker compose up --build -d`

Notes:
- Open ports **3000** and **8000** in your server firewall (e.g. `ufw allow 3000`, `ufw allow 8000`). PostgreSQL is bound to localhost only.
- `NEXT_PUBLIC_API_BASE_URL` is baked into the frontend at **build** time — if you change it in `.env`, rebuild with `docker compose up --build -d`.
- For a public domain with HTTPS, put Caddy or nginx in front (proxy `3000`/`8000`, serve `/media/` from the `media_data` volume, terminate TLS) and set `DJANGO_DEBUG=0`, your domain in `DJANGO_ALLOWED_HOSTS`, and `CSRF_TRUSTED_ORIGINS=https://your-domain`.
- Product image uploads from the dashboard work in the browser (demo storage). The backend also accepts real file uploads for when the UI is wired to the API: `POST /api/media-files/` and `POST /api/product-images/` (multipart `file` field), stored on the `media_data` volume.

## Backend (local, without Docker)
```bash
cd backend
python -m venv .venv
# activate venv
pip install -r requirements.txt
set DATABASE_URL=sqlite:///db.sqlite3
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

## Frontend (local)
```bash
npm install
npm run dev
```

## Key API endpoints
- `POST /api/auth/register/`, `POST /api/auth/login/`, `GET /api/auth/me/`
- `GET/POST /api/sites/`, `GET /api/sites/by-domain/?hostname=...`, `GET /api/sites/current/`
- `GET/POST /api/domains/`, `GET/POST /api/pages/`
- `GET/POST /api/products/` (dashboard), `GET /api/products/public/?site_id=...` (storefront)
- `POST /api/media-files/`, `POST /api/product-images/` — multipart image upload (`file` field) or JSON with `img_url`/`media_url`; response includes the resolved `url`
- `POST /api/public/orders/` (COD checkout), `GET/PATCH /api/orders/?site_id=...`
- `GET /api/reports/sales/?site_id=...&date_from=...&date_to=...&statuses=confirmed,delivered`
- `GET/POST /api/courier-integrations/`, `GET/POST /api/shipments/`, `POST /api/shipments/create-request/`

## Registration, subscriptions, payments & multi-business

Full workflow (real backend + PostgreSQL, not mock):

`Register (/register) → Login (/login) → Plans (/plans) → Send Money payment
(POST /api/payments/, pending) → Admin verifies (Admin → Subscriptions) →
Business form (/dashboard/business) → Dashboard with business switcher`

- One user account manages **multiple businesses** (each business = a `Site`
  with its own memberships, products/orders data and storefront). Switch
  businesses from the dashboard sidebar without logging out.
- Plan business limits are enforced by the API on business creation
  (Starter 1, Growth 3, Scale unlimited; 1-business allowance before payment).
- Key endpoints: `POST /api/auth/register/`, `POST /api/auth/login/` (username
  or email), `GET /api/plans/`, `POST /api/payments/`,
  `GET /api/subscriptions/me/`, `POST /api/payments/<id>/verify|reject/`
  (superuser), `GET/POST /api/sites/`.
- Architecture, data model and admin operations:
  [`docs/PROJECT.md`](docs/PROJECT.md). Build/verify loop and smoke harness:
  [`docs/LOOP_ENGINEERING.md`](docs/LOOP_ENGINEERING.md)
  (`python3 scripts/smoke_api.py`).

## Demo mode
The Next.js UI includes a localStorage-backed demo (login with usernames `rafi` / `nila` / `homebd`, admin: `admin`) so the flows work without the backend running. Point `NEXT_PUBLIC_API_BASE_URL` to the Django API to switch to real data.
