# KaamWala Web (PWA)

Next.js 15 (App Router) progressive web app for the skills marketplace. It is bilingual (Hindi first, English toggle), mobile first, installable, and talks to the NestJS API in `skills-marketplace-api`.

> "KaamWala / कामवाला" is a placeholder brand. Change it in `src/lib/i18n/dictionaries.ts`, `src/app/manifest.ts` and `scripts/make-icons.py`.

## Run locally

```bash
# 1. API first (see its README): Postgres, migrations, SEED, then `npm run start:dev` on :3000, OTP_CHANNEL=console
# 2. Web
cp .env.example .env
npm install
npm run dev            # http://localhost:3001
```

Sign in with Google (set `NEXT_PUBLIC_GOOGLE_CLIENT_ID`; see "Google sign-in" below). Google emails in the API's `SUPER_ADMIN_EMAILS` become super admin.

For local testing with many accounts, turn on the developer phone login: `NEXT_PUBLIC_PHONE_LOGIN=true` here and `PHONE_LOGIN_ENABLED=true` in the API. A "Developer login" box then appears under the Google button, the OTP is shown on screen, and phones in `SUPER_ADMIN_PHONES` become super admin. Both switches stay off in production.

| Script | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js on port 3001 |
| `npm run lint` | TypeScript check |
| `npm test` | Unit tests (RBAC rules, token decoding, Hindi/English dictionary parity) |
| `npm run smoke` | End-to-end flow through the real app and API: worker signup → listed → customer search → reveal → outcome → review → refresh/logout → admin. Dev only, never against production. |
| `npm run icons` | Regenerate PWA icons |

### Deploying

