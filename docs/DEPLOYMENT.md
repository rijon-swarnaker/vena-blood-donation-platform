# Deployment Guide — Blood Donation Application

**Project:** Blood Donation Application
**Status:** Beginner-friendly runbook for Vercel + MongoDB Atlas (written before implementation; nothing deployed yet)
**Date:** 19 December 2026
**Governing docs:** `docs/01-requirements.md` … `docs/09-implementation-guide.md`, `docs/DECISIONS.md` (TECH-12, FUT-01). Workspace today: `blood-donation-client/` and `blood-donation-server/` are still empty — **no `package.json`, `vercel.json`, or entry point exists yet**. Wherever this guide names a build command or variable, it is labelled accordingly; copy values from the real files once scaffolding (roadmap Phases 1–3) creates them.

> **How to read the labels:** **[Confirmed]** = fixed by docs 01–09/DECISIONS. **[Suggested name — verify]** = a sensible default you must reconcile with the actual `.env.example`/`config/env.ts` once implemented. ❓ = unresolved decision blocking that step (never guess past it).

---

## 1. Deployment Overview

Keep it simple: two deployments plus a managed database. No Docker, Kubernetes, AWS, or extra infrastructure.

```text
GitHub monorepo: blood-donation-Application/
├── blood-donation-client/     →  Vercel Project A (frontend)
├── blood-donation-server/     →  Vercel Project B (backend API)
├── docs/                      →  design documents (not deployed)
└── README.md                  →  submission overview (live links go here)
```

| Piece | Deploys to | Notes |
|---|---|---|
| Frontend | **Vercel** — Next.js app (`blood-donation-client`) | Standard Next.js build on Vercel; talks only to the backend API |
| Backend | **Vercel** — Express API (`blood-donation-server`) | Runs as a **serverless function behind a Vercel entry point** (§4) — a plain long-running `app.listen()` is *not* assumed to work; see the verification warning there |
| Database | **MongoDB Atlas** managed cluster | Reached only by the backend, via `config/db.ts` (doc 02 §4.3); credentials in server env only |
| Authentication | Better Auth (on the backend) + JWT verification in Express | Exact token/transport mechanics are ❓ D-01/DB-1 — verify once, then set production URLs (§8) |
| Payments / AI / images | Stripe, Gemini API, ImageBB | Called **only** from backend services; keys only in server env (doc 02 §9) |

One consequence of the monorepo layout: you will create **two Vercel projects from the same GitHub repository**, each with a different root directory. That is normal Vercel usage, not a mistake.

## 2. Pre-Deployment Checklist

Do not deploy until every box is true locally (roadmap Phase 13 passes first):

- [ ] Client and server both run locally end-to-end (register → create request → claim → dashboard)
- [ ] Production builds succeed for both apps (run each app’s real build script once — commands come from its `package.json`, §4 step 4 / §5 step 3)
- [ ] Environment variables documented: each app has an up-to-date `.env.example` matching §6; no real secret in git history
- [ ] MongoDB Atlas cluster, least-privilege database user, and network access configured (§3)
- [ ] CORS origins prepared: backend allows exactly the deployed frontend origin (§8)
- [ ] Authentication works cross-origin locally **and** the production URL/trusted-origin values from §8 are ready to set (they differ from localhost — never copy local auth settings blindly)
- [ ] Stripe webhook endpoint reachable in the target environment and its signing secret is the matching environment’s secret (§7)
- [ ] Direct page reloads verified locally on every route, logged in and out (PDF deployment rule; becomes AC-27 live in §9)

## 3. MongoDB Atlas Setup

Do these steps in the MongoDB Atlas console (menu names may vary slightly by Atlas version — follow the console’s current labels):

