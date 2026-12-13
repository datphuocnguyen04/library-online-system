# Moving library-online-system to AWS: step-by-step guidance

This file records **what was done, why, and how to repeat, check or undo each step**.
It was written while the work was carried out on branch `aws-migration` (December 2026).

| Item | Value |
|---|---|
| AWS project / account | `950801851561` (Free plan, $100 credits, plan ends 2027-06-13) |
| Selected Region | `ap-southeast-2` (Sydney). Confirm it in AWS Settings > View all projects > Overview > Additional Info > Region |
| CLI profile | `dat-nguyen` (`~/.aws/config`) |
| Hosting | AWS Amplify Gen 3 (Next.js SSR) |
| Database | Amazon RDS for PostgreSQL 17 (`library-db`, `db.t4g.micro`) |
| Scheduled jobs | Amazon EventBridge (schedule rules to API destinations) |
| Deploys | Amplify Git connection to GitHub `main` |

> Secrets are never written in this file. Wherever you see `<…>`, the value lives in
> Amplify secrets, Secrets Manager or your local `.env.local`.

---

## Step 0: Preparation

**What:** created branch `aws-migration`, so `main` stays as it was until you merge.

```bash
git checkout -b aws-migration
```

**Undo:** `git checkout main && git branch -D aws-migration`.

---

## Step 1: Fix the login cookie (critical security fix)

**Problem found:** after login, the app stored the user as plain JSON in the `session_user` cookie,
and the middleware and every API trusted it. Anyone could edit the cookie in the browser to
`{"role":"admin"}` and become an admin.

**What changed:**

- `lib/session.ts` (new): the cookie value is now `base64url(json).HMAC-SHA256(json, SESSION_SECRET)`.
  - `signSession(user)`: used where the cookie is written (`auth/login`, `admin/profile`, `student/profile/update`).
  - `verifiedSessionJson(value)` / `verifySession(value)`: return the user only if the signature matches.
    An edited, fake or old unsigned cookie counts as "not signed in".
  - Uses Web Crypto, so the same code runs in API routes and in the proxy (middleware).
- The ~25 API routes that read the cookie now call `verifiedSessionJson(...)` before `JSON.parse`. The change is one line per route.
- **Second problem found:** the middleware only protected the *pages* `/admin` and `/student`, not the APIs.
  `/api/admin/loans`, `/api/admin/reports`, `/api/admin/reservations` (and `/cancel`) and
  `/api/student/reports/[id]` had **no login check at all**. The middleware now also guards
  `/api/admin/*` (admin only, JSON 403) and `/api/student/*` (signed in, JSON 401).
- `app/api/student/reports/[id]` now returns a report only to its owner (or an admin).
- `middleware.ts` was renamed to `proxy.ts` (`export function proxy`), the name Next.js 16 uses.
  Noisy per-request `console.log`s were removed (they would fill CloudWatch Logs).

**New required variable:** `SESSION_SECRET`, a random string of at least 32 characters. Generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

**Side effect:** everybody has to sign in once more after the deploy, because old cookies aren't signed. Passwords don't change.

**Checked (locally, `next start`):**

| Request | Result |
|---|---|
| `/api/admin/loans` with no cookie | 401 |
| `/api/admin/loans` with a forged `{"role":"admin"}` cookie | 401 |
| `/api/admin/reservations` with a fake signature | 401 |
| `/admin/dashboard` with a forged cookie | 307 to `/login` |
| `/admin/dashboard` with a correctly signed admin cookie | 200 |
| `/api/student/me` with a correctly signed student cookie | 200 |
| `/api/admin/loans` with a correctly signed **student** cookie | 403 |

---

## Step 2: Lock down the scheduled-job endpoints

**Problem found:** `/api/scheduled/due-date-check` had no protection, so anyone could trigger
reminder emails. `/api/cron/expire-priority` took its secret in the URL (`?secret=`), and URLs end up in logs.

**What changed:** `lib/cron.ts` (new) with `isAuthorizedCron(request)`. Both routes now require the header

