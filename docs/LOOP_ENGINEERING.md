# Loop Engineering — how this project is built & verified

Every feature lands through the same loop. Do not skip stages; a stage is
only "done" when its verification output is green.

```
1. SPEC      Read the requirement, map it to models/routes/endpoints.
2. BACKEND   Models → serializers → views → urls → permissions.
3. MIGRATE   makemigrations + migrate on a throwaway SQLite DB.
4. HARNESS   Run the API smoke harness (below). Fix failures, repeat 2–4.
5. FRONTEND  Pages/components wired to the API client (src/lib/api.ts).
6. BUILD     npm run build must pass (TypeScript + Next build).
7. DOCKER    docker compose up --build -d (images are immutable;
             code changes never appear without a rebuild).
8. LIVE      Re-run the harness against http://localhost:8000 and curl
             the new frontend routes on http://localhost:3000.
9. DOCS      Update docs/PROJECT.md + README in the same change.
```

## The harness

`scripts/smoke_api.py` — dependency-free (stdlib `urllib`) end-to-end flow:

register → login → plans → create business → limit check → payment
(wrong amount / correct / duplicate pending) → [optional admin verify] →
subscription active → business limits → report.

```bash
# against your running Docker stack (admin verify step auto-skips
# unless SMOKE_ADMIN_EMAIL / SMOKE_ADMIN_PASSWORD are set):
python3 scripts/smoke_api.py --base-url http://localhost:8000/api

# with admin verification:
SMOKE_ADMIN_EMAIL=you@example.com SMOKE_ADMIN_PASSWORD=... \
  python3 scripts/smoke_api.py
```

It creates a `smoke<timestamp>@example.com` user. Clean it up with:

```bash
docker compose exec backend python -c \
  "import django,os; os.environ.setdefault('DJANGO_SETTINGS_MODULE','config.settings'); django.setup(); \
   from apps.sites.models import Site; from apps.accounts.models import User; \
   u=User.objects.filter(email__startswith='smoke'); \
   Site.objects.filter(created_by__in=u).delete(); u.delete()"
```

## Fast local loop (no Docker)

```bash
# backend on throwaway SQLite
DATABASE_URL=sqlite:////tmp/opencode/crm.sqlite3 python backend/manage.py migrate
DATABASE_URL=sqlite:////tmp/opencode/crm.sqlite3 python backend/manage.py runserver &

# then point the harness at it, and run the frontend with npm run dev
python3 scripts/smoke_api.py --base-url http://localhost:8000/api
npm run build   # type-check + production build
```

## Rules learned the hard way (keep applying)

- **Never swallow storage/API errors silently.** A swallowed
  `localStorage.setItem` failure once made created sellers vanish at login.
  Surface the error to the user.
- **Docker = rebuild.** `docker compose up --build -d` after every code
  change; verify with `curl` against the live port, not just `npm build`.
- **`.dockerignore` matters:** without it the frontend build context copies
  the host `node_modules` (glibc binaries) over the Alpine container's.
- **Test data gets cleaned up** (harness users, test logos) in the same loop.
- **Docs ship with code.** If behavior changes, update `docs/PROJECT.md`
  and the README section in the same commit.
