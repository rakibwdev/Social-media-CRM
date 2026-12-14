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
- **Super admin Dashboard**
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
- `POST /api/public/orders/` (COD checkout), `GET/PATCH /api/orders/?site_id=...`
- `GET /api/reports/sales/?site_id=...&date_from=...&date_to=...&statuses=confirmed,delivered`
- `GET/POST /api/courier-integrations/`, `GET/POST /api/shipments/`, `POST /api/shipments/create-request/`

## Demo mode
The Next.js UI includes a localStorage-backed demo (login with usernames `rafi` / `nila` / `homebd`, admin: `admin`) so the flows work without the backend running. Point `NEXT_PUBLIC_API_BASE_URL` to the Django API to switch to real data.
