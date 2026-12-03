# Quill — Mini Blogging App

A full-stack blogging app built for the clinicPesa Full-Stack Developer take-home challenge.

- **Backend:** Django 5.2 · Django REST Framework · SimpleJWT · django-filter · PostgreSQL
- **Frontend:** React 19 · TypeScript · Vite · Tailwind CSS v4 · shadcn/ui (Radix) · TanStack Query · react-hook-form + zod
- **Tests:** pytest + pytest-django + factory-boy (67 tests) · Vitest + Testing Library (15 tests)

Users can register, log in (with username **or** email), log out, and edit their profile, including a profile photo. They can write posts with an optional cover image, save them as drafts, publish or unpublish them, edit and delete them. The Explore page lets anyone search, filter (by author and date range), sort and page through published posts, and shows a top-five authors leaderboard.

> 📚 **Full documentation:** open [`docs/index.html`](docs/index.html) in a browser. It covers the overview, setup, API reference, a Django learning guide and a frontend guide.
> Interactive API docs (Swagger) are served at <http://localhost:8000/api/docs/> while the backend runs.

## Live demo

| | URL |
|---|---|
| App | <https://quill-blog.pages.dev> |
| API · health | <https://quill-api-mvxm.onrender.com/api/health/> |
| API docs (Swagger) | <https://quill-api-mvxm.onrender.com/api/docs/> |

Log in as `amina` (or `brian`, `carol`, `david`, `esther`) with password `DemoPass123!`, or sign up.

> ⏳ The API runs on Render's free plan, which sleeps after 15 idle minutes. The first request after that takes up to a minute; the app shows “Waking up the server…” while it waits.

## Submission checklist

