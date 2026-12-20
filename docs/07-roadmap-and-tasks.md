# 07 — Roadmap and Tasks

**Project:** Blood Donation Application
**Document status:** Implementation roadmap — phases, checklists, commit plan, milestones, risks
**Date:** 19 December 2026
**Sources of truth:** `docs/01-requirements.md` (what), `docs/02-architecture.md` (structure), `docs/03-database-design.md` (data), `docs/04-skills.md` (standards), `docs/05-frontend-design.md` (visual system), `docs/06-api-contract.md` (endpoints). This roadmap sequences that work; it adds no features and changes no decisions. **[Proposed]** items (doc 06 API-1…API-8, open U/D/DB questions) are flagged where they gate a phase.

## How to use this document

- Work phase by phase; a phase is done only when its acceptance criteria pass (tick §3 as you go).
- Commit **as you complete each meaningful unit** using the §4 suggested messages (adapt wording to what you actually did). The counts (PDF: ≥20 client, ≥12 server) are tracked per repository — never squash history at the end to hide gaps.
- Anything marked ❓/U-xx/D-xx/DB-x is an open decision from docs 01–06 (§6, doc 06 §16). Resolve it before the phase that depends on it; do not code around it.

---

## 1. Development Strategy

### 1.1 Recommended development order

The phases in §2 are ordered by **dependency, not by screen**:

1. **Foundations first (Phases 1–3):** repositories, frontend shell/design tokens, backend skeleton (env validation, MongoDB connection, shared error/response plumbing, route mounting). Both apps must boot and talk before any feature exists.
2. **Identity before data (Phase 4):** Better Auth + JWT gate everything protected. Nothing dashboard- or donation-related can be tested honestly until Phase 4 passes — including its verification gate (D-01/DB-1: confirm pinned Better Auth JWT + adapter behaviour *before* coding against it).
3. **Core loop next (Phases 5–8):** profiles → donor search → donation-request CRUD → atomic claim. This is the product’s heart (create → discover → claim → complete); dashboards (Phase 9) are mostly views over data these phases produce.
4. **Money and AI last among features (Phases 10–11):** Stripe and Gemini are external, failure-prone, and independent of the core loop — they must not block it, and each needs its own verification spike (D-05/DB-2 for Stripe mechanics, U-15 for chatbot access).
5. **Polish, harden, ship (Phases 12–14):** responsive/accessibility/motion polish is designed-in from Phase 2 (tokens), but the dedicated pass lands after all screens exist; testing/security sweep (13) precedes deployment (14), never the reverse.

Frontend and backend proceed **in parallel within each phase** against the doc 06 contract (see §1.2), with integration checks at the end of Phases 4, 6, 8, 9, 10, and 11.

### 1.2 Frontend–backend coordination

- **Contract-first:** doc 06 is the shared interface. Confirm its [Proposed] conventions (API-1…API-8: `/api/v1` base, envelope, pagination defaults/bounds, status codes) during Phase 1/3 — changing them later is cheap, changing them mid-feature is not.
- **Typed seam:** the frontend’s only backend touchpoint is `lib/api.ts` (doc 02 §10.8). Frontend work in a phase targets the doc 06 shapes for that phase’s endpoints; backend work implements exactly those shapes. Mismatches are fixed at this seam, never by per-page `fetch` hacks.
- **Integration checkpoints:** after each integrated phase, run the pair end-to-end once (real MongoDB, real credentials transport) before moving on. Mock/stub data is acceptable *inside* a phase to parallelise UI work, but a phase does not close on mocks.
- **Env parity from day one:** each app gets its `.env.example` in its foundation phase; frontend holds only `NEXT_PUBLIC_*` values, backend holds all secrets (doc 04 §10). Deployment (Phase 14) only promotes values that already exist locally.

### 1.3 Critical dependency chain

```text
Repos/env (1) ─→ Backend boot + DB connection (3) ─→ Better Auth + JWT gate (4)
                                                          │
Frontend shell/tokens (2) ────────────────────────────────┤
                                                          ▼
                              Profiles + avatar (5) ─→ Donor search (6)
                                                          │
                              Donation CRUD (7) ─→ Atomic claim (8) ─→ Dashboards (9)
                                                                          │
                              Stripe checkout+webhook (10) ───────────────┤ (needs 4, 9 funding views)
                              Gemini chatbot (11) ────────────────────────┘ (needs 2 widget shell, 3 boot)
Responsive/a11y polish (12) ─→ Hardening sweep (13) ─→ Deploy + docs (14)
```

Hard gates: **D-01/DB-1** blocks coding Phase 4 auth mechanics; **DB-2/D-05 + U-13** block finalising Phase 10 amounts/mechanics; **U-07** blocks Phase 6 acceptance definition; **U-12** blocks Phase 9 statistics acceptance; **U-02/U-03/U-04/U-05/U-06** bound Phase 9 volunteer/admin/detail/claim acceptance; **U-14** decides whether the contact endpoint persists (§2 Phase 11); **U-15** decides chatbot access; **U-17** delivers `geo-data.ts` content used from Phase 4 onward.

### 1.4 MVP vs optional

