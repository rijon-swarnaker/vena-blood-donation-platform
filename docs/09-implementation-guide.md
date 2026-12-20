# 09 — Implementation Guide

**Project:** Blood Donation Application
**Document status:** The single operating manual for building this application (with OpenCode) — read first, keep open while coding
**Date:** 19 December 2026
**Applies to:** every implementation task from repository setup to deployment sign-off. This document contains instructions, not application code.

## How to use this guide

docs 01–08 decide *what* to build and *how it must behave*; this guide decides *how to work* — the order, the habits, and the stop-and-ask rules. If this guide and an earlier document ever disagree, the earlier document wins and the conflict is treated under §2.3.

---

## 1. Project Context

### 1.1 Purpose and objectives

The Blood Donation Application connects people who need blood with registered donors, end-to-end: donors register and are searchable, anyone active can publish a blood donation request, exactly one donor can claim it, and the request is tracked to completion — with role-based dashboards (donor, volunteer, admin), voluntary Stripe funding, and a Gemini chatbot that teaches general donation knowledge. Objectives (doc 01 §2): O-1 connect donors with people in need; O-2 searchable donor profiles by blood group/district/upazila; O-3 single-claimant request lifecycle with clear statuses; O-4 a safe, limited volunteer view; O-5 full admin user/request management plus statistics; O-6 secure, server-verified funding; O-7 general-information chatbot with no personal medical advice; O-8 an original, professional, responsive design (similarity to course examples is an explicit grading failure).

### 1.2 Approved technology stack

| Area | Stack |
|---|---|
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, Motion |
| Backend | Node.js, Express.js, TypeScript, modular structure (doc 02 §4) |
| Database | MongoDB via the official Node.js driver — no ORM (doc 03 §2) |
| Validation | Zod (backend authoritative; frontend mirrors for UX) |
| Authentication | Better Auth (registration/login/sessions) + JWT verification on Express APIs + role-based authorization (mechanism gated by D-01, §6) |
| Integrations | Stripe (funding), ImageBB (avatars), Gemini API (chatbot) — always called from backend service files only |

No other framework, ORM, state/query library, or UI library is approved. Adding one is an architectural change (§9.7).

### 1.3 User roles and permissions (summary — doc 01 §§3–4 govern)

- **Donor** (default for new users, status `active`): own profile; create requests (active only); view/edit/delete **own** requests; confirm (claim) a pending request; as assignee mark `done`/`canceled`; search donors; give/view funds.
- **Volunteer:** view **all** requests, filter by status, update donation status **only**. No create/edit/delete, no user management — enforced by the backend, not just hidden UI.
- **Admin:** manage all users (block/unblock, promote donor→volunteer, donor/volunteer→admin) and all requests; view dashboard statistics. First admin is bootstrapped by manually editing `role` in MongoDB — there is no admin registration.
- **Guest:** home, public pending list, donor search only; private pages/APIs reject.
- **Blocked** (any role, admin-set): no access to protected functionality, even with a valid credential (own-profile read is the sole exception, doc 06 §6.1). Undecided edges (volunteer transition set U-02, admin create/claim U-03, volunteer details/claim U-04, self-claim U-05, edit-by-status U-06) stay undecided until you decide them — §2.3.

### 1.4 Core features

Registration/login/profiles with ImageBB avatars · public pending-request listing + private details with Donate modal · donor search · request lifecycle (`pending → inprogress → done|canceled`, atomic single claim) · three role dashboards incl. statistics · Stripe funding with verified, idempotent records · home-page contact form · Gemini chatbot (general information only) · responsive, accessible UI with loading/empty/error states everywhere.

### 1.5 Workspace (“monorepo”) structure and app responsibilities

The workspace holds two applications plus documentation; each app builds and deploys independently, and git history/commit counts are tracked **per app** (the PDF expects separate client/server repo links and separate commit quotas).

```text
Blood Donation Application/        (workspace root — not itself an app)
├── blood-donation-client/         Frontend (Next.js App Router, doc 02 §10)
│                                    Owns: pages/routes, layouts, components/ui+shared+feature,
│                                    lib/api.ts + lib/auth.ts, session UI. Talks ONLY to the backend.
├── blood-donation-server/         Backend (Express + TypeScript, doc 02 §4.1 exact tree)
│                                    Owns: auth mounting, APIs/authorization, MongoDB access via
│                                    config/db.ts + *.model.ts, Stripe/Gemini/ImageBB calls.
└── docs/ + resources/             Design documents (01–09) and the assignment PDF — reference only,
                                     never imported by either app’s build.
```