1. **Create a cluster.** Create a project (or use an existing one) → Create a cluster → choose a small/shared tier suitable for a student project → create. Wait until the cluster is ready.
2. **Create a database user.** Security → Database Access → Add New Database User: strong unique password (save it in your password manager — never in git), role scoped to this application’s database (read-write on the app database is sufficient; do **not** use Atlas admin/root roles for the app).
3. **Configure network access — carefully.** Security → Network Access defines which IPs may connect. Vercel serverless functions do **not** come from one fixed IP, so a single-IP allow-list may intermittently fail. Practical approach:
   - Start strict while testing from your own machine (add your current IP for local development).
   - For production, prefer the least-broad rule Atlas offers for your setup (e.g. an Atlas↔Vercel integration/network option if available to you).
   - **Never treat `0.0.0.0/0` (allow from anywhere) as the permanent production configuration.** If you must use a broad temporary rule to get the deployment working, use a *separate, strong* database password, enable TLS (the standard Atlas URI does), and return to tighten it — record it as a known follow-up, not a finished state.
4. **Get the connection string.** Clusters → Connect → Drivers (Node.js): copy the `mongodb+srv://…` URI, replacing `<username>`, `<password>`, and the database name placeholder with your user, password, and app database name. Treat the full string as a secret.
5. **Set production variables.** Put the URI (and database name if your config separates it) in the **server** Vercel project’s environment variables (§6) — never in the client project, never in code.
6. **Smoke-test the connection.** From the deployed backend’s logs (§11) confirm a successful connection on a public route (e.g. the pending-requests list returns data/empty list, not `500`s).

## 4. Backend Deployment on Vercel

> ⚠️ **Read first — serverless reality check.** Vercel does not keep a Node process listening forever. The Express app must be *exported* (not just `app.listen()`-ed) behind a small entry point Vercel can invoke per request. Doc 02’s `server.ts` boot-for-localhost pattern stays for local development; production needs the adapter step below. This file is deployment configuration **outside** the approved `src/` tree — record the final shape as a DECISIONS entry when you implement it (TECH-12/FUT-01).

1. **Import the repository.** Vercel dashboard → Add New → Project → import the GitHub monorepo.
2. **Set the root directory** to `blood-donation-server`.
3. **Select the Node.js runtime** Vercel offers for this project (the console default matching your `package.json` engines/runtime setting if present — verify, don’t force a version the project doesn’t declare).
4. **Configure build settings from the actual project.** Open `blood-donation-server/package.json` and use *its* scripts: whatever build script the scaffold defines (commonly a TypeScript compile step) goes in the Build Command; the Start/Output settings follow what the entry point in step 6 needs. **Do not invent commands** — if no build/start script exists yet, that is a Phase 3 scaffolding fix, not a console guess.
5. **Add server environment variables** (§6 server table) to this project: Production (and Preview if you use previews).
6. **Ensure Express is adapted for serverless execution.** In implementation terms (Phase 14 work, not done by this document): a minimal Vercel entry at the server project root that imports the Express app from `src/app.ts` and exports it as the request handler, plus deployment routing configuration (commonly `vercel.json` rewrites) sending `/api/*` traffic to that entry. `server.ts`’s `listen` path remains the local-dev path only. Verify against current Vercel docs for your framework version before writing it — shapes here are intentionally not code.
7. **Verify API routes + database connectivity.** Open the deployed backend URL: a known public route (doc 06 §7.2 pending list) returns the standard envelope (§9), and function logs (§11) show a successful MongoDB connection with no credential errors.
8. **Test the deployed API** with the §9 checklist (auth, claim flow, webhook test event) before calling the deployment done.

## 5. Frontend Deployment on Vercel