**MVP (everything in Phases 1–14, doc 01):** registration/login/profiles, three role dashboards, donation-request lifecycle incl. atomic claim, public pending list + donor search, Stripe funding with verified records, Gemini chatbot, contact form, responsive/accessible UI, deployment + README + commit quotas.

**Optional — only after MVP acceptance, never at its expense (doc 01 §12):** PDF optional tasks (search-results PDF download; daily/weekly/monthly request chart; extra animation beyond Motion), time-series charts generally (conflict C-07), pagination *presence* choices already allowed by the PDF (paginate or single table — pick per doc 06 §11), and any post-assignment additions the PDF mentions (email verification/reset only after results). Unresolved items are **not** optional features; they are decisions (§6).

## 2. Development Phases

### Phase 1 — Repository and Workspace Setup

- **Objective:** two runnable, independently versioned apps in the workspace, with the contract conventions confirmed.
- **Frontend tasks:** initialise the client app folder (`blood-donation-client/`) as its own git repository **[Proposed mechanics — the PDF submission expects separate client/server repo links; do not mix both apps’ histories in one repo]**; `.gitignore` (env, build output) and `.env.example` (`NEXT_PUBLIC_*` names only).
- **Backend tasks:** initialise the server app folder (`blood-donation-server/`) as its own git repository with the exact doc 02 §4.1 tree (empty module files are fine at this stage); `.gitignore` and `.env.example` naming every variable `config/env.ts` will require.
- **Dependencies:** none. **Gate:** confirm doc 06 API-1…API-8 proposals (base path, envelope, pagination, status codes) now.
- **Deliverables:** two repos initialised; env examples; confirmed API conventions noted.
- **Acceptance:** both folders are independent git repos; no secret or `.env` file is committable; structure matches doc 02 §4.1 (server) and doc 02 §10.2 (client) placeholders.
- **Testing:** fresh-clone sanity (ignore rules actually ignore `.env`).

### Phase 2 — Frontend Foundation and Shared UI

- **Objective:** the design system exists as reusable pieces before any screen depends on it.
- **Frontend tasks:** scaffold Next.js App Router + TypeScript; Tailwind + shadcn/ui setup with doc 05 tokens in `globals.css` (colours, Inter, radius/shadow); `components/ui/` primitives; `components/layout/` (Navbar pre/post-login, Footer, mobile sheet), `components/shared/` (headings, status/role/blood-group badges, skeleton/empty/error states); root layout + providers + `loading/error/not-found`; home page shell (hero, stats strip skeleton, how-it-works, featured container, CTA band, contact section shell) per doc 05 §8; `lib/constants.ts`, `types/index.ts`; geo dataset stub in `lib/geo-data.ts` once U-17 delivery is chosen.
- **Backend tasks:** none.
- **Dependencies:** Phase 1.
- **Deliverables:** bootable client with token-driven UI and public chrome; home page presentationally complete (data-bound parts may await endpoints).
- **Acceptance:** one button/input/card/badge style everywhere (doc 05 §14); responsive navbar; no raw hex/ad-hoc sizes in components (doc 04 §5/§6).
- **Testing:** visual pass at 375/768/1024/1280 px; keyboard-only navigation of navbar/sheet; typecheck + build.

### Phase 3 — Backend Foundation and Express Setup

- **Objective:** the server boots, connects to MongoDB, and answers through the approved lifecycle with empty modules.
- **Frontend tasks:** `lib/api.ts` client (base URL from env, envelope/error mapping per doc 06 §4) wired to a health/root probe once available; typed response helpers consumed by Phase 2 shells.
- **Backend tasks:** `src/app.ts` assembly (JSON, CORS allow-list from `config/env.ts`, raw-body exception point for Stripe, router mount, global handler last) and `src/server.ts` boot sequence (env validation → DB connect → listen); `config/env.ts` fail-fast validation; `config/db.ts` single official-driver connection; `middlewares/globalErrorHandler.ts`, `utils/{AppError,catchAsync,sendResponse}.ts`, `routes/index.ts` mounting the five (initially empty) module routers; `types/index.d.ts` request augmentation placeholder.
- **Dependencies:** Phase 1; MongoDB instance reachable via env URI.
- **Deliverables:** server boots against real MongoDB; unknown routes hit the standard error envelope; no secrets logged.
- **Acceptance:** both apps run side-by-side locally; CORS allows only the configured frontend origin; misconfigured env aborts startup loudly.
- **Testing:** boot with missing env var (must fail fast); unknown-route and malformed-JSON requests return the standard envelope; DB-down startup behaviour observed.

### Phase 4 — Better Auth Integration and JWT Authentication