The client must never contain a secret, a database call, or a provider key; the server is the only trusted component (docs 02 §3, 04 §10).

## 2. Documentation Priority

### 2.1 What each document governs

| Document | Governs |
|---|---|
| `01-requirements.md` | **What** must be built — business rules, permissions, routes, acceptance criteria (AC-01…AC-29) |
| `02-architecture.md` | **How it is structured** — backend tree/lifecycle, frontend structure, integration boundaries |
| `03-database-design.md` | **Data** — collections, fields, types, defaults, relationships, indexes, atomic-claim shape |
| `04-skills.md` | **Coding standards** — layer rules, TypeScript, naming, security/testing expectations, review checklist |
| `05-frontend-design.md` | **UI/UX** — tokens, components, public/auth/dashboard design, responsive & accessibility behaviour |
| `06-api-contract.md` | **Communication** — endpoints, envelope, status codes, permission matrix, pagination |
| `07-roadmap-and-tasks.md` | **Order** — the 14 phases, checklists, commit plan, milestones |
| `08-testing-and-security.md` | **Proof** — test strategy/cases (T-01…T-42), security controls, pre-deployment gate |
| `09-implementation-guide.md` (this doc) | **Workflow** — how OpenCode works day to day; overrides nothing above |

### 2.2 Reading rule

Before implementing a feature, read the rows that govern it (e.g. a donation feature touches 01 §§7–8, 02 §8, 03 §6/§11, 04 §§4–5, 05 §§8.5/10, 06 §7, 07 Phase 7–8, 08 §§3–4). Skimming the one relevant section is required; guessing from memory of the session summary is not.

### 2.3 Conflict protocol (no silent choices)

If two documents — or a document and your instruction — conflict, or a needed detail is marked ❓/U-xx/D-xx/DB-x/undecided:

1. **Stop before coding that part.** Do not pick an interpretation silently.
2. State the conflict concisely: the two sources, the exact decision needed, and the options with consequences.
3. Ask the user (question tool) and wait for the decision.
4. Record the outcome by updating the governing document(s) (§3 step 10) so the next task inherits it.

Known standing examples: PDF §2.1 vs §4.3 on volunteers (resolved in doc 01 C-01 — detailed rule wins); D-01 Better Auth/JWT mechanics (verify, never assume); U-02…U-06 permission edges (doc 06 §16).

## 3. Implementation Workflow

Every task, however small, follows these steps in order:

1. **Inspect the existing project.** List the target app’s files, check git status/history, and find the existing components/utilities/endpoints for this area. Reuse beats recreate (doc 04 §12).
2. **Read the relevant documentation** per §2.2 for this feature, including its tests (§8 of this guide names them per feature).
3. **Identify dependencies and affected files.** Note prerequisites (earlier roadmap phases), open-decision gates, and every file the change will touch on both sides of the API seam.
4. **Explain the proposed implementation briefly** — what will change, in which files, against which doc 01 rule/AC — then proceed. If step 3 surfaced a conflict or undecided decision, §2.3 applies *here*, before any code.
5. **Implement one logical feature at a time.** Smallest complete slice (backend endpoint(s) + frontend consumption for that slice), following §§4–7 below. No drive-by refactors of unrelated code.
6. **Follow the approved architecture and standards** (docs 02/04/05): exact folders, layer responsibilities, naming (doc 04 §6), tokens (doc 05 §6).
7. **Validate inputs and enforce authorization on the server** for every new/changed endpoint: Zod at the route, auth → role → blocked → ownership in order (doc 02 §6.5). Frontend validation is UX only.
8. **Test the implemented feature** with the checks named for it in §8/doc 08 (typecheck/build of the touched app(s) plus the scenario tests that apply — including negative tests: wrong role, blocked, tampered IDs).
9. **Fix errors before moving forward.** A red check or failed scenario blocks the next feature; do not stack work on a broken base, and do not downgrade a test to make it pass.
10. **Update documentation when decisions change.** Implementation discoveries that alter doc 06 shapes, doc 03 fields, or open-decision answers are written back into those documents in the same task; code and docs must never silently diverge.
11. **Summarize and checkpoint.** Report: what was built, which ACs/tests now pass, what remains, and any decisions taken. Then commit per §11 discipline (each app in its own repo/history).

## 4. Frontend Implementation Rules

Structure and responsibilities per doc 02 §10.2–§10.3; visual behaviour per doc 05.