1. **Import the same GitHub repository again** as a *second, separate* Vercel project.
2. **Set the root directory** to `blood-donation-client`.
3. **Configure Next.js build settings:** let Vercel detect the Next.js framework preset, and use the client `package.json`’s own build script as the build command (verify against the real file; do not hard-code assumptions).
4. **Add the production API base URL** — the deployed backend project’s domain (from §4) in the client’s public API variable (§6). This is the value `lib/api.ts` uses (doc 02 §10.8).
5. **Configure Better Auth production settings:** the backend base URL the auth client talks to, and (server-side) the backend’s production URL + trusted origins including this frontend domain (§8). Exact variable placement follows the D-01-verified integration.
6. **Add any other required public variables** from §6 (client table). Re-check: nothing secret, nothing `*_SECRET*`, in this project.
7. **Deploy and verify the website:** open the production URL, run §9 (homepage, reload persistence, dashboards, mobile layout).

## 6. Environment Variables

No application configuration exists yet (both app folders are empty), so **every name below is [Suggested name — verify]** against the eventual `.env.example` + `config/env.ts` (server) / client env handling. Keep the chosen names identical in `.env.example`, Vercel settings, and code — one source of truth, starting with `.env.example`.

### 6.1 Client (`blood-donation-client`) — public values only

| Suggested name | Purpose | Public / secret |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL of the deployed backend (`/api/v1` root per doc 06 §16 proposal) used by `lib/api.ts` | Public |
| `NEXT_PUBLIC_BETTER_AUTH_URL` | Backend origin the Better Auth client calls — **only if** the verified D-01 integration needs it client-side (§8) | Public |
| *(anything else)* | Only values the finished client code actually reads; add rows here when implementation adds them | Must stay public-safe |

⚠️ Never put a database URI, Stripe/Gemini/ImageBB key, JWT/Better Auth secret, or any `*_SECRET*` value in the client project — browsers can read everything shipped to them.

### 6.2 Server (`blood-donation-server`) — secrets live here only

| Suggested name | Purpose | Public / secret |
|---|---|---|
| `MONGODB_URI` | Atlas connection string (§3 step 4) | **Secret** |
| `MONGODB_DB_NAME` | Database name, only if your config keeps it separate from the URI | **Secret** (treat as sensitive) |
| `BETTER_AUTH_SECRET` | Better Auth signing/server secret, if the verified integration uses one | **Secret** |
| `BETTER_AUTH_URL` | Backend’s own production URL (auth base URL/trusted-origin configuration) | Public value, server-side config |
| `JWT_SECRET` / `JWT_PUBLIC_KEY` | **Only if** the D-01-verified JWT strategy requires key material in env (choose per verification; never both by guesswork) | **Secret** |
| `CLIENT_ORIGIN` (CORS) | Deployed frontend origin the backend allows (§8) | Public value, server-side config |
| `STRIPE_SECRET_KEY` | Stripe live secret key (test key only in test environments) | **Secret** |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the production webhook endpoint (§7) | **Secret** |
| `GEMINI_API_KEY` | Gemini API key for the chatbot proxy | **Secret** |
| `IMAGEBB_API_KEY` | ImageBB key used by backend avatar uploads | **Secret** |
| `PORT` | Local-dev port only; on Vercel the platform invokes the handler — do not rely on it in production | — |

## 7. Stripe Production Setup

1. **Test mode first.** Build and test everything with Stripe *test* keys + test webhook secret (§6 server vars in a Preview/development environment). Confirm §9 payment cases pass in test mode.
2. **Switch to live keys.** In the Stripe Dashboard, use the live secret key for Production only; set `STRIPE_SECRET_KEY` in the backend Vercel project’s Production environment. Test and live keys/secrets are different values — mixing them is the classic “webhook works in test, fails in prod” bug.
3. **Register the production webhook.** Stripe Dashboard (live mode) → Developers → Webhooks → Add endpoint: URL = your deployed backend webhook route (doc 06 §8.4: the `fund` module webhook under the API base, e.g. `https://<backend-domain>/api/v1/funds/webhook` once API-1 is confirmed), select the payment events your final D-05/DB-2 design decided (❓ until decided — typically the checkout/payment success + failure events your `fund.service.ts` handles).
4. **Configure the signing secret.** Copy the endpoint’s signing secret (`whsec_…`) into `STRIPE_WEBHOOK_SECRET` (Production). The test-mode and live-mode endpoints have *different* secrets.
5. **Test live carefully.** Make one small real payment (or Stripe’s live event resend from the dashboard) → confirm: signature verification passes, exactly one fund transitions to `succeeded`, funding page + statistics reflect it. Test a failed/canceled attempt similarly stays non-`succeeded`.
6. **Verify signatures in code review, not just by success.** The handler must verify against the raw request body before processing (doc 02 §4.3 `app.ts` note) and treat duplicate deliveries as no-ops (doc 03 §7). A `200` UI success page proves nothing (§9).