- **Objective:** accounts, sessions, and the Express JWT gate work end-to-end — the first protected data flows.
- **Frontend tasks:** `lib/auth.ts` (Better Auth client per verified contract), `providers/app-providers.tsx` session context, `hooks/use-current-user.ts`; login/register pages (`LoginForm`/`RegisterForm`: exact doc 01 fields, avatar preview field, cascading district→upazila, password visibility toggles, inline + summary errors, loading states — doc 05 §9); protected-route UX guards + login redirects; session restore on reload/deep-link.
- **Backend tasks:** **verification gate first (D-01/DB-1):** confirm pinned Better Auth version’s JWT issuance/verification, transport, expiry/logout, adapter collection names, user-ID type, additional-fields support (doc 03 DB-A1/A2), and timestamp handling — record answers before coding auth mechanics. Then: Better Auth instance in `auth.model.ts`, sign-up/sign-in orchestration in `auth.service.ts` (defaults `donor`/`active` server-set; duplicate-email failure path), handler mounted in `auth.route.ts`; custom `POST /auth/avatar-upload` via ImageBB in `auth.service.ts` (doc 06 §5.2 **[Proposed]**); `auth.middleware.ts` (verify per contract → load current user → attach) and `role.middleware.ts` (allow-list factory); apply chain to a first protected probe endpoint.
- **Dependencies:** Phases 2–3; D-01/DB-1 answers.
- **Deliverables:** register → login → reload-stays-logged-in → protected call succeeds; guests redirected from private pages (UX) and rejected (API `401`).
- **Acceptance:** doc 01 AC-01/02/03/04/06; token claims never trusted for role/status; blocked-user rejection demonstrable once a blocked fixture exists (Phase 5/9 completes it).
- **Testing:** duplicate-email, password-mismatch, wrong-password, expired/invalid token, direct private-route reload (AC-03), guest access to details API (`401`).

### Phase 5 — User Profile and Account Management

- **Objective:** users can maintain their profile; account status/role data behaves per doc 03 §5.
- **Frontend tasks:** dashboard sidebar shell (`dashboard/layout.tsx`, role entries stubbed to available links) + profile page (`ProfileForm`: locked by default → Edit → editable → Save → re-locked; email always disabled; avatar replace via §6.3 endpoint); navbar avatar dropdown (Dashboard/Logout) live from session.
- **Backend tasks:** `user.route/controller/service/model` for `GET /users/me` and `PATCH /users/me` (editable set per doc 06 §6.2; server-owned fields rejected) and `POST /users/me/avatar` (ImageBB via `user.service.ts`); create doc 03 `users` indexes that apply here (unique `email`; status/role as needed); block-status gate usable by later modules.
- **Dependencies:** Phase 4.
- **Deliverables:** profile view/edit round-trip persists; email immutable end-to-end.
- **Acceptance:** AC-05 (profile round-trip, email lock); blocked fixture can still read own profile but mutations answer `403`.
- **Testing:** edit/save/re-lock cycle; tampered payloads (`email`/`role`/`status` in body → `422`); avatar replace + failure path (U-08 behaviour once decided).

### Phase 6 — Donor Search

- **Objective:** public search by blood group, district, upazila with the PDF’s “nothing before submit” behaviour.
- **Frontend tasks:** search page (`DonorSearchForm` + results cards, instructional pre-submit state, skeleton, no-match empty state — doc 05 §8.6) using `geo-data.ts` (U-17 content landed).
- **Backend tasks:** `GET /donors` in `user.service.ts`/`user.model.ts` (public, projected fields only — no email; compound index `{bloodGroup, district, upazila}` per doc 03 §10); eligibility narrowing per U-07 once decided.
- **Dependencies:** Phases 3, 5 (searchable user documents exist); U-07 + U-17 decided.
- **Deliverables:** guest-searchable donor list filtered exactly as submitted.
- **Acceptance:** AC-21 (empty before submit; matches after; empty state on no match); invalid blood group → `422`.
- **Testing:** each criterion alone/together (per U-07 outcome); blocked-donor visibility matches the decided rule; pagination bounds (§11 of doc 06).

### Phase 7 — Donation Request Creation and Management

- **Objective:** the full request lifecycle data path minus claiming: create, list (public/scoped), details, edit, delete.
- **Frontend tasks:** public pending listing (`RequestCard` grid: recipient, district+upazila, blood group, date, time, View); create-request form (exact doc 01 fields, read-only requester rows, cascading geo, no status input); my-requests table + status filter + pagination; edit form page; delete confirmation modal; details page shell (claim button lands in Phase 8).
- **Backend tasks:** `donation` module CRUD per doc 06 §7.1–§7.6: create (server-forced `pending`, requester snapshot from authenticated user, blocked → `403`), public pending projection, role-scoped list (donor=own, volunteer/admin=all), details, owner/admin update, owner/admin delete; Zod schemas in `donation.route.ts`; doc 03 indexes `{status, createdAt}` and `{requesterId, createdAt}`.
- **Dependencies:** Phases 4–5; U-06 noted (no invented edit-by-status restrictions).
- **Deliverables:** a donor can create/manage own requests; guests see pending list but details answer `401`.
- **Acceptance:** AC-07/08/12/13/15 (creation forcing, blocked creation rejected server-side, owner scoping, delete modal, filters/pagination-or-full-list per doc 06 §11).
- **Testing:** cross-donor ID tampering (`403`); volunteer create/edit/delete attempts (`403`); invalid enum/missing fields (`422`); client-sent `status`/`requesterId` rejected.

### Phase 8 — Atomic Donation Confirmation and Assignment