- **App Router:** one thin `page.tsx` per route (doc 02 §10.4 paths), nested layouts for chrome (public navbar/footer vs dashboard sidebar with no top navbar), `loading/error/not-found` route states. Pages compose feature components; logic lives in components/`lib`, not pages.
- **Server vs Client Components:** Server Components by default; `"use client"` only on the smallest interactive island (forms, modals, filters, widget). Client components never import server-only code or secrets (doc 04 §3.1).
- **TypeScript & components:** explicit props, literal-union types for statuses/roles/blood groups (`lib/constants.ts`), no unexplained `any` (doc 04 §5). Build from `components/ui/` (shadcn) → `shared/` → feature folders mirroring backend modules; extend shared components instead of duplicating look-alikes.
- **API integration:** `lib/api.ts` is the *only* backend caller (credential per D-01 contract, central error mapping: `401`→login, `403`→access message, `422`→field errors, claim `409`→“already claimed”, doc 06 §4). Server Components may fetch initial data through it; mutations refetch through it. No page-level `fetch`, no direct provider calls.
- **States are mandatory:** every data surface implements loading (skeleton), empty, error, and success/pending-mutation states (doc 05 §7). Optimistic success is forbidden for claims and payments.
- **Authentication-aware navigation:** navbar/sidebar render from the *current* session user/role (`use-current-user`); guests hitting private routes are redirected to login (UX), and the API still rejects them (doc 02 §6.5). Session restores on reload/deep-link without forced re-login (AC-03).
- **Protected pages & dashboards:** role-shaped `/dashboard` (donor welcome+recent, admin/volunteer stats), sidebar entries per role, volunteer sees status-only actions — absence in UI plus backend rejection both required (doc 08 §4 matrix).
- **Responsive & accessible:** mobile-first breakpoints, 44 px targets, sidebar drawer on small screens, table overflow handling, semantic landmarks/labels, visible focus, AA contrast, reduced-motion honoured (doc 05 §§11–13). Verify at 375/768/1024/1280 before calling a screen done.

## 5. Backend Implementation Rules

Structure is doc 02 §4.1 **exactly** — the five modules, `config/`, `middlewares/`, `utils/`, `routes/`, `types/`, and root files. No additional folders/files, no alternative layering, no Mongoose.

- **App setup:** `app.ts` assembles (JSON, CORS allow-list from `config/env.ts`, raw-body exception for Stripe webhook, `routes/index.ts` mount, global error handler last); `server.ts` only validates env → connects DB → listens (doc 02 §4.3).
- **Layer responsibilities (never blurred):** `*.route.ts` declares the endpoint, attaches auth → role → `validateRequest`, and holds that module’s Zod schemas; `*.controller.ts` adapts HTTP and replies via `sendResponse.ts`; `*.service.ts` owns all business rules and provider calls; `*.model.ts` owns collection access and document types (doc 03).
- **MongoDB via the official driver:** one connection from `config/db.ts`; typed operations through model files; doc 03 collections/fields/indexes verbatim; server-generated timestamps; integer smallest-unit money; atomic conditional updates for claim and fund confirmation (§7).
- **Zod validation:** schemas in the owning `*.route.ts`, applied by shared `middlewares/validateRequest.ts`; shape only — authorization lives in services. Server-owned fields are never accepted from clients (doc 06 §2).
- **Centralized errors:** expected failures thrown as `AppError` (with status), async rejections forwarded by `catchAsync.ts`, everything formatted by `globalErrorHandler.ts` — no ad-hoc error bodies, no stack/secret leakage (doc 06 §14).
- **JWT auth & roles:** `auth.middleware.ts` verifies per the D-01-verified contract and loads the current user; `role.middleware.ts` enforces per-route allow-lists; services then enforce blocked status and ownership (doc 02 §6.5). Consistent envelopes/status codes per doc 06 §§4/13 for every response.

## 6. Authentication and Permission Rules