| The brief asks for | Where it is |
|---|---|
| Frontend and backend source | [`frontend/`](frontend) · [`backend/`](backend) |
| Database migrations | [`backend/accounts/migrations/`](backend/accounts/migrations) · [`backend/posts/migrations/`](backend/posts/migrations) |
| Example environment files | [`backend/.env.example`](backend/.env.example) · [`frontend/.env.example`](frontend/.env.example) |
| Setup and run instructions | [Quick start](#quick-start) below · [`docs/setup.html`](docs/setup.html) |
| API documentation | [API overview](#api-overview) below · [`docs/api.html`](docs/api.html) · Swagger at `/api/docs/` |
| Sample data | `python manage.py seed` ([Demo data](#demo-data)) |
| Authentication and API tests | [`backend/tests/`](backend/tests) (67) · [`frontend/src/test/`](frontend/src/test) (15) |
| Deployment (bonus) | [Live demo](#live-demo) · [Deployment](#deployment) · [`render.yaml`](render.yaml) |

---

## Quick start

To run it on your own machine, follow the steps below; it takes about ten minutes.

Prerequisites: Python 3.12+, Node 20+, PostgreSQL 14+.

### 1. Database

```powershell
# adjust -p if your PostgreSQL doesn't use 5432
psql -U postgres -h localhost -p 5432 -c "CREATE DATABASE blogapp;"
```

### 2. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1        # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
Copy-Item .env.example .env         # then set DB_PASSWORD (and DB_PORT if needed)
python manage.py migrate
python manage.py seed               # demo data (see below)
python manage.py runserver          # http://localhost:8000
```

### 3. Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env         # VITE_API_URL=http://localhost:8000/api
npm run dev                         # http://localhost:5173
```

### Demo data

`python manage.py seed` creates 5 users and 30 posts (a mix of drafts and published posts, spread over 90 days), with profile photos and cover images from `backend/posts/seed_images/`. It's safe to run more than once, and re-running it adds pictures to an older seeded database; add `--reset` to start over.

| Usernames | Password |
|---|---|
| `amina`, `brian`, `carol`, `david`, `esther` | `DemoPass123!` |

---

## Tests & quality checks

```powershell
# backend (from backend/)
pytest                                          # 67 tests
ruff check .                                    # lint
python manage.py makemigrations --check --dry-run

# frontend (from frontend/)
npm test                                        # 15 tests
npm run typecheck
npm run lint
npm run build
```

No PostgreSQL handy? `$env:DB_ENGINE="sqlite"; pytest` runs the backend suite on SQLite.

---

## API overview

Base URL: `http://localhost:8000/api`. Authenticated requests send `Authorization: Bearer <access token>`.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health/` | – | `{"status": "ok", "database": "ok"}`, or 503 if the database is unreachable |
| POST | `/auth/register/` | – | Create an account → returns user + tokens |
| POST | `/auth/login/` | – | Username or email + password → access & refresh tokens |
| POST | `/auth/refresh/` | – | New token pair from a refresh token |
| POST | `/auth/logout/` | ✔ | Blacklist the refresh token |
| GET / PATCH | `/auth/me/` | ✔ | View / update own profile (`avatar` upload: multipart) |
| GET | `/posts/` | – | Published posts. `?search=` `?author=` `?ordering=` `?published_after=` `?published_before=` `?page=` `?page_size=` |
| POST | `/posts/` | ✔ | Create a post (`status`: `draft` or `published`; optional `cover_image`, multipart) |
| GET | `/posts/{id}/` | – | One post (drafts only for their author) |
| PUT / PATCH / DELETE | `/posts/{id}/` | author | Edit / delete |
| POST | `/posts/{id}/publish/` · `/unpublish/` | author | Change status |
| GET | `/posts/mine/` | ✔ | Your posts incl. drafts. `?status=` + same filters |
| GET | `/authors/` | – | Authors with published post counts |
| GET | `/authors/top/` | – | Top five authors by published posts |

**Images:** `cover_image` and `avatar` come back as absolute URLs (or `null`). Upload with `multipart/form-data`; send JSON `null` to remove. JPG/PNG/WebP up to 5 MB. Files are stored in `backend/media/` and served at `/media/` while `DEBUG=True`.

Full details with examples are in [`docs/api.html`](docs/api.html).

---

## Deployment

| Part | Platform | Notes |
|---|---|---|
| React app | Cloudflare Pages (`quill-blog`) | Static build; `VITE_API_URL` is baked in at build time |
| Django API | Render web service (`quill-api`) | Defined in [`render.yaml`](render.yaml); redeploys on every push to `main` |
| PostgreSQL | Render Postgres (`quill-db`) | Private to Render; Django reads `DATABASE_URL` |
| Uploaded images | Cloudflare R2 (`quill-media`) | django-storages S3 backend; Render's free disk is wiped on restart |

The API's build runs `pip install` and `collectstatic` (WhiteNoise serves admin/Swagger assets); start-up runs `migrate`, `seed` (idempotent) and `gunicorn`. Hosting-only settings are all environment variables, listed in [`backend/.env.example`](backend/.env.example); the code is identical locally and in production.

Redeploy the frontend after a change:

```powershell
cd frontend
$env:VITE_API_URL="https://quill-api-mvxm.onrender.com/api"; npm run build
npx wrangler pages deploy dist --project-name quill-blog --branch main
```

## Project structure

```
backend/
  config/      settings & root URLs
  accounts/    custom User, auth endpoints, username-or-email login backend
  posts/       Post model & QuerySet, ViewSets, serializers, filters, pagination, permissions, seed command
  tests/       pytest suite
frontend/src/
  api/         axios client (JWT refresh) + typed endpoints
  context/     AuthProvider / useAuth
  hooks/       TanStack Query hooks, debounce, theme
  lib/         zod schemas, error helpers, formatting
  components/  reusable UI (+ ui/ generated by shadcn)
  pages/       Explore, PostDetail, MyPosts, Create/Edit, Profile, Login/Register
docs/          HTML documentation
```

## Key design decisions

- **Custom user model** (`AbstractUser` + `full_name`, unique `email`, timestamps), created before the first migration.
- **`published_at` is maintained in `Post.save()`**, so every code path stays consistent.
- **No N+1 queries:** `select_related("author")` on every post list. Tests assert the feed takes exactly 2 queries and top-authors exactly 1.
- **Indexes** on `(status, published_at DESC)` for the public feed and `(author, status)` for “My posts”.
- **Someone else's draft returns 404**, not 403, so its existence isn't revealed.
- **JWT with rotation and blacklist**; the frontend refreshes transparently on a 401, sharing one refresh between requests that fail at the same moment.
- **Images are real data:** `ImageField`s with shared validators (`config/images.py`); replaced uploads are deleted, while the shared seed photos are never deleted.
- **Calm, modern UI:** Manrope/Inter type, one accent colour, one search box with filters behind a panel (shown as removable chips when active), and an article layout capped at a readable line length.
- **Filters live in the URL** (shareable, back-button friendly); server data lives in TanStack Query and is invalidated after each change.