- **Objective:** the Donate-modal claim, exactly-once, under concurrency.
- **Frontend tasks:** details-page Donate button + `DonateModal` (read-only donor name/email, Confirm → `POST …/confirm`, in-flight disabled state); success → `inprogress` view with assigned-donor info; `409` → “already claimed” inline alert + refresh; assigned-donor **Done/Canceled** actions in tables (visible only while `inprogress`).
- **Backend tasks:** atomic conditional update in `donation.model.ts` (filter `_id` + `status:"pending"`, set status+assignee snapshots server-side — doc 03 §11), zero-match → `409`; `PATCH …/status` service rules for assigned-donor transitions (volunteer/admin transitions only as U-02/U-03 decide; generic status patch must never perform claiming).
- **Dependencies:** Phase 7; U-05 noted (no self-claim rule invented).
- **Deliverables:** two-donor race yields one winner; lifecycle `pending → inprogress → done|canceled` demonstrable.
- **Acceptance:** AC-09/10/11 (concurrent claim 409, terminal never claimable, assignee-only completion).
- **Testing:** scripted concurrent confirms against one request (exactly one `200`, rest `409`, single assignee in DB); confirm on `inprogress/done/canceled` → `409`; non-assignee Done/Canceled → `403`; blocked claimant → `403`.

### Phase 9 — Admin, Donor, and Volunteer Dashboards

- **Objective:** every role’s home and management screens over real data.
- **Frontend tasks:** donor home (welcome + ≤3 recent, section hidden at zero, “View my all requests”); admin home (welcome + 3 stat cards); volunteer home (admin-identical); all-users page (status filter, avatar/email/name/role/status, overflow actions: Block/Unblock, Make Volunteer/Admin); all-requests page shared table with **volunteer status-only actions** (no create/edit/delete affordances rendered).
- **Backend tasks:** `GET /users` (admin, status filter), `PATCH /users/:id/status` (block/unblock), `PATCH /users/:id/role` (legal transitions only, else `409`), `GET /stats` (admin/volunteer; definitions per U-12 once decided); role-scoped enforcement re-verified for §7 endpoints from the volunteer/admin side.
- **Dependencies:** Phases 5, 7, 8; U-12 decided for acceptance; U-02/U-03/U-04/U-06 decisions bound volunteer/admin edges.
- **Deliverables:** all three dashboards functional; first admin bootstrapped by manual MongoDB role edit (documented in README runbook, never committed as code).
- **Acceptance:** AC-14/16/17/18/19/20 (recent-3/hidden-at-zero, stat cards, user management persistence, volunteer backend rejections, manual bootstrap, wrong-role URL exposes nothing).
- **Testing:** per-role direct-URL walk; block→protected-call `403`→unblock recovery; promotion transitions incl. illegal `409`; stats values reconciled against raw counts.

### Phase 10 — Stripe Funding Integration and Webhooks

- **Objective:** verified, idempotent funding records — success only from Stripe events.
- **Frontend tasks:** funding page (table of succeeded funds + top primary Give Fund button, skeleton/empty states); checkout launch via §8.2 endpoint; return handling that reads `GET /funds/:id` status (never trusts return params) with pending→succeeded refresh; failure/cancel presentation.
- **Backend tasks:** in `fund` module — create pending fund + Stripe Checkout Session (mechanic per **D-05/DB-2 decision first**: Checkout vs PaymentIntent, webhook vs return-verification), raw-body webhook route with signature verification, conditional `pending → succeeded` transition setting payment-intent ID/`paidAt`, failure handling, sparse-unique Stripe-ID indexes (doc 03 §§7,10), succeeded-only listing; amount/currency entry rules per U-13 once decided.
- **Dependencies:** Phases 4, 9 (funding views); D-05/DB-2 + U-13 decided; a publicly reachable webhook URL (tunnel in dev **[Proposed mechanics]**, real origin in Phase 14).
- **Deliverables:** test-mode payment end-to-end: initiate → pay → webhook → exactly one `succeeded` record visible in the table/statistics.
- **Acceptance:** AC-22/23 + FR-01…FR-03 (no client-trusted amounts/success; duplicate events create no duplicates; bad signatures rejected, nothing recorded).
- **Testing:** duplicate webhook delivery; tampered-signature delivery; abandoned/failed payment stays out of the succeeded list; double-submit Give Fund; amount tampering between client and server.

### Phase 11 — Contact Form and Gemini AI Chatbot

- **Objective:** home-page contact submission and the safe general-information chatbot, both proxied by the backend contact module.
- **Frontend tasks:** contact section form wired to `POST /contact-messages` (fields per U-14 outcome); `ChatbotWidget` (FAB + panel, permanent disclaimer line, typing indicator, suggestion chips, inline error state — doc 05 §8.8).
- **Backend tasks:** `POST /contact-messages` per doc 06 §9.1 **only as U-14 decides** (persist via `contact.model.ts` or deliver without storage); `POST /chatbot/messages` in `contact.service.ts` — Zod message validation, Gemini call with general-info-only/no-diagnosis system instruction + professional-referral requirement, proposed rate cap (API-7), `503` on Gemini outage; API key from env only. Access (public vs authenticated) per U-15.
- **Dependencies:** Phases 2–3; U-14, U-15 decided.
- **Deliverables:** contact submission acknowledged (and stored if decided); chatbot answers eligibility/preparation/process/aftercare questions understandably with disclaimer.
- **Acceptance:** AC-24 (no diagnosis, referral present, key server-side); contact form validates and confirms; chatbot failure degrades without breaking the page.
- **Testing:** diagnosis/personal-advice prompts refused-with-referral; empty/oversized message → `422`; rate-limit behaviour; Gemini-down simulation → widget error state, rest of app unaffected.