Production runs on **Vercel** (Vercel's GitHub integration deploys `main`; pull requests get preview URLs). GitHub Actions (`.github/workflows/ci-cd.yml`) runs type-check, unit tests and the production build on every push. The Vercel settings, environment variables and the API server setup are in the API repo: `deploy/README.md` (section 4). The Dockerfile stays for local or self-hosted use.

### Docker (local)

```bash
# from skills-marketplace-web/, with skills-marketplace-api/ next to it
docker compose -f ../skills-marketplace-api/docker-compose.yml -f docker-compose.yml up --build
```

The image uses Next's `standalone` output, runs as a non-root user and needs no `node_modules` at runtime.

## Environment

| Variable | Example | Notes |
| --- | --- | --- |
| `BACKEND_URL` | `http://localhost:3000/api/v1` | Server-side only. The browser never calls the API directly. |
| `APP_ORIGIN` | `http://localhost:3001` | Used for the CSRF Origin check. Set it to the public https URL in production. |
| `ACCESS_TOKEN_TTL_MIN` | `15` | Must match the API |
| `REFRESH_TOKEN_TTL_DAYS` | `90` | Must match the API |
| `NEXT_PUBLIC_MEDIA_HOST` | `media.example.com` | R2 public host for worker photos (build time) |
| `INTERNAL_API_SECRET` | long random string | Same value as the API's `INTERNAL_API_SECRET`: lets the API trust the visitor IP the web app passes on (per-person rate limits) |
| `NEXT_PUBLIC_PHONE_LOGIN` | `false` | Developer phone-OTP login on the login screen (local testing only) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | `123…apps.googleusercontent.com` | Google sign-in button (build time). Same value as the API's `GOOGLE_CLIENT_ID`. Empty = no button |
| `REVALIDATE_SECRET` | long random string | Optional. Enables `POST /api/revalidate` (header `x-revalidate-secret`) to clear cached categories, locations and agreement right away. Disabled when empty. |

## Architecture

```
Browser ──(cookies only)──► Next.js ──(Bearer token)──► NestJS API
              │                 ├─ middleware.ts      refresh + route RBAC
              │                 ├─ /api/auth/*        login / refresh / logout → set httpOnly cookies
              │                 ├─ /api/bff/*         proxy for client actions (adds token, retries once on 401)
              │                 └─ Server Components  fetch the API directly with the cookie's token
              └─ sw.js (service worker)
```

```
src/
  app/            routes only: thin pages that compose features
    (public)      /, /search, /workers/[id], /join, /login
    contacts/     customer
    worker/       worker: home, onboarding, leads, reviews, invite
    admin/        staff: overview, moderation, users, referrals, settings
    api/auth, api/bff
  features/       one folder per domain (auth, search, leads, reviews, worker, onboarding, admin, account…)
                  each has api.ts (server data) + client components
  components/     ui/ (Button, Card, Sheet…) and layout/ (TopBar, BottomNav, AppShell)
  lib/            auth (cookies, jwt, roles), rbac.ts, api (server/client fetchers), i18n, hooks
```

### Auth and tokens
- Both tokens live in **httpOnly** cookies (`sm_at` access, `sm_rt` refresh). They are `SameSite=Lax` and `Secure` in production. JavaScript never sees a token, so an XSS bug cannot steal one.
- `middleware.ts` refreshes the session before a page renders when the access token is missing or about to expire, and passes the new cookie to Server Components in the same request.
- The API rotates refresh tokens and detects reuse. A 30-second grace window lets parallel tabs or prefetches refresh at the same moment without being treated as theft.
- Every state-changing route checks the `Origin` header (CSRF). The BFF refuses `auth/*` paths, so the refresh token can only be used by `/api/auth/refresh`.

### Role-based access
Route rules live in one file, `src/lib/rbac.ts`, and are unit-tested:

| Path | Who |
| --- | --- |
| `/`, `/search`, `/workers/*`, `/join` | everyone |
| `/login` | logged-out only |
| `/onboarding`, `/account`, `/notifications` | any logged-in user |
| `/contacts` | customer |
| `/worker/*` | worker |
| `/admin/*` | ops_admin, analyst, super_admin (moderation and settings are ops/super only; payments are super only) |

A user can be both a worker and a customer. A user with no role yet is sent to `/onboarding/role`. The UI hides what a role cannot do, but **the API is the real gate**: every endpoint re-checks roles, so a hand-crafted request gets a 403.

### Caching strategy
| Data | Where | Rule |
| --- | --- | --- |
| Categories / skills | Next data cache | `revalidate: 3600`, tag `catalog` |
| States / cities / areas | Next data cache | `revalidate: 86400`, tag `locations` |
| Worker agreement | Next data cache | `revalidate: 600`, tag `agreements` |
| Public worker profile and reviews | Next data cache | `revalidate: 60` |
| Search results, anything personal (me, leads, admin) | — | `no-store`, always fresh |
| `/_next/static/*` | Service worker + HTTP | cache-first (hashed file names, immutable) |
| Images and worker photos | Service worker | stale-while-revalidate, max 80 entries |
| Page navigations | Service worker | network-first. Only public pages (home, search, profiles) are kept for offline, never personal pages on shared phones |
| `/api/*`, RSC requests | — | never cached |

An **empty** list is never treated as final: if the cached categories or locations are empty (for example, the site was opened before the database was seeded), the app asks the API again, so seeded data appears immediately.
To push other changes right away, for example after an admin edits categories:
`curl -X POST http://localhost:3001/api/revalidate -H "x-revalidate-secret: $REVALIDATE_SECRET"` (add `?tag=catalog|locations|agreements` to clear just one).

When offline, the app falls back to `public/offline.html`. Bump `VERSION` in `public/sw.js` to clear old caches.

### i18n
`src/lib/i18n/dictionaries.ts` holds every string in `hi` and `en`. TypeScript enforces matching keys and a unit test checks placeholders. The language is stored in a `lang` cookie (default `hi`) and sent to the API as `x-lang`, so error messages also arrive in the user's language.

### Admin analytics
`/admin` is the analytics dashboard. Use the filters (today / 7 / 30 / 90 days, city) to see:
- headline numbers compared with the previous period
- searches and calls per day (two charts, one measure each)
- which work people want, next to how many workers offer it (▲ = demand per worker at least 1.5× the average)
- share of searches by category
- where to recruit: area × work with many searches but few or no workers
- words people searched that found nobody
- workers getting the most calls
- most active areas and cities
- busiest hours, worker supply and the customer journey

Filters live in the URL, so a view can be shared. To try it with realistic data, run `npm run seed:demo` in the API.

### Google sign-in
1. In Google Cloud Console → APIs & Services → Credentials, create an **OAuth client ID** of type **Web application**.
2. Under **Authorized JavaScript origins**, add `http://localhost:3001` (and your real https domain later). No redirect URI is needed: the button uses a popup.
3. Put the client ID in the API's `GOOGLE_CLIENT_ID` and in this app's `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, then rebuild/restart both.

Google returns a signed ID token. `/api/auth/google` sends it to the API, which verifies it with Google and sets the same httpOnly cookies as the OTP login. Sign-in is Google only. People verify their mobile number by WhatsApp OTP **once**, when they first need it: workers before going live (role screen), customers when they first tap "Show number" (a sheet opens, then the number is shown). After that they're never asked again unless they change the number on the Account page. If the number belonged to an older account, they're signed in to that account and keep their history; the server switches the cookies, so no token reaches the browser.

### Emails
Users can add an email on the Account page (Google users already have one). The API emails:
- the customer when rating opens (24h after the call), with a direct link to the rating page
- the worker when they receive a rating

Without `GMAIL_USER` / `GMAIL_APP_PASSWORD` in the API, emails are only logged (dev).

### Search results
The first 30 results are server-rendered and "Show more" loads 30 at a time. Results are ranked by rating, so workers with no reviews yet come last.

### Feature switches
`src/lib/features.ts` holds features that exist but are hidden. `workerAvailabilityToggle` is off, so workers can't go offline from the app, and every worker with a completed profile is shown to customers. Set it to `true` to bring the button back.

## Not in phase 1 (by design)
Map and pin view, prices and timings, chat, SMS OTP, Google login UI, payments UI (the backend code exists behind the admin switch), push notifications.