1. **Better Auth owns** registration, login, logout, and sessions (mounted in `auth.route.ts`, configured in `auth.model.ts`); passwords/hashes/sessions are never handled, stored, or duplicated by application code.
2. **Express APIs independently verify** the configured JWT strategy in `auth.middleware.ts`. **Do not assume** Better Auth automatically provides a token compatible with Express verification — its issuance, signing/key material, transport, storage, expiry, and logout semantics must be verified against the pinned version first (D-01/DB-1, doc 06 §3), and the answers recorded before auth-adjacent code is written.
3. **Role and status come from the current database record**, loaded per request — never trusted from token claims — so blocking/promotion takes effect immediately.
4. **New users** are created server-side as `donor` / `active`; clients cannot choose role or status.
5. **First admin** is assigned manually by editing `role` in MongoDB; there is no admin-registration path.
6. **Blocked users** (`status:"blocked"`) cannot access protected functionality — create, claim, mutate profile, fund — even with a valid credential (own-profile read remains, doc 06 §6.1).
7. **Volunteers** only view/filter all requests and update donation status (bounded by U-02 once decided); create/edit/delete and all user management are backend-rejected.
8. **Donors** manage only their own requests (view/edit/delete own; claim any eligible pending request; complete/cancel only requests assigned to them). Admins may manage any user’s requests (create/claim edges remain U-03).
9. **Frontend hiding is never authorization.** Every ✗ in the doc 08 §4 matrix must also fail as a direct API call.

## 7. Critical Business Rules

Preserve these exactly; if an implementation choice threatens one, §2.3 applies.

- **Lifecycle:** `pending → inprogress → done | canceled` (terminal). Create always forces `pending` with requester identity from the session (BR-01/BR-09); no return to `pending`, no re-assignment.
- **Transitions:** only the assigned donor moves `inprogress → done|canceled` (BR-03). Volunteer/admin status transitions only within U-02/U-03 once decided. Claims happen **only** via the confirm action — the generic status endpoint must never assign a donor.
- **Atomic confirmation:** one conditional MongoDB update matching `_id` **and** `status:"pending"`, setting status + assignee snapshots together (doc 03 §11). Exactly one winner; concurrent/subsequent attempts on a non-pending request → **HTTP `409 Conflict`**, no partial writes. Read-then-write claiming is prohibited.
- **Blocked users** cannot create requests or confirm donations (backend `403`, BR-05) — and, per §6.6, no other protected functionality either.
- **Stripe:** amounts charged/recorded are backend-determined; a fund becomes `succeeded` **only** on signature-verified Stripe events (webhook raw-body verification), processed idempotently (duplicate events change nothing); frontend return pages only *read* verified status. No card data is stored, logged, or transited by this app (FR-01…FR-04, doc 03 §7). Mechanics (Checkout vs PaymentIntent, webhook vs return verification) follow the D-05/DB-2 decision — do not hard-code an assumed variant before it.
- **Gemini chatbot:** backend-proxied only (`contact.service.ts`), key server-side; general information on eligibility/preparation/process/aftercare; never diagnoses, never decides personal eligibility, always refers personal questions to healthcare professionals; failures degrade to the widget error state (AI-01…AI-04).
- **ImageBB avatars:** uploads happen through the backend (`auth.service.ts` at registration, `user.service.ts` on profile — doc 02 §9.2); only the hosted URL is stored (`avatarUrl`), key stays server-side; required/limits per U-08.
- **Public vs private routes:** public = home, pending list, donor search (and contact/chatbot per U-14/U-15 proposals); private = details, funding, all dashboards/APIs. Guests opening private details are redirected to login in UI and answered `401` by the API; wrong-role deep links expose no data (AC-04/AC-20).

## 8. Feature-by-Feature Implementation Order

Follows doc 07’s 14 phases, grouped by feature. “Consult” = read before coding that row.