### Phase 12 — Responsive UI, Accessibility, and Animation Polish

- **Objective:** the doc 05 system fully realised on every screen — this is a pass over finished features, not new ones.
- **Frontend tasks:** breakpoint sweep (375/768/1024/1280): navbar sheet, dashboard drawer sidebar, grids, table overflow/column priority, form stacking, modal sizing, chatbot sheet; typography scaling per doc 05 §11; Motion limited to doc 05 §12 budget (entrances, modal/menu transitions) with reduced-motion honoured; focus-visible rings, labels/`aria-describedby`, keyboard paths (menus/dialogs/tabs), skip link, contrast audit of token pairings.
- **Backend tasks:** none (fixes land client-side; any API-shape friction found here goes back through doc 06, not page-local hacks).
- **Dependencies:** Phases 2–11 screens exist.
- **Deliverables:** every route usable by keyboard and thumb at phone width; animations subtle and removable by preference.
- **Acceptance:** AC-26 (responsive dashboard, contrast/spacing consistency, states, purposeful Motion); no horizontal page scroll except inside table containers.
- **Testing:** device-width walk of every route; keyboard-only flow (register → create → claim); screen-reader spot-check of form errors/dialogs; reduced-motion on.

### Phase 13 — Testing, Validation, Security, and Error-Handling Sweep

- **Objective:** one deliberate pass proving docs 01 §14 acceptance overall, before deployment hides problems behind host config.
- **Frontend tasks:** fix sweep findings (states, error mapping via `lib/api.ts`, console hygiene); verify no secrets in the built client bundle/env examples.
- **Backend tasks:** security sweep per doc 04 §10 (auth chain on every protected route, blocked gate, ownership, projection of sensitive fields, CORS allow-list, raw-body webhook signature path, generic `500`s); validation sweep (server-owned-field rejection, enum/bounds, pagination caps); run the full §11-of-doc-04 scenario matrix and record results against AC IDs.
- **Dependencies:** Phases 4–12 complete.
- **Deliverables:** a recorded verification pass (scenario → result) with defects fixed or explicitly carried as known issues with owners.
- **Acceptance:** every doc 01 §14 criterion demonstrably true or knowingly waived with a decision note; concurrent-claim and duplicate-webhook scenarios re-run green.
- **Testing:** the matrix itself — auth, roles, blocked, CRUD, atomic 409, Stripe signature/idempotency, search, validation, responsive, reload/persistent-login (AC-03), deep-link role exposure (AC-20).

### Phase 14 — Deployment, Environment Configuration, and Final Documentation

- **Objective:** production parity with local: separate client/server deploys, env-driven config, working live links, submission-ready docs.
- **Frontend tasks:** production build config; public env (`NEXT_PUBLIC_*` API/Better Auth base URLs) set per environment; verify no secret strings in the bundle; confirm reload/deep-link behaviour on the deployed origin.
- **Backend tasks:** production env (DB URI, Better Auth/JWT config per D-01, Stripe keys + webhook secret + public webhook URL, Gemini/ImageBB keys, CORS origin = deployed frontend); TLS database URI; fail-fast startup verified in the production environment; webhook endpoint reachable and signature-checked in prod.
- **Docs tasks (both repos):** README per PDF (project name, purpose, live URL, key features, npm packages used) + env setup (`*.env.example` completeness), admin bootstrap runbook (manual role edit), and the submission block (admin email/password, live link, both repo links) gathered for submission — credentials in submission metadata only, never in git.
- **Dependencies:** Phase 13 green; hosting choices **[Proposed — providers not named in docs 01–06; pick ones supporting the env/webhook/reload requirements]**.
- **Deliverables:** live client + live server; READMEs accurate against the deployed configuration.
- **Acceptance:** AC-27/28/29 (no CORS/404/504 on landing or reload, commit counts met with descriptive messages, all secrets env-only); every route reload-safe incl. persistent login.
- **Testing:** cold-start smoke of every route from §10.4 of doc 02 on the live origins; webhook test event in prod mode; env-missing boot failure observed once in staging-like config.

## 3. Task Checklist

Tick per phase as work completes (mirrors §2; keep one running copy in your tracker).

**Phase 1 — Repositories**
- [ ] Client repo initialised in `blood-donation-client/` with `.gitignore` + `.env.example`
- [ ] Server repo initialised in `blood-donation-server/` with exact doc 02 §4.1 tree, `.gitignore` + `.env.example`
- [ ] Doc 06 API-1…API-8 conventions confirmed or amended in doc 06

**Phase 2 — Frontend foundation**
- [ ] App Router + TS + Tailwind + shadcn/ui scaffolded; doc 05 tokens in `globals.css`
- [ ] `components/ui`, `layout`, `shared` (badges/states) in place; root layout/providers/states done
- [ ] Home page sections built presentationally; `lib/constants.ts`, `types/`, `geo-data.ts` (U-17 content) ready