```
Authorization: Bearer <CRON_SECRET>
```

and refuse **every** call when `CRON_SECRET` is not set (constant-time comparison).
`due-date-check` is still `GET`, `expire-priority` is still `POST`.

**Checked:** no token, old `?secret=` style, or a wrong bearer: all 401.

**Manual call (for testing):**

```bash
curl -X POST -H "Authorization: Bearer <CRON_SECRET>" https://<your-app-url>/api/cron/expire-priority
curl        -H "Authorization: Bearer <CRON_SECRET>" https://<your-app-url>/api/scheduled/due-date-check
```

---

## Step 3: Small fixes needed before deploying

| Change | Why |
|---|---|
| `next` 16.0.10 to **16.5.1** (and `eslint-config-next`) | The Amplify Gen 3 Next.js adapter supports 16.2+ cleanly (it warns on 16.0/16.1) |
| Removed native `bcrypt` (+ `@types/bcrypt`). `reset-password` now uses `bcryptjs` | The rest of the app already used `bcryptjs`. Native modules can break serverless builds. The hashes are compatible |
| `app/reset-password/page.tsx`, `app/verify-otp/page.tsx` wrapped in `<Suspense>` | Next.js 16.5 refuses to build a page that calls `useSearchParams()` without one |
| `lib/db.ts`: small pool (`max 5`, `DB_POOL_MAX` overrides), timeouts, TLS for RDS | Serverless runs many instances, and a `db.t4g.micro` has limited connections |
| `lib/rds-ca.ts` (new): Amazon RDS root CAs for ap-southeast-2 | Node doesn't trust the RDS CA by default. With this the app **verifies** the DB certificate (`rejectUnauthorized: true`) instead of turning checking off. Any `sslmode=` in `DATABASE_URL` is ignored for RDS hosts, because the driver would otherwise override these settings |

**Checked:** `npm run build` passes, `npx tsc --noEmit` passes. `npm run lint` still reports
problems that were there before (mostly `any` types and `<img>`); none of them come from the new files.

---

## Step 4: Database on Amazon RDS for PostgreSQL

**Why RDS:** `schema.sql` uses `pg_trgm`, `unaccent`, foreign keys and sequences, and the code uses plain `pg`.
RDS runs the existing schema with no rewrite. (Aurora DSQL and the Amplify-managed Postgres would have meant
rewriting the schema and data code.)

**What was created (ap-southeast-2, tagged `project=library-online-system`):**

| Resource | Setting |
|---|---|
| Security group `library-rds-sg` (`sg-0939398e7f32ddb8c`, default VPC) | Inbound TCP 5432 from `0.0.0.0/0` (see trade-off below) |
| DB instance `library-db` | PostgreSQL **17.9**, `db.t4g.micro`, 20 GB gp3, **encrypted**, Single-AZ, **deletion protection on**, auto minor upgrades |
| Database name | `librarydb` (`library` is a reserved word on RDS) |
| Master user | `library_admin`, password **generated and kept by Secrets Manager** (`ManageMasterUserPassword`) |
| TLS | `rds.force_ssl = 1` (PostgreSQL 17 default parameter group); the app and psql use `verify-full` |
| Backups | Automated, **1 day**: the Free plan refuses more (`FreeTierRestrictionError`). Upgrading the plan allows 7+ |
| Endpoint | `library-db.cn664yce4c6z.ap-southeast-2.rds.amazonaws.com:5432` |

**Trade-off: public endpoint.** Amplify's servers have no fixed IP addresses, and the app must also reach
Gemini and the email providers. A private database would need Amplify's VPC connector **plus a NAT gateway (about $35–45/month)**.
To stay inside the Free plan, the database is reachable from the internet but protected by enforced, verified TLS,
a 32-byte random password and a least-privilege login. The upgrade path is listed under *Next steps*.

**Data load.** `data.sql` had been edited by hand: the books, settings and users rows were commented out, and the
loans/reports/notifications/OTP/reservations rows were deleted, leaving 5 empty `COPY` headers that break `psql`.
A small filter repaired it while streaming, without changing the file:

```bash
# Drops "ALTER ... OWNER TO" (no 'postgres' role on RDS), drops the 5 empty COPY headers,
# un-comments the books/settings/users blocks and adds missing "\." terminators.
awk -f clean-dump.awk data.sql | psql -v ON_ERROR_STOP=1 --single-transaction -f -
psql -f migrations/add_priority_to_reserves.sql      # already applied, safe to re-run
```

Result: **12 books, 3 users, 1 settings row**, 8 tables, extensions `pg_trgm` + `unaccent`. Loans, reservations,
reports and notifications start empty, because that data was not in the dump.

**App login `library_app` (least privilege):** `SELECT/INSERT/UPDATE/DELETE` on tables, `USAGE/SELECT/UPDATE` on sequences,
default privileges for future tables, **no CREATE**. Its password is random and only exists inside `DATABASE_URL`
(an Amplify secret).

**How to connect yourself (psql 16+):**

```bash
# 1. CA bundle (public): https://truststore.pki.rds.amazonaws.com/ap-southeast-2/ap-southeast-2-bundle.pem
# 2. master password (prints a secret: only in your own terminal)
aws secretsmanager get-secret-value --secret-id 'rds!db-81f7f75a-c723-486b-966a-8cc38bb2182a' \
  --query SecretString --output text --profile dat-nguyen --region ap-southeast-2
# 3. connect
psql "host=library-db.cn664yce4c6z.ap-southeast-2.rds.amazonaws.com port=5432 dbname=librarydb \
      user=library_admin sslmode=verify-full sslrootcert=ap-southeast-2-bundle.pem"
```

**Browsing the data safely (read-only login).** A login `library_readonly` can only `SELECT`
(its sessions are also read-only: `DELETE`/`UPDATE` fail with "cannot execute ... in a read-only transaction").
On this PC:

- `%APPDATA%\postgresql\root.crt`: Amazon RDS CA certificates, used by psql/pgAdmin for `sslmode=verify-full`
- `%APPDATA%\postgresql\pgpass.conf`: the read-only password (never typed or shown)
- `Documents\pgadmin-library-aws.json`: pgAdmin connection. Import it with **pgAdmin → Tools → Import/Export Servers → Import**

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" "host=library-db.cn664yce4c6z.ap-southeast-2.rds.amazonaws.com dbname=librarydb user=library_readonly sslmode=verify-full"
```

To change its password, run `ALTER ROLE library_readonly PASSWORD '...'` as `library_admin` and update `pgpass.conf`.
To remove it: `DROP OWNED BY library_readonly; DROP ROLE library_readonly;`.

**Schema changes from now on:** put a new file in `migrations/`, take a manual snapshot first
(`aws rds create-db-snapshot --db-instance-identifier library-db --db-snapshot-identifier before-<name>`),
then run it as `library_admin`.

**Undo:** `aws rds modify-db-instance --db-instance-identifier library-db --no-deletion-protection --apply-immediately`,
then `aws rds delete-db-instance --db-instance-identifier library-db --final-db-snapshot-identifier library-db-final`,
then `aws ec2 delete-security-group --group-id sg-0939398e7f32ddb8c`.

---

## Step 4b: Copy the local database to production (2026-12-13)

**Why:** `data.sql` was an old snapshot (3 users). Your laptop database (`localhost:5432/postgres`) had 6 users,
including accounts created later such as `student1@troylib.test`, so they got "Account does not exist" on production.
Both databases had **identical structure** (65 columns), so only the data was copied.

**Important:** the app on AWS always uses RDS (`DATABASE_URL` in Amplify), while `npm run dev` uses the database in
`.env.local`. Users or books you add locally **do not appear on production** (and the other way round).
Use the production admin page for real data, or repeat this copy.

```bash
# 1. safety snapshot (undo point)
aws rds create-db-snapshot --db-instance-identifier library-db --db-snapshot-identifier before-local-sync-2026-12-13
# 2. export local data only
pg_dump "<local DATABASE_URL>" --data-only --schema=public --no-owner --no-privileges -f local-data.sql
# 3. replace RDS data in ONE transaction (all or nothing), as library_admin, sslmode=verify-full
{ echo "TRUNCATE public.issue_reports, public.loans, public.notifications, public.otp_codes, public.reserves, public.settings, public.users, public.books RESTART IDENTITY CASCADE;"; cat local-data.sql; } \
  | psql -v ON_ERROR_STOP=1 --single-transaction -f -