| # | Feature (doc 07 phase) | Consult | Frontend | Backend | Depends on | Done when | Required tests |
|---|---|---|---|---|---|---|---|
| F1 | Repos, env contracts, foundations (Ph. 1–3) | 02 §§3–4, 04 §2, 06 §§2/4 | Shell, tokens, layout/shared components, home shell, `lib/api.ts` | Boot path, `env.ts`/`db.ts`, error/response plumbing, router mounting | — (confirm doc 06 API-1…8 first) | Both apps boot; server on real MongoDB; standard envelope on 404s | Doc 08 §9: boot/env/CORS probes |
| F2 | Auth + JWT gate (Ph. 4) | 01 §5, 02 §6, 06 §§3/5, 03 §4 | Login/register forms, session provider/hook, guards, reload persistence | D-01 verification → Better Auth wiring, avatar-upload, auth/role middleware | F1; D-01/DB-1 answers | Register→login→reload→protected call works; guests `401` (AC-01…04, 06) | T-01…T-09 |
| F3 | Profiles & accounts (Ph. 5) | 01 §5.6, 03 §5, 06 §6.1–6.3, 05 §10.2 | Profile locked/edit/save card, avatar replace | `GET/PATCH /users/me`, avatar endpoint, user indexes | F2 | Round-trip persists; email immutable; blocked mutations `403` (AC-05) | T-01/T-08 + profile tamper cases (§9.1 of doc 08) |
| F4 | Donor search (Ph. 6) | 01 §6.4, 06 §6.7, 03 §10, 05 §8.6 | Search page per doc 05 §8.6 | `GET /donors` projected query + index | F3 data; U-07, U-17 decided | Nothing pre-submit; exact matches after; empty state (AC-21) | T-24 adaptation + `422` cases |
| F5 | Donation CRUD (Ph. 7) | 01 §§6.2/6.5/8, 03 §6, 06 §7.1–7.6, 05 §8.5/§10.2 | Public cards, create/edit forms, tables/modals, details shell | Donation module CRUD + scoped lists + indexes | F2–F3 | Forced `pending`; owner-scoped; volunteer writes `403` (AC-07/08/12/13/15) | T-10…T-13, T-19, T-20 |
| F6 | Atomic claim & completion (Ph. 8) | 01 §7–8 BR-02/03/06, 03 §11, 06 §7.7–7.8, 05 §8.5 | Donate modal + claim states (incl. 409), Done/Canceled actions | Conditional update in `donation.model.ts`; status-transition rules | F5; U-02/U-03/U-05 noted | One winner under concurrency; assignee-only completion (AC-09…11) | T-14…T-18 (concurrency test mandatory) |
| F7 | Dashboards & admin (Ph. 9) | 01 §§6.5–6.7, 05 §10, 06 §§6.4–6.6/6.8, 03 §10 | Role homes, all-users, all-requests (volunteer status-only), stats cards | Admin user endpoints, role transitions, `GET /stats` | F5–F6; U-12 decided | AC-14/16/17/18/19/20 all demonstrable; first admin bootstrapped manually | T-21…T-23, T-25 |
| F8 | Stripe funding (Ph. 10) | 01 §9 FR-01…04, 03 §7, 06 §8, 05 §8.7 | Funding page, Give Fund, verified-status return flow | Checkout creation, pending fund, signed webhook, idempotent success | F2, F7 views; D-05/DB-2 + U-13 decided | Test payment → exactly one `succeeded` record (AC-22/23) | T-26…T-30 |
| F9 | Contact + chatbot (Ph. 11) | 01 §§6.1/10, 03 §8, 06 §§9–10, 05 §§8.8/10 | Contact form; chatbot widget with disclaimer/states | Contact endpoint per U-14; Gemini proxy + validation + rate cap in `contact.service.ts` | F1–F2; U-14, U-15 decided | AC-24; contact acknowledged per decision | T-35…T-40 |
| F10 | Polish, hardening, deploy (Ph. 12–14) | 05 §§11–13, 08 §§9–10, 07 Ph. 12–14 | Responsive/a11y/Motion pass; prod build hygiene | Security sweep fixes; prod env/webhook/CORS verification | F1–F9 | §10 of doc 08 + §12 below fully green on deployed origins | T-41/T-42 + full §9 re-run + launch smoke |

## 9. OpenCode Working Rules

Hard rules for every task (doc 04 §12 restated as instructions):

1. **Never modify unrelated files.** Touch only what the feature requires; mention any necessary neighbour change in the step-4 explanation first.
2. **Never create duplicates** — no second button/table/modal component, route helper, service, or utility when `shared/`, `ui/`, `lib/`, `utils/`, or the owning module already covers it. Search before writing.
3. **Never add a dependency silently.** New packages need a stated reason and user approval (confirmed stack, §1.2); test tooling follows doc 08 §1 proposals, adopted by the same rule.
4. **Never hardcode secrets** — no keys, URIs, tokens, or credentials in code, fixtures, tests, screenshots, or commits; env names only in `.env.example`.
5. **Never bypass validation or authorization** — no endpoint without Zod + the auth chain; no “temporary” public variant of a protected route; no trusting role/status/identity/amounts from the client.
6. **Never ship mock data as functionality.** Mocks/stubs may parallelise a phase internally (doc 07 §1.2) but a feature is not done until it runs against the real backend/DB; test fixtures live in tests, never in production code paths.
7. **Never claim completion without verification** (§3 step 8, §10 below). Report actual check results; “should work” is not a result.
8. **Never make destructive changes without permission** — no deleting data/collections/files, resetting DBs, force-pushing, or rewriting history without explicit approval. Prefer additive, reversible steps.
9. **Ask before architectural changes** — new folders/files outside doc 02’s tree, new endpoints beyond doc 06, schema changes beyond doc 03, permission changes beyond doc 01, or any §2.3 conflict: stop, explain options concisely, wait for the decision.
10. **Stay consistent with all approved documents.** When in doubt, the governing document for that question (§2.1 table) decides; this guide never overrides docs 01–08.