**Phase 3 — Backend foundation**
- [ ] `app.ts`/`server.ts` boot path works (env → DB → listen); CORS allow-list live
- [ ] `config/env.ts` fail-fast + `config/db.ts` single connection verified
- [ ] `globalErrorHandler`/`AppError`/`catchAsync`/`sendResponse` + `routes/index.ts` mounting all five routers

**Phase 4 — Auth**
- [ ] D-01/DB-1 verification recorded (JWT capability, transport, adapter names/IDs/fields)
- [ ] Register/login/logout/session working; defaults `donor`/`active` server-side
- [ ] `auth.middleware` + `role.middleware` protect a probe endpoint; reload persistence proven (AC-03)

**Phase 5 — Profile**
- [ ] `GET/PATCH /users/me` + avatar endpoint live; email immutable end-to-end
- [ ] Profile page locked→Edit→Save→locked cycle works; blocked mutation → `403`

**Phase 6 — Donor search**
- [ ] `GET /donors` public, projected fields only; search index created
- [ ] Search page: nothing pre-submit, results post-submit, empty state works

**Phase 7 — Donation CRUD**
- [ ] Create (forced `pending`, blocked → `403`), public pending list, details, scoped lists live
- [ ] Update/delete owner-or-admin only; volunteer attempts → `403`
- [ ] My-requests filter + pagination (or single table per doc 06 §11 decision)

**Phase 8 — Atomic claim**
- [ ] Conditional update (`_id` + `status:"pending"`) in `donation.model.ts`; zero-match → `409`
- [ ] Donate modal + assigned-donor Done/Canceled flows work; concurrency test green

**Phase 9 — Dashboards**
- [ ] Donor home (recent ≤3 hidden-at-zero), Admin/Volunteer homes (stat cards, U-12 settled)
- [ ] All-users management (filter, block/unblock, promote) persists; first admin bootstrapped manually
- [ ] Volunteer view: status-only actions, backend rejects everything else

**Phase 10 — Stripe**
- [ ] D-05/DB-2 + U-13 decided; checkout-session endpoint creates pending fund
- [ ] Webhook signature verification + idempotent `pending → succeeded` transition live
- [ ] Funding page shows only backend-verified successes; duplicate-event test green

**Phase 11 — Contact + Chatbot**
- [ ] Contact endpoint behaves per U-14 decision (stored or delivered, not both guessed)
- [ ] Chatbot endpoint: validation, safety instruction, rate cap, `503` degradation
- [ ] Widget with disclaimer + error state shipped; diagnosis prompts refused-with-referral

**Phase 12 — Polish**
- [ ] Breakpoint sweep (375/768/1024/1280) incl. sidebar drawer + table overflow
- [ ] Keyboard/focus/labels/contrast pass; reduced-motion honoured; Motion within budget

**Phase 13 — Hardening**
- [ ] Doc 04 §11 scenario matrix executed and recorded against AC IDs; defects fixed
- [ ] Security sweep (secrets, projections, CORS, webhook, blocked/ownership) clean

**Phase 14 — Deploy & docs**
- [ ] Client + server deployed with per-env config; live reload/deep-link + webhook verified
- [ ] Both READMEs complete (name/purpose/live URL/features/packages); bootstrap runbook written
- [ ] Commit counts verified (≥20 client / ≥12 server, descriptive); submission block assembled

## 4. Commit Plan

**These are suggestions for future commits — none have been made yet.** Write each commit when its unit of work is genuinely done, with a descriptive message in this style; adjust the wording to reality. Count client commits in the client repo and server commits in the server repo separately (PDF requirement).

### 4.1 Client commits (22 suggested; ≥20 required)

| # | Suggested message | Work it represents | Phase |
|---|---|---|---|
| C1 | `feat(client): scaffold Next.js App Router app with TypeScript` | App skeleton, TS config, base layout | 2 |
| C2 | `style(client): add design tokens and global styles` | Doc 05 colour/type/spacing tokens in `globals.css`, Inter font | 2 |
| C3 | `feat(client): add shared layout, navbar, footer and state components` | `components/layout` + `shared` badges/skeletons/empty/error | 2 |
| C4 | `feat(client): build home page hero, stats and how-it-works sections` | Presentational homepage incl. CTA band and contact shell | 2 |
| C5 | `feat(client): add typed API client with centralized error mapping` | `lib/api.ts` envelope handling, credential attach point | 3 |
| C6 | `feat(client): add session provider and protected route guards` | `app-providers`, `use-current-user`, login redirects | 4 |
| C7 | `feat(client): build login page with validation feedback` | Login form, error summary, password toggle | 4 |
| C8 | `feat(client): build registration form with avatar and geo selectors` | Full doc 01 field set, cascading district/upazila | 4 |
| C9 | `feat(client): add profile page with edit and save flow` | Locked-by-default form, email read-only | 5 |
| C10 | `feat(client): build public donor search page` | Search form, pre-submit state, result cards, empty state | 6 |
| C11 | `feat(client): add public pending donation requests listing` | Request cards with blood-group badge and View | 7 |
| C12 | `feat(client): add create donation request form` | Exact doc 01 fields, read-only requester rows, validation | 7 |
| C13 | `feat(client): add donation details page layout` | Detail rows, sticky Donate panel (claim lands next) | 7 |
| C14 | `feat(client): implement donate confirmation modal with claim handling` | Confirm flow, success state, 409 claimed-by-other state | 8 |
| C15 | `feat(client): add dashboard sidebar layout with role navigation` | `dashboard/layout.tsx`, drawer behaviour, role entries | 9 |
| C16 | `feat(client): add donor home recent requests and my requests table` | ≤3 recent (hidden at zero), filter + pagination | 9 |
| C17 | `feat(client): add admin users table with block and promote actions` | Status filter, overflow menu actions | 9 |
| C18 | `feat(client): add volunteer requests view with status-only actions` | Same table, status control only | 9 |
| C19 | `feat(client): add funding page and Stripe checkout launch` | Funds table, Give Fund, verified-status polling | 10 |
| C20 | `feat(client): add AI chatbot widget with disclaimer and error state` | FAB/panel, typing + unavailable states | 11 |
| C21 | `style(client): polish responsive layouts, motion and accessibility` | Breakpoint sweep, focus/keyboard, reduced-motion | 12 |
| C22 | `docs(client): add README with setup and environment instructions` | Client README, env example accuracy | 14 |