# 4. delete local-data.sql afterwards (it contains personal data)
```

**Result:** RDS has 6 users, 12 books, 1 settings row. Production login finds `student1@troylib.test`.

**Undo:** restore the snapshot `before-local-sync-2026-12-13` into a new instance
(`aws rds restore-db-instance-from-db-snapshot`), or delete it when no longer needed:
`aws rds delete-db-snapshot --db-snapshot-identifier before-local-sync-2026-12-13`.

---

## Step 5: Hosting on AWS Amplify Gen 3

**Why Amplify Gen 3:** it's the AWS-recommended way to host a Next.js SSR app: one CLI builds and deploys it,
with HTTPS, a CDN, a managed firewall (WAF) and preview/production environments, free on the Basic plan.

```bash
aws amplifygen3 create --name library-online-system   # wrote amplify.jsonc, added /.amplify/ to .gitignore
```

`amplify.jsonc` (committed):

```jsonc
{ "name": "library-online-system",
  "env": { "production": {}, "preview": {} },
  "deploy": { "install": "npm ci", "build": "npx @aws-amplifygen3/adapter-nextjs", "output_directory": ".amplify" } }
```

**Settings and secrets** (set with `aws amplifygen3 var set`, secrets piped on stdin, never in files):

| Variable | Kind | Environments | Note |
|---|---|---|---|
| `DATABASE_URL` | secret | preview, production | `library_app` on RDS. **Both environments share one database** (see Next steps) |
| `SESSION_SECRET`, `OTP_SECRET`, `CRON_SECRET` | secret | each | **Newly generated, different per environment** (not your local values) |
| `EMAIL_HOST`, `EMAIL_PORT`, `MAIL_FROM_EMAIL`, `MAIL_FROM_NAME`, `ADMIN_EMAIL` | plain | both | Copied from `.env.local` |
| `GEMINI_API_KEY`, `MAILTRAP_TOKEN`, `EMAIL_USER`, `EMAIL_PASS` | secret | — | **Not set: empty in your `.env.local`.** AI chat and outgoing email (OTP, reminders) don't work until you set them |
| `MAILTRAP_SANDBOX_ID` | plain | preview only | Was empty locally. Never set it on production (it diverts real email to the test inbox) |

Add a missing secret, then redeploy (variables apply at the next deployment):

```bash
printf %s "<value>" | aws amplifygen3 var set GEMINI_API_KEY --secret -e preview -e production
aws amplifygen3 deploy                 # preview
aws amplifygen3 deploy -e production   # production
```

**Security headers** (`next.config.ts` `headers()`, because Amplify has no headers setting): HSTS (2 years), `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and a minimal CSP
(`frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`) that doesn't break Next.js scripts.

**Deployed:**

| Environment | URL |
|---|---|
| preview | https://preview-rwp5--library-online-system.amplify.app |
| **production** | **https://library-online-system.amplify.app** |

**Checked on the live sites:** pages load (headless browser: home, login, about, support, forgot-password; dashboards
redirect to login when signed out, and a wrong password shows "Incorrect password"); book search returns the 12 books from RDS;
a forged admin cookie gets 401/redirect; the job endpoints refuse calls without the token; the headers are present.

**Undo / roll back:** `aws amplifygen3 rollback --env production` (previous deployment), or delete the app with
`aws amplifygen3 app delete --app library-online-system`.

---

## Step 6: Automatic deploys from GitHub (CI/CD)

**Why Amplify's Git connection instead of CodePipeline:** for one app, it gives the same push-to-deploy with nothing extra to run or pay for.

The changes were committed on `aws-migration`, pushed, and pull request **#1** into `main` was opened
(https://github.com/datphuocnguyen04/library-online-system/pull/1).

**Still to do (needs your browser, once):** the CLI answered `GitHub account 'datphuocnguyen04' is not connected to Amplify`.

1. Open https://ap-southeast-2.console.aws.amazon.com/amplifygen3/create?provider=github&region=ap-southeast-2&source=git
   and install the **AWS Amplify GitHub App** on `datphuocnguyen04` (you can limit it to this repository).
2. Then run:

```bash
aws amplifygen3 app edit --git https://github.com/datphuocnguyen04/library-online-system --git-branch main --profile dat-nguyen --region ap-southeast-2
```

From then on: **every push to `main` deploys production** (no prompt), and pushes to other branches deploy preview.
GitHub access is authorized once through the link the CLI prints.

**Recommended flow:** work on a branch → push (deploys preview) → check the preview URL → merge the PR into `main` (deploys production).

**Undo:** `aws amplifygen3 env edit --deploy-on-push disable --env production` (stops production auto-deploys only).

---

## Step 7: Scheduled jobs with Amazon EventBridge (replaces cron-job.org)

**How it works:** an EventBridge **rule** fires on schedule → it calls an **API destination** (the job URL) →
the **connection** adds `Authorization: Bearer <CRON_SECRET>` (stored by EventBridge in Secrets Manager).

| Resource | Value |
|---|---|
| Connection `library-cron-auth` | API key auth, header `Authorization` = `Bearer <production CRON_SECRET>` |
| API destination `library-expire-priority` | `POST https://library-online-system.amplify.app/api/cron/expire-priority` |
| API destination `library-due-date-check` | `GET https://library-online-system.amplify.app/api/scheduled/due-date-check` |
| Rule `library-expire-priority` | `rate(1 hour)` |
| Rule `library-due-date-check` | `cron(0 1 * * ? *)`: 01:00 UTC = **08:00 Vietnam time** |
| IAM role `library-eventbridge-cron` | Trusted by `events.amazonaws.com` (same account only); may only `events:InvokeApiDestination` on these two destinations |
| Retry policy | 2 retries within 1 hour |

EventBridge waits at most **5 seconds** for a response, which is fine for these short jobs.

**Checked:** a temporary test rule invoked `library-expire-priority` once: CloudWatch `Invocations = 1`,
`FailedInvocations = 0`; the endpoint answered `{"message":"No expired priorities found","processed":0}`. The test rule was deleted.
**Turn off cron-job.org** if it still calls the old Vercel URLs.

**If you change the production `CRON_SECRET`,** update the connection too:
`aws events update-connection --name library-cron-auth --authorization-type API_KEY --auth-parameters 'ApiKeyAuthParameters={ApiKeyName=Authorization,ApiKeyValue=Bearer <new>}'`.

**Undo:** `aws events remove-targets --rule <rule> --ids api`, `aws events delete-rule --name <rule>` (both rules),
`aws events delete-api-destination --name <name>` (both), `aws events delete-connection --name library-cron-auth`,
then delete the role's inline policy and `aws iam delete-role --role-name library-eventbridge-cron`.

---

## Step 7b: Keep passwords out of the browser's developer tools

**Why:** in the Network tab, the login request showed the password in plain text. HTTPS already protects it on
the network, but you wanted it hidden from developer tools, screenshots and screen-sharing too.

**How it works:**

1. The form calls `GET /api/auth/challenge` and gets the server's **RSA public key** and a **challenge**
   (`<expiry>.<random nonce>.<HMAC signature>`, valid **60 seconds**).
2. The browser encrypts `{"n": nonce, "p": password}` with **RSA-OAEP-SHA256** (Web Crypto, `lib/encryptPasswords.ts`).
3. The server (`lib/secureField.ts`) checks the challenge signature and expiry, decrypts with the **private key**,
   and checks that the nonce inside matches. Then the usual bcrypt logic runs. **Plain-text passwords are refused.**

The Network tab now shows, for example:

```json
{ "email": "admin@gmail.com", "password": "lL2vVW3YywoTXIvuSmUCIJVy...(344 chars)", "challenge": "1797170471695.vLql4SV7..." }
```

**Forms covered:** login, reset password, student change password, admin change password, admin add/edit user
(empty password on edit still means "unchanged"). Passwords are limited to 128 characters.

**New secret `LOGIN_PRIVATE_KEY`** (RSA-2048, base64 PKCS#8 DER): a **different key** in `.env.local`, preview and production.
To rotate it (users aren't affected):

```bash
node -e "const {generateKeyPairSync}=require('crypto');process.stdout.write(generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'der'}).toString('base64'))" \
  | aws amplifygen3 var set LOGIN_PRIVATE_KEY --secret -e production
aws amplifygen3 deploy -e production
```

**Checked on preview:** encrypted wrong password → 401 "Incorrect password"; plain-text password, ciphertext reused
with another challenge, edited expiry, garbage, and a challenge older than 60 s → all 400. In a real browser,
the typed password does **not** appear in the login request.
Not tested in a browser: the change-password, reset and admin user forms (they need a signed-in account or an OTP email);
they use the same helper and server check as the login.

**What this is and isn't:** it keeps passwords out of developer tools, logs and screenshots. It doesn't add protection
on the network beyond HTTPS, and someone using a debugger on their *own* browser can still see what *they* typed.
Within its 60 s window a captured ciphertext could be replayed; for passwords that never leave the device, see passkeys or Cognito under *Next steps*.

---

## Step 7c: Load test: 100 logins at the same moment (2026-12-13)

**Run it:** `npm run test:load` (file `tests/load/login-load.mjs`). It acts like 100 browsers pressing *Log in*
at the same instant (challenge + RSA-encrypted password, like the real form). By default it uses a wrong password,
so the server does the full work but creates no session. Target: **p95 <= 1 s, max <= 2 s, 0 errors**.
Settings: `LOAD_BASE_URL`, `LOAD_USERS`, `LOAD_P95_MS`, `LOAD_MAX_MS`, `LOAD_JUDGE=warm|cold`.

> ⚠️ Preview and production share the same database. Run the test at quiet times.

It sends two bursts: **cold** (AWS must start ~100 new app copies) and **warm** (copies already running).

**What we found and fixed:**

| | Errors | p95 | max |
|---|---|---|---|
| Before (pool 5, DB limit 79) | 8–23 per run ("remaining connection slots are reserved") | ~2.0 s | ~2.1 s |
| + app connection fix (`lib/db.ts`) | 0–2 | 1.5–3.7 s | up to 5 s |
| + DB limit 150 (cold burst) | 0 | ~1.25–1.9 s | ~1.3–1.9 s |
| + DB limit 150 (**warm burst**) | **0** | **~0.65–0.86 s** | **~0.67–1.1 s** |

- **Cause:** every simultaneous login runs in its own app copy with its own DB connection; `db.t4g.micro` allowed only 74.
- **`lib/db.ts`:** max 2 connections per copy (`DB_POOL_MAX`), idle ones closed after 3 s, and if PostgreSQL says it is
  full (error 53300) the request waits and retries for about 3 s instead of failing.
- **RDS parameter group `library-pg17`:** copy of `default.postgres17` with `max_connections = 150`
  (`rds.force_ssl = 1` kept). Needed a reboot (~1 minute of downtime). Undo: attach `default.postgres17` and reboot.
- **Cold burst** (the first wave after a quiet period) is still ~1.3 s at p95: about 0.25 s of it is the distance
  Vietnam → Sydney, the rest is AWS starting new copies + new TLS DB connections. Options if that matters: a bigger
  DB class, or keeping the app warm; RDS Proxy needs a VPC + NAT (~$35–45/month).

---

## Step 8: Well-Architected review (quick)

A quick (capability-level) review against the **live** framework (7 units, 57 capabilities, 261 best practices)
was run on the code and the deployed setup. The full report is `aws-well-architected-review-report.md`, **kept out of git** (confidential).

**Overall maturity: 2.3 / 5.** Strengths: forged sessions and open APIs fixed, encryption at rest and in transit (verified TLS),
secrets out of code, least-privilege DB user, automated immutable deploys, minimal cost.

**Fixed during this migration:** forgeable admin cookie, unauthenticated admin/student APIs, open job endpoints,
report readable by anyone (IDOR), and debug logging of every user's details at login (removed from `auth/login`).

**Do first (open):**

1. **Password-reset OTP brute force + email enumeration (High).** Unlimited guesses at a 6-digit code (10 min) and
   "Email does not exist" messages make admin account takeover possible. Fix: invalidate a code after 5 wrong tries,
   rate-limit `login`/`send-otp`/`verify-otp`, and use one generic message.
2. **Dependencies (High advisories):** `nodemailer` (SMTP command injection) and `source-map-js`: run `npm update nodemailer && npm audit fix`.

**Plan:** CloudWatch alarms (RDS CPU, storage, connections; EventBridge failures) to an SNS email + a CloudTrail trail;
a separate preview database; snapshots before migrations; Playwright smoke tests before production deploys; private DB (VPC connector + NAT) when budget allows.
**Quick wins:** escape user input in email HTML, an AWS Budget ($5/month, 80% alert), purge expired OTP rows,
fix the `/contact` link on `/support` (404).

---

## Costs (ap-southeast-2, Free plan)

| Item | Cost |
|---|---|
| Amplify Gen 3 hosting + builds | Free on the Basic plan at this traffic |
| RDS `db.t4g.micro` + 20 GB gp3 + 1-day backups | Free-tier sized; covered by the $100 credits (list price roughly $15–20/month) |
| Secrets Manager: RDS master secret + EventBridge connection secret | About $0.40 each per month (covered by credits) |
| EventBridge rules + API destinations | About 750 calls/month, fractions of a cent |
| Data transfer, CloudWatch Logs | Small at this traffic |

The Free plan ends **2027-06-13** (or when the credits run out). Check usage in **AWS Settings > Billing**.
If AWS resources suddenly return "Access Denied", check whether a spend limit paused the project.

---

## Day-to-day commands

```bash
aws login --profile dat-nguyen                     # when credentials expire
export AWS_PROFILE=dat-nguyen AWS_REGION=ap-southeast-2
aws amplifygen3 deploy                             # deploy working tree to preview
aws amplifygen3 deploy -e production               # deploy to production (or merge to main)
aws amplifygen3 var list -e production             # settings (secrets masked)
aws amplifygen3 rollback --env production         # roll back production
```

Locally, `.env.local` now also needs `SESSION_SECRET` (it was added for you) and still points at your local database.

---

## Next steps (recommended order)

1. Fix the OTP brute force and update `nodemailer` (Step 8, Do first).
2. Set `GEMINI_API_KEY` and the email secrets so AI chat, OTP and reminders work.
3. Add alarms, a CloudTrail trail and a budget.
4. Give preview its own database (today preview tests change production data).
5. Merge the pull request into `main`.
6. When the plan allows: 7-day backups, Multi-AZ, and a private DB (VPC connector + NAT).
7. **Cognito (optional, not done):** replacing the custom login means rewriting `auth/login`, `proxy.ts` and ~25 routes, and
   **every user must reset their password**, because bcrypt hashes can't be imported. Worth it if you need MFA, social sign-in or self-service sign-up.

---

## Clean-up (delete everything)

In this order (the database first has deletion protection removed):

```bash
export AWS_PROFILE=dat-nguyen AWS_REGION=ap-southeast-2
# 1. schedules (Step 7 undo)    2. Amplify app
aws amplifygen3 app delete --app library-online-system
# 3. database + security group (Step 4 undo)
```

A final snapshot (`library-db-final`) keeps the data and costs a little per GB-month; delete it once you no longer need it.