## 10. Feature Completion Standard (Definition of Done)

A feature is complete **only when all** of the following hold; otherwise it is in progress, however good it looks:

- [ ] Requirement satisfied (named doc 01 BR/FR/AC, or doc 06 endpoint behaviour)
- [ ] UI responsive (375/768/1024/1280 per doc 05 §11), accessible (focus/labels/contrast), tokens-only styling
- [ ] API integration works end-to-end against the real backend (no mock-only close)
- [ ] Validation (Zod both sides, server authoritative) and server-side authorization (role + blocked + ownership) implemented and negative-tested
- [ ] Loading, empty, error, and success/pending states handled (incl. 409-specific claim copy where relevant)
- [ ] Relevant tests pass: typecheck/build clean for touched apps + the §8/doc 08 scenarios for this feature (incl. concurrency/webhook tests where applicable)
- [ ] No known critical errors remain (no open High-priority failures; lesser issues recorded, not hidden)
- [ ] Documentation updated where implementation decisions changed anything in docs 01–08, and the change summarized per §3 step 11

## 11. Development and Commit Discipline

- **Small, logical changes:** one feature/slice per working unit (doc 07 phases are the default slicing); a commit should be reviewable and revertible on its own.
- **Meaningful messages:** descriptive, imperative, scoped to the app (`feat(client): …`, `feat(server): …` style per doc 07 §4’s suggested breakdown — adapt wording to the actual change). One message = one true statement about that commit.
- **Counts are outcomes, not targets to game:** the PDF requires ≥20 meaningful client and ≥12 meaningful server commits. Reach them by slicing real work finely (doc 07 §4 lists 22 + 16 natural units) — **never** create artificial commits, empty-tweak commits, or split one logical change into fragments solely to inflate the count; never squash away genuine history either.
- **Separate, clear progress:** commit client work in the client repo and server work in the server repo, each telling its own story in phase order; keep `.env`/secrets out of every commit (doc 08 §8 history check before submission).
- **Commit only verified work:** a commit lands after §3 step 8–9 for its slice (checks green, feature works); WIP states live uncommitted or on the developer’s own branch discipline — never as broken mainline history presented as progress.

## 12. Final Project Verification

Run in order; submission requires every box (merges doc 01 §14, doc 07 §7, doc 08 §10):

**Assignment & functionality**
- [ ] All PDF requirements demonstrated: registration fields/defaults, login, dashboards (donor/volunteer/admin), request lifecycle + atomic claim, public list/search/funding pages, chatbot, contact section, footer
- [ ] Doc 01 AC-01…AC-29 each verified with evidence (not assumed), Phase 13 sweep recorded

**Integrations**
- [ ] Better Auth flows + Express JWT verification proven against the D-01-recorded mechanism (incl. reload persistence AC-03)
- [ ] Stripe: test payment → webhook → exactly one verified fund; duplicate/tampered events handled; no card data anywhere
- [ ] ImageBB avatars round-trip (register + profile); Gemini answers general questions safely with referral; provider outages degrade gracefully

**Security & permissions**
- [ ] Doc 08 §4 matrix holds under direct-API testing (volunteer limits, blocked rejection, ownership) — UI hiding never the only barrier
- [ ] No secrets in code, bundles, logs, responses, or git history; CORS = deployed origin only; HTTPS on both origins; generic error envelopes

**Testing & deployment**
- [ ] Doc 08 §9 High-priority cases (and all §10 launch gates) re-run green on deployed origins; responsive/a11y pass at 375–1280 px
- [ ] Live client + server: no CORS/404/504 on landing, every route reload/deep-link-safe, persistent login intact (AC-27)

**Docs, env & submission**
- [ ] Both READMEs complete (name, purpose, live URL, key features, npm packages); `.env.example` files accurate; bootstrap runbook written
- [ ] Commit counts verified separately per repo (≥20 client / ≥12 server, descriptive, no artificial commits)
- [ ] Submission block assembled outside git: admin email + password, live site link, client repo link, server repo link

*End of implementation guide. Work the phases in doc 07 order, obey the workflow in §3, and let docs 01–08 — not improvisation — settle every question the code raises.*