### 4.2 Server commits (16 suggested; ≥12 required)

| # | Suggested message | Work it represents | Phase |
|---|---|---|---|
| S1 | `chore(server): scaffold Express TypeScript server` | App/server boot skeleton, exact doc 02 tree | 3 |
| S2 | `feat(server): add env validation and MongoDB connection config` | `config/env.ts` fail-fast, `config/db.ts` driver client | 3 |
| S3 | `feat(server): add centralized error handling and response helpers` | `globalErrorHandler`, `AppError`, `catchAsync`, `sendResponse` | 3 |
| S4 | `feat(server): integrate Better Auth with MongoDB adapter` | Instance in `auth.model.ts`, sign-up/sign-in orchestration (post DB-1) | 4 |
| S5 | `feat(server): add JWT authentication and role authorization middleware` | `auth.middleware.ts` + `role.middleware.ts`, blocked gate | 4 |
| S6 | `feat(server): add user profile endpoints` | `GET/PATCH /users/me` with ownership/field rules | 5 |
| S7 | `feat(server): add ImageBB avatar upload handling` | Registration + profile avatar hosting via backend | 5 |
| S8 | `feat(server): add public donor search endpoint` | `GET /donors`, projection, search index | 6 |
| S9 | `feat(server): add donation request creation and scoped listing` | Create/list/details/update/delete per doc 06 §7 | 7 |
| S10 | `feat(server): implement atomic donation claim with 409 handling` | Conditional update in `donation.model.ts` | 8 |
| S11 | `feat(server): add donation status transitions for assigned donor` | Done/canceled rules, volunteer/admin bounds per U-02/U-03 | 8 |
| S12 | `feat(server): add admin user management and dashboard statistics` | Block/unblock/promote endpoints, `GET /stats` | 9 |
| S13 | `feat(server): add Stripe checkout session creation` | Pending fund + Checkout Session (post D-05) | 10 |
| S14 | `feat(server): add Stripe webhook verification and idempotent fund records` | Signature check, conditional success transition, duplicate protection | 10 |
| S15 | `feat(server): add contact submission and Gemini chatbot endpoints` | Contact per U-14; chatbot safety/validation/rate cap per U-15 | 11 |
| S16 | `docs(server): document environment setup and deployment configuration` | Server README, env example, bootstrap runbook | 14 |

## 5. Milestones

| Milestone | After phase(s) | Completion condition (all must hold) |
|---|---|---|
| **M0 — Foundations runnable** | 1–3 | Both apps boot locally; server connects to MongoDB and answers the standard envelope; CORS restricted to the frontend origin; API-1…8 confirmed |
| **M1 — Authenticated identity** | 4–5 | Register/login/reload-persistence work (AC-01…04); profile round-trip with immutable email (AC-05); protected probe endpoints enforce auth + role + blocked |
| **M2 — Core donation loop** | 6–8 | Donor searchable; request create→public list→details→claim→done works end-to-end; concurrent-claim 409 proven (AC-07…13, 21) |
| **M3 — Role dashboards complete** | 9 | Donor/admin/volunteer homes + management screens live; volunteer backend rejections proven; statistics reconciled (AC-14…20) |
| **M4 — Money & AI integrated** | 10–11 | Verified Stripe fund appears exactly once under duplicate webhooks (AC-22/23); chatbot answers safely with disclaimer (AC-24); contact works per U-14 |
| **M5 — Launch-ready** | 12–14 | Polish + hardening sweeps green (AC-26, doc 04 §13); live client/server reload-safe with persistent login (AC-27); READMEs + env docs complete; commit counts met descriptively (AC-28/29) |

## 6. Risks and Dependencies

