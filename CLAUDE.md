# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A school library web app (students borrow/renew/reserve books; admins manage books, users, loans, reports). Next.js 16 App Router + React 19 + Tailwind 4, talking to PostgreSQL through raw SQL with `pg` (no ORM). AI features (chat, cover-photo search, recommendations) use Google Gemini (`@google/generative-ai`) and `tesseract.js`. Some code comments and strings are in Vietnamese; user-facing messages should be English.

## Commands

```bash
npm run dev              # local dev server on http://localhost:3000 (needs .env.local)
npm run build            # production build
npm run lint             # eslint (flat config, eslint-config-next)
npx tsc --noEmit         # type-check (CI runs this)
npm run test:load        # 100-user login load test against the Amplify preview URL (tests/load/login-load.mjs; env LOAD_BASE_URL, LOAD_USERS, ...)
```

There is no unit-test suite. `test:e2e` / `setup:testdb` scripts exist in package.json but there is no Playwright config or `scripts/` folder, so they don't run. CI (`.github/workflows/ci.yml`, PRs into `main`) runs `npm ci`, `tsc --noEmit`, `npm run build`, and `npm audit --omit=dev --audit-level=critical`. Run type-check and build before proposing a merge.

Database setup: load `schema.sql` into an empty Postgres (needs the `pg_trgm` and `unaccent` extensions for accent-insensitive search). `database/migrations/*.sql` are hand-run SQL updates; they are deliberately **not** in a top-level `migrations/` folder, because Amplify would pick that up.

## Deployment

- Hosted on **AWS Amplify Gen 3** (`amplify.jsonc`, built with `@aws-amplifygen3/adapter-nextjs`) with **Amazon RDS PostgreSQL** in `ap-southeast-2`. The README still describes Vercel; that is out of date.
- **Every push/merge to `main` deploys production.** Work on a branch, open a PR, let CI pass. Other branches deploy to the preview environment (`aws amplifygen3 deploy`). Preview and production share one database.
- Env vars/secrets are set in Amplify (`aws amplifygen3 var set`), not in files. `.env*`, `*.sql` dumps (except `schema.sql` and `database/migrations/`), `*_backup_*.json`, and `guidance.md` are gitignored on purpose because they hold secrets or personal data. Don't commit them.
- Scheduled jobs (`/api/cron/expire-priority`, `/api/scheduled/due-date-check`) are triggered by EventBridge with `Authorization: Bearer <CRON_SECRET>`, checked by `lib/cron.ts`. The README's `?secret=` query form no longer works.

## Architecture

**Request guard: `proxy.ts`** (Next 16's replacement for `middleware.ts`; the README still says middleware). It matches `/admin`, `/student`, `/api/admin`, `/api/student`, `/login`:
- admin areas need `role === 'admin'`; student areas accept student or admin
- pages redirect, APIs get JSON 401/403
- demo sessions are blocked from writes via `isBlockedForDemo`

Routes outside those prefixes (`/api/books/*`, `/api/ai/*`, `/api/auth/*`) are **not** covered by the proxy and must check the session themselves.

**Session: `lib/session.ts`.** The `session_user` cookie is `base64url(json).base64url(HMAC-SHA256)` signed with `SESSION_SECRET` (≥32 chars). It uses Web Crypto so it works in both the proxy and route handlers. In route handlers, read the user like this:
```ts
const json = await verifiedSessionJson((await cookies()).get(SESSION_COOKIE)?.value);
// or: const user = await verifySession(...)
```
Never trust an unsigned cookie.

**Password transport: `lib/secureField.ts` + `lib/encryptPasswords.ts`.**
1. The browser fetches `GET /api/auth/challenge` (RSA public key plus a signed 60-second challenge).
2. It encrypts each password field with RSA-OAEP, using `lib/encryptPasswords.ts`.
3. The server calls `openPasswordFields(body, [...fields])`, which **rejects plaintext passwords**.

Any new form that sends a password (login, reset, profile, admin user create/edit) must follow this pattern. It needs `LOGIN_PRIVATE_KEY` (base64 PKCS#8 DER RSA-2048). Passwords are stored as bcrypt hashes.

**Database: `lib/db.ts`.** Exports one shared `pg` Pool.
- The pool is tiny (`DB_POOL_MAX`, default 2) because the app runs serverless and RDS allows ~74 app connections.
- `connect` is patched to retry with jitter on "too many connections" (code 53300).
- RDS URLs get TLS verified against the bundled CA in `lib/rds-ca.ts`; any `sslmode` in the URL is stripped.

Routes that need transactions use `const client = await pool.connect()` + `BEGIN`/`COMMIT`/`ROLLBACK`. **Always `client.release()` on every path**, including early returns. Use parameterized queries (`$1`) only.

**Demo mode: `lib/demo.ts`, `lib/demoRequest.ts`, `lib/demoReset.ts`, `app/api/auth/demo`.** It is on only when `DEMO_MODE=true`.
- Demo sessions carry `demo: true` in the cookie and last 2 hours.
- The demo admin can only read: the proxy blocks non-GET `/api/admin/*`.
- The demo student can't change their profile or password, and their activity is wiped at each demo start.
- Admin APIs that return other users' emails must mask them for demo requests (`isDemoRequest()` + `maskEmails`). Keep `lib/demo.ts` free of Next.js server imports, because `proxy.ts` imports it.

**Book covers: `lib/coverImage.ts`.** `checkCover()` validates admin-supplied covers. Uploads are data URLs of JPEG/PNG/WebP/GIF, ≤2 MB, with magic bytes checked; SVG is refused. Links must be https and on `COVER_URL_HOSTS`. `next.config.ts` imports the same list for `images.remotePatterns`, so keep that file free of Next imports too.

**Other domain rules, enforced in SQL inside the route handlers:**
- A student can have at most 2 active loans.
- Each loan can be renewed once, and not if someone else has reserved the book.
- Reservations form a queue: `reserves.priority_expires_at` gives the head of the queue an exclusive borrow window, and the expire-priority job advances the queue.
- Library-wide settings (`max_loan_days`, fine per day, maintenance mode) live in the single row `settings WHERE id = 1`.

**Email: `lib/mailer.ts`.** It uses Mailtrap when `MAILTRAP_TOKEN` is set, otherwise SMTP through nodemailer. `MAILTRAP_SANDBOX_ID` diverts all mail to the test inbox, so it must never be set in production. OTP and reset tokens are HMAC-signed with `OTP_SECRET` (`lib/resetToken.ts`).

**Security headers** (HSTS, a minimal CSP, `X-Frame-Options`, and others) are set in `next.config.ts` `headers()`, because Amplify Gen 3 has no headers setting.

**UI layout:**
- `app/student/dashboard` and `app/admin/dashboard` are tabbed single pages that render the tab components in `components/student/*` and `components/admin/*`.
- Those components call the `app/api/**` route handlers with `fetch`.
- Import alias: `@/*` points to the repo root.