## 8. Authentication and CORS

Local settings (e.g. `http://localhost:3000` origins, dev secrets) will **not** work in production. Set these deliberately:

- **Production client URL:** the frontend Vercel domain (e.g. `https://<your-client>.vercel.app` or a custom domain). This is the value registered everywhere below.
- **Backend allowed origin (CORS):** the backend (`CLIENT_ORIGIN`, §6) allows exactly that origin — never `*` with credentials (doc 02 §11). Preview deployments have their own URLs: if you want previews to call the API, allow them explicitly or accept previews run with production-equivalent config — decide, don’t drift.
- **Better Auth trusted origins / base URL:** register the production client origin as trusted and set the backend auth base URL to the deployed backend domain, per the D-01-verified configuration. A missing trusted origin typically surfaces as login/auth errors only in production — test login on the live URL ( §9), not just locally.
- **Secure cookie/session settings where applicable:** *if* the verified integration uses cookies, production requires Secure (HTTPS), appropriate SameSite for the cross-origin client↔API shape, and HttpOnly where the mechanism supports it — confirm against the verified Better Auth/JWT transport rather than assuming localhost behaviour carries over.
- **JWT verification between Better Auth and Express:** the backend verifies with the configured key material (§6) and loads the current user record per request (doc 02 §6.5). Production check: a freshly issued production token passes, an expired/tampered one gets `401`, and blocking a user takes effect immediately on the deployed API (doc 08 T-07/T-08).

## 9. Deployment Verification

Run on the **deployed** origins (both projects), in this order; tick off honestly:

- [ ] Homepage loads clean (no CORS/404/504 in browser console/network), navbar correct logged-out
- [ ] Public pending-requests list and donor search work (data from deployed API/DB)
- [ ] Registration (incl. avatar upload) and login work on production origins; wrong-password failure is generic
- [ ] Reload + deep-link every route logged in (no redirect loop, still logged in) and logged out (private → login)
- [ ] Protected dashboards render per role; wrong-role URLs expose nothing (donor/volunteer/admin walk, doc 08 §4)
- [ ] Create a donation request → appears in public list + owner dashboard
- [ ] Second donor confirms → `inprogress` with assignee; a concurrent/second confirm → `409` (atomicity, doc 03 §11)
- [ ] Assignee marks done/canceled; terminal state behaves
- [ ] Admin: block a test user → their protected calls fail `403` → unblock restores; promote a test user → role effective
- [ ] Stripe: live test payment → webhook → exactly one `succeeded` fund visible; failed attempt not counted
- [ ] Chatbot: general question answered with disclaimer; provider failure (if simulatable) shows widget error only
- [ ] Avatar upload on profile works and the hosted image displays
- [ ] API errors are the standard envelope (spot-check `401/403/404/422`); no stack traces/secrets in responses or logs
- [ ] Mobile layout at phone width: nav sheet, dashboard drawer, tables, forms, chatbot sheet (doc 05 §11)

## 10. Common Deployment Problems