| Risk | Impact if realised | Mitigation (built into the phases above) |
|---|---|---|
| **Better Auth / Express JWT incompatibility** — pinned version cannot issue Express-verifiable JWTs, or transport choice breaks CORS/session restore (D-01/DB-1) | Protected APIs unbuildable as contracted; reload rule (AC-03) fails | Verification gate **before** Phase 4 auth coding; contract (§6 of doc 06) defines required token properties, not assumed mechanics; pre-agreed escalation (pin capable version vs requirements change) — never invent a parallel auth system (§12 of doc 04) |
| **Role / account-status authorization gaps** — stale token claims trusted, volunteer granted write paths, blocked user slips through | Privilege escalation; volunteer creates/edits requests; blocked user creates/claims (explicit PDF/AC failures) | Current-record loading in `auth.middleware` (doc 02 §6.5); service-layer ownership + blocked checks; Phase 9/13 direct-URL and tamper testing per role; volunteer UI simply omits forbidden actions while backend `403`s them |
| **Atomic claim race** — read-then-update double-assigns one request | Two assignees; broken BR-02; examiner-visible failure | Single conditional update (`_id` + `status:"pending"`, doc 03 §11) as the *only* claim path (generic status endpoint cannot claim); scripted concurrent-confirm test in Phases 8/13 before any dashboard polish on top |
| **Stripe verification / webhook handling** — trusting redirects, unverified signatures, duplicate events double-recording funds (D-05/DB-2) | Fake “successful” funds; inflated totals; lost money truth | Backend-verified amounts only; signature check on raw body before processing; conditional `pending → succeeded` + sparse-unique Stripe-ID indexes make duplicates no-ops (doc 03 §7); Phase 10 tests tampered signatures, duplicates, abandonment |
| **Gemini errors & unsafe answers** — provider outage, diagnosis-grade replies, cost/abuse via open endpoint | Broken widget or unsafe medical content (AC-24 failure) | Server-side proxy with general-info-only instruction + referral (doc 02 §9.4); `503` graceful degradation; message validation + proposed rate cap (doc 06 §10.1); U-15 access decision before exposure; disclaimer always rendered (doc 05 §8.8) |
| **Deployment env & direct-reload behaviour** — missing/mismatched env, CORS errors, deep-link 404s, forced re-login on refresh | Zero-mark risks per PDF deployment guideline (AC-27) | Env contracts (`.env.example` + fail-fast `config/env.ts`) from Phase 1/3, not Phase 14; reload/deep-link tested locally in Phase 4 and again on live origins in Phase 14; webhook URL + CORS origin promoted as first-class env values; cold-start smoke list per route |
| **Open-decision drift** — U-02/U-03/U-07/U-12/U-13/U-14/U-15 decided implicitly by whoever codes first | Acceptance criteria untestable; rework across phases | Decision gates named per phase (§1.3/§2); doc 06 §16 register is the single list to burn down; Phase 13 cannot close with silently-assumed items |

## 7. Final Completion Checklist

Submission is ready only when every item holds (sources: PDF + doc 01 §14):

**PDF requirements & functionality**
- [ ] Registration with all fields (avatar via ImageBB, 8 blood groups, district/upazila, password+confirm); defaults `donor`/`active`; no verification/reset/social flows
- [ ] Login + cross-links; public home/pending-list/search; private details redirect for guests
- [ ] Donation lifecycle `pending → inprogress → done|canceled`; exactly one atomic claim; losers `409`; deletion behind confirmation modal
- [ ] Donor search shows nothing before submit, matches after; dashboard recent-3 with hidden-at-zero; stats cards on admin/volunteer homes
- [ ] Funding page (login-required) with Give Fund; total funding visible on admin/volunteer dashboards

**Roles, security & data**
- [ ] Admin: block/unblock, promote donor→volunteer & donor/volunteer→admin, manage all requests/users; first admin bootstrapped manually in MongoDB
- [ ] Volunteer: view/filter all requests + status update **only** — backend rejects create/edit/delete and user management
- [ ] Blocked users rejected from protected functionality by the backend (valid token notwithstanding)
- [ ] Server-side authorization everywhere; JWTs verified; no passwords/secrets in responses, logs, client bundle, or git history; all secrets env-only
- [ ] Stripe: success only on backend verification; webhook signatures verified; duplicates idempotent; no card data stored
- [ ] Chatbot: general information only, no diagnosis, healthcare-professional referral, Gemini key server-side

**Experience & quality**
- [ ] Responsive mobile/tablet/desktop incl. sidebar dashboard; consistent tokens/components/typography; accessible contrast, focus, labels, keyboard paths
- [ ] Loading / empty / error states on every data surface; Motion purposeful and reduced-motion-safe
- [ ] Phase 13 scenario matrix recorded green (auth, roles, blocked, atomic 409, webhook, search, validation, reload/persistence)

**Deployment, docs & submission**
- [ ] Live client + server with no CORS/404/504 on landing; every route reload-safe; logged-in users stay logged in on private-route refresh
- [ ] Production env complete (DB, Better Auth/JWT, Stripe + webhook secret/URL, Gemini, ImageBB, CORS origin); `.env.example` files accurate, real `.env`s never committed
- [ ] Both READMEs: project name, purpose, live URL, key features, npm packages used; admin-bootstrap runbook included
- [ ] ≥20 meaningful client commits and ≥12 meaningful server commits with descriptive messages (counted in their separate repos)
- [ ] Submission block assembled: admin email, admin password, live site link, client repo link, server repo link

*End of roadmap. Work the phases in order, keep the two commit counters honest, and let no phase close on an unmade decision from §6.*