| Symptom | Likely cause | Diagnose / fix |
|---|---|---|
| Build failure on Vercel | Build command doesn’t match the app’s real `package.json` scripts; TS errors | Read the build log’s first error; align console settings to actual scripts (§4 step 4); reproduce the same build locally first |
| “Missing environment variable” / server won’t boot | A required var absent in that Vercel environment (Production vs Preview are separate) | `config/env.ts` fails fast by design — name the missing var from logs, add it to the correct project+environment (§6), redeploy |
| MongoDB connection failures / timeouts | Wrong URI/credentials/db name; Atlas network access blocks the function’s egress | Re-check §3 (user password, db name in URI, TLS `mongodb+srv://`); check Atlas Network Access vs §3 step 3 caveat; confirm from function logs, not guesses |
| CORS errors in browser console | Backend allow-list doesn’t include the deployed (or preview) frontend origin | Set `CLIENT_ORIGIN` to the exact production origin (§8); remember env changes need a redeploy (§11) |
| Login works locally, fails in production | Better Auth base URL / trusted origins still point at localhost; cookie attributes wrong for HTTPS cross-origin | Fix §8 values for the deployed domains; verify with a real production login + reload (§9) |
| Every protected call returns `401` | JWT verification mismatch (key/transport/expiry) vs the D-01-verified contract | Re-check §8/FUT-02 items against the verification notes; never “fix” by disabling verification |
| API `404`s | Wrong base path (API-1 unconfirmed?), route not mounted, or entry-point rewrites missing | Confirm deployed route list vs doc 06; check the serverless entry rewrites (§4 step 6) |
| API `500`s | Unhandled exception, missing env, DB/provider failure | Function logs first (§11); expect the generic envelope — details belong in logs, then fix the cause, not the message |
| Serverless function errors / timeouts | `app.listen()` assumptions, cold-start DB connects, slow provider calls | Confirm the exported-handler entry (§4 step 6); check duration/memory in logs; keep DB connect/reuse behaviour as designed in `config/db.ts` and verify warm-start behaviour |
| Stripe webhook failures (400s / retries) | Test secret vs live secret mismatch; body parsed before signature check; endpoint URL wrong | §7 steps 2–4 alignment; dashboard’s event delivery attempts show the exact status — a `400` there usually means signature/secret mismatch |
| Direct reload → 404 or login loop | Frontend routing/hosting fallback missing for client routes; session not restoring on the deployed origin | Next.js on Vercel handles page reloads when deployed as the frontend project (§5) — if reloads break, check you deployed the *client* project (not a static/API misroute) and re-run §9 reload cases; login loops usually trace to §8 auth values |

## 11. Redeployment and Maintenance

- **Automatic deployments:** connect each Vercel project to the GitHub monorepo with its root directory set (§§4–5). A push to the production branch then deploys **both** projects (each rebuilds only its root) — keep the branch green; a broken build must never be the production candidate.
- **Preview deployments:** pull-request/branch previews get their own URLs per project. They are only as useful as their environment variables — Preview env must exist separately from Production (§6), and CORS/auth origins for previews follow §8’s explicit decision.
- **Production deployments:** merge to the production branch deliberately (after §9 checks on the preview). The live URLs from the two projects are the submission links — record them in the root `README.md`.
- **Updating environment variables:** change values in the Vercel project settings (correct environment: Preview vs Production), then **redeploy** — env changes do not apply to already-built/running deployments until a new deployment starts. Rotate any leaked secret immediately by issuing a new value in the provider (Atlas/Stripe/Gemini/ImageBB) *and* in Vercel.
- **Checking logs:** Vercel project → Deployments → select the deployment → Logs (build) and Runtime/Function logs (errors, DB connection, webhook handling). Correlate timestamps with your §9 test actions; logs must never contain secrets (doc 08 §6) — if a log line ever shows one, treat it as an incident (rotate that secret).
- **Rollback:** Vercel keeps previous deployments; promoting an earlier deployment (Deployments → ⋯ → Promote to Production) is the fastest rollback for a bad release — follow with a fix-forward commit, not a silent stay on the old build.

*End of deployment guide. Deploy nothing until §2 is fully checked locally; verify everything in §9 on the live origins before submitting.*