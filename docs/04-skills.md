# 04 — Development Skills and Coding Standards

**Project:** Blood Donation Application
**Document status:** Working standards for all implementation — read before writing code
**Date:** 19 December 2026
**Sources of truth:** `docs/01-requirements.md` (rules), `docs/02-architecture.md` (structure), `docs/03-database-design.md` (data model). Where this document and those disagree, those documents win; where they are silent, this document states a convention — it never invents a business rule.

## How to use this document

- New work starts by finding the relevant rule in docs 01–03, then following the standard here that implements it.
- “Must” = acceptance-relevant (security, authorization, data correctness). “Should” = default practice; deviate only with a stated reason.
- Open decisions inherited from docs 01–03 (Better Auth/JWT verification D-01/DB-1, Stripe mechanics D-05/DB-2, search semantics U-07, contact storage U-14, statistics U-12, etc.) stay open until decided — code must not quietly settle them (§12).

---

## 1. Development Philosophy

1. **Requirements first, code second.** Every feature traces to a doc 01 rule (BR/FR/AI/AC IDs where they exist). If a change cannot name its requirement, it probably does not belong in the MVP.
2. **Follow the approved architecture exactly.** Backend: doc 02 §4 (five modules, `Route → Middleware → Controller → Service → Model/Database → Response`). Frontend: doc 02 §10 (`src/app` routes, feature components, single `lib/api.ts` caller). Database: doc 03 collections/indexes. No parallel structures, no new top-level folders or libraries without a decision.
3. **Trust nothing from the client.** The backend validates shape (Zod), authenticates, authorizes by current role/status/ownership, and sets every server-owned field (status, requester identity, assignee, amounts, timestamps). Frontend checks are UX only.
4. **Simple beats clever.** Prefer the smallest change that satisfies the requirement: reuse an existing component/util before writing one, extract a shared abstraction only at the second/third real use, and delete dead code and unused dependencies when touched.
5. **Verify before “done.”** Run the checks relevant to the change (typecheck/build for the touched app, plus the §11 scenarios it affects) and re-read the diff for rule violations (§13) before committing.
6. **Submission quality is a requirement, not polish.** Meaningful commits (≥20 client, ≥12 server, descriptive messages — doc 01 §6.11), a professional README, secrets only in env vars, and a production build with no CORS/404/504 or reload errors (§11) are acceptance gates.

## 2. Technology Stack

Use exactly the confirmed stack (doc 01 §1.2, doc 02 §2). Adding a package is a decision, not a convenience: if a library is not listed here, propose it first (§12.4).

| Area | Technology | Standard in one line |
|---|---|---|
| Frontend framework | Next.js App Router + React | Server Components by default; client islands only where interactive (§3) |
| Frontend language | TypeScript | Strict types everywhere (§5) |
| Styling / UI | Tailwind CSS + shadcn/ui | Tokens in `globals.css`; primitives in `components/ui/` (§3.4) |
| Animation | Motion | Subtle, purposeful, accessible (§3.4) |
| Backend runtime | Node.js + Express + TypeScript | Modular layout of doc 02 §4 (§4) |
| Database | MongoDB, official Node.js driver | Via `config/db.ts` + `*.model.ts` only; no ORM (§4.3, doc 03) |
| Validation | Zod | Backend authoritative; frontend mirrors for UX (§§4.5, 9.1) |
| Auth | Better Auth + JWT verification + role authorization | Contract/gate in doc 02 §6 — verify pinned-version behaviour, never assume it |
| Payments / images / AI | Stripe / ImageBB / Gemini API | Called only from backend module service files (doc 02 §9) |

## 3. Frontend Coding Standards

Structure follows doc 02 §10.2–§10.3 (`src/app`, `src/components/{ui,layout,shared,auth,user,donation,fund,contact}`, `src/lib`, `src/hooks`, `src/providers`, `src/types`). Do not invent parallel folders.

### 3.1 Next.js and React

- **App Router conventions:** one `page.tsx` per route segment in `src/app/` (paths per doc 02 §10.4); shared chrome in `layout.tsx` (root public navbar/footer; dashboard sidebar layout with no top navbar); `loading.tsx` / `error.tsx` / `not-found.tsx` provide route states — pages must not hand-roll spinners or error screens where these/shared state components already exist.
- **Server vs Client Components:** pages and read-only display components are Server Components. Add `"use client"` only to the smallest interactive island that needs it (forms, modals, filters, dropdowns, chatbot widget, Motion wrappers) — never to a whole page subtree just to use a hook or handler.
- **`"use client"` discipline:** a client component must not import server-only code (env secrets, `lib/api.ts` server paths, anything database/provider related). Data enters client components as typed props from a Server Component parent, or is fetched on interaction through `lib/api.ts` (§3.2).
- **Protected routes and dashboard layout:** frontend guards (session/role from `hooks/use-current-user.ts`) only shape what is rendered and where guests are sent (private details/funding/dashboard → login). They are UX, never enforcement — direct URL entry by the wrong role must still yield no data because the backend rejects it (§11 tests this).
- **Route organisation:** pages stay thin — they compose feature components from `src/components/<module>/` and pass data down. Business logic, fetching, and mutation handling live in those components/`lib/api.ts`, not inline in `page.tsx`.

### 3.2 Data fetching and API calls

- **One caller:** every backend request goes through `src/lib/api.ts` (doc 02 §10.8). No `fetch` scattered in pages/components, no direct calls to MongoDB, Stripe, Gemini, or ImageBB from the browser.
- **Server-side fetching:** Server Components fetch initial page data through the API layer and pass typed props down. Client Components fetch on interaction (search submit, filter change, pagination, mutations), then refetch through the same layer after a successful mutation. There is no query-cache library in the stack — do not add one silently (§2).
- **Credentials:** protected calls attach the credential exactly as the D-01-verified contract specifies (doc 02 §6.3) — in `lib/api.ts` only, never per component.
- **Failure mapping is central:** `lib/api.ts` maps unauthenticated → login, forbidden → access message, validation → form errors, **409 on claim → “already claimed”** in the Donate modal, others → page error state. Components render states; they do not re-interpret HTTP codes individually.

### 3.3 Component architecture

- **Layers:** `components/ui/` = shadcn/ui primitives (compose/wrap, do not fork-edit casually); `components/layout/` = site chrome; `components/shared/` = cross-feature pieces (headings, status badges, loading/empty/error states); `components/<module>/` = feature components (forms, tables, modals) mirroring backend module names.
- **Focused components:** one component, one job (e.g. `RequestTable` renders rows; `DonateModal` owns claim confirmation; `StatusFilter` owns filter UI). If a component handles fetching + three unrelated forms + routing, split it.
- **Props down, callbacks up:** parents pass data and handler props; children do not reach into siblings or the router for data that belongs to the parent. Session is the only global context (§7.3).
- **Reuse before duplicating:** search `components/shared/` and existing feature components first. A look-alike table/badge/modal is a defect — extend the shared one with props/variants instead.
- **Server-owned values are read-only UI:** requester name/email, donor name/email in the Donate modal, profile email, and statuses render as text/disabled fields — never editable inputs whose values get submitted as truth.

### 3.4 Styling, UI, and Motion

- **Tailwind conventions:** utility classes in JSX; shared colours/fonts/spacing only via the tokens in `src/app/globals.css`. No inline `style` colour hacks, no per-page colour inventions, no global CSS outside the token file.
- **shadcn/ui usage:** build from `components/ui/` primitives with the project’s variants; keep button style, heading style, card sizing, and spacing rhythm uniform across pages (doc 01 §6.10).
- **Responsive by default:** design mobile → tablet → desktop; dashboard sidebar collapses to mobile navigation; tables must remain usable on small screens (stack/scroll by container, not by shrinking text to unreadability).
- **Accessible interactive elements:** real buttons/links (not clickable divs), visible focus states, labels tied to inputs, sufficient contrast, keyboard-reachable modals/menus. Animation must respect reduced-motion expectations where the library exposes it.
- **Motion:** purposeful only — page/modal transitions, subtle entrances. No decorative animation on data tables, no animation that delays or obscures loading/error/empty states.

## 4. Backend Coding Standards

The backend follows doc 02 §4 exactly. This section is the day-to-day coding rulebook for that structure; it introduces no alternative layout.

### 4.1 Module and layer responsibilities

Every feature lives in its module under `src/modules/{auth,user,donation,fund,contact}/` with the same four files. Responsibilities are not interchangeable:

| Layer (file) | Does | Never does |
|---|---|---|
| Route (`*.route.ts`) | Declares endpoint, attaches middleware chain in order (auth → role → validate), defines that module’s Zod schemas (§4.5) | Business logic, database calls |
| Controller (`*.controller.ts`) | Reads validated input + authenticated user, calls one service function, replies via `sendResponse.ts` | Business rules, MongoDB access, ad-hoc error shapes |
| Service (`*.service.ts`) | All business logic: ownership/blocked/lifecycle checks, provider calls (Stripe, Gemini, ImageBB), statistics assembly; throws `AppError` for expected failures | HTTP request/response formatting |
| Model (`*.model.ts`) | Collection access + stored-document types for its module (doc 03), e.g. the atomic claim operation | Authorization decisions, HTTP types |

Cross-cutting files keep their single jobs: `config/env.ts` (all env reads + startup validation), `config/db.ts` (the one MongoDB connection), `middlewares/auth.middleware.ts` (verify + load current user), `middlewares/role.middleware.ts` (role allow-list), `middlewares/validateRequest.ts` (shared Zod application), `middlewares/globalErrorHandler.ts` (all error formatting), `utils/catchAsync.ts`, `utils/sendResponse.ts`, `utils/AppError.ts`, `routes/index.ts` (aggregates the five routers), `types/index.d.ts` (request augmentation/shared ambient types). `app.ts` assembles (incl. the raw-body exception for Stripe signature verification, doc 02 §4.3) and `server.ts` only boots.

### 4.2 Request lifecycle (unchanged)

`Route → Middleware → Controller → Service → Model/Database → Response` — authenticate first, then role, then validate, then controller (§9 for error exits). Public routes skip auth/role; nothing else changes.

### 4.3 MongoDB with the official driver

- All access goes through the `config/db.ts` connection and the owning `*.model.ts`. No per-module clients, no ORM (doc 03 §2).
- Use typed driver calls (`findOne`, `updateOne`/`findOneAndUpdate`, `countDocuments`, aggregations for statistics) with the doc 03 collection/field names and indexes. Never string-build queries; values always come from validated input or the authenticated user.
- **Atomic where it matters:** donation claiming is the single conditional update of doc 03 §11 (`_id` + `status: "pending"` in one filter; zero matches → `409`). Read-then-write for status transitions is a defect. Funding confirmation is likewise a conditional `pending → succeeded` transition, idempotent by the sparse-unique Stripe ID indexes (doc 03 §7).
- Timestamps are server-generated; model-layer updates maintain `updatedAt`. Money stays integer smallest-unit (doc 03 §2). No card data is ever stored (doc 03 §7).

### 4.4 Authentication and authorization (coding rules)

- Protected routes always run `auth.middleware.ts` then `role.middleware.ts`; services then enforce blocked-status and ownership against the **current** user document (doc 02 §6.5). A valid token for a now-blocked user must still be rejected by protected operations.
- New accounts default server-side to role `donor`, status `active`; clients cannot choose either. Role/status changes happen only through admin operations in `user.service.ts` (plus the manual first-admin bootstrap in MongoDB, doc 01 §3.3).
- JWT handling follows the D-01-verified contract only (doc 02 §6.4): verify signature/expiry with the configured key material from `config/env.ts`, derive identity, then load the current user. Never mint tokens with ad-hoc secrets, never trust role/status claims over the loaded record, never assume undocumented Better Auth token behaviour.
- Passwords are hashed/verified only by Better Auth. Application code never stores, logs, compares, or returns credential material; user responses project application fields only (doc 03 §13).

### 4.5 Validation (backend)

- Each module’s Zod schemas live in its `*.route.ts` beside the endpoint (doc 02 §5) and run through the shared `validateRequest.ts`. No separate validation files (doc 02 §4.1 structure).
- Schemas validate **shape only**: types, required fields, email format, enum membership, query shapes. Authorization, ownership, blocked checks, and lifecycle rules belong in services — a valid-shaped request from the wrong user must still fail there.
- Server-owned fields are excluded from input schemas (create-request status, requester identity, role/status, amounts) and set in the service from the authenticated user/server state. Unresolved-value rules stay out until decided (geo pairing U-10, past dates U-11, password policy U-09).

### 4.6 Async, errors, and responses

- `async/await` throughout; every async handler is wrapped so rejections reach `next(error)` (`utils/catchAsync.ts`). No dangling promises, no `.catch` that swallows errors into fake successes.
- Expected failures are thrown as `AppError` with the intended HTTP status (e.g. claim conflict → 409, doc 03 §11); unexpected failures propagate untouched. `middlewares/globalErrorHandler.ts` is the only place error responses are formatted — controllers/services must not build ad-hoc error bodies, leak stack traces, or log secrets.
- Every success response leaves through `utils/sendResponse.ts` with the API’s standard envelope (shape owned by the API design, doc 02 §4.2). Consistency beats per-endpoint creativity.

## 5. TypeScript Standards

Applies to both apps; strict mode is expected (`tsconfig.json`, doc 02 §4.3).

- **Explicit props and boundaries:** type every component’s props, every service/controller function’s inputs and return, and every API response at the boundary. Prefer a named type (`DonationRequest`, `CreateDonationRequestInput`) over inline structural repetition.
- **Where types live:** stored-document types in the backend module’s `*.model.ts` (doc 03); request-input types inferred from Zod schemas (`z.infer`) in the route module; frontend API-contract types in `src/types/index.ts` (doc 02 §10.3). Ambient cross-cutting types (authenticated request user) in `types/index.d.ts`.
- **Enums as literal unions:** roles, statuses, blood groups are string-literal unions matching doc 03 (e.g. `'pending' | 'inprogress' | 'done' | 'canceled'`), mirrored on the frontend via `lib/constants.ts`. Do not scatter raw status strings through components/services.
- **No unnecessary `any`:** unknown data (provider payloads, error objects) starts as `unknown` and is narrowed by checks/Zod parsing. `any`, `as` casts, and non-null assertions (`!`) require a comment explaining why the value is provably safe — and are still review findings by default.
- **Nullable discipline:** model optionality honestly (`assignedDonorId: string | null`, `avatarUrl: string | null` per doc 03). UI must handle empty/null explicitly (empty states, hidden sections) instead of assuming presence; services must not dereference possibly-missing documents without a decision.
- **API typing:** frontend calls through `lib/api.ts` return typed results keyed to the standard envelope; components consume those types, never raw `Response`/untyped JSON. Backend services return domain types; controllers do not re-shape them ad hoc.

## 6. Naming Conventions

Consistency with docs 02–03 names is mandatory; these rules make new names predictable.

| Thing | Convention | Examples (from approved docs) |
|---|---|---|
| Backend folders/files | Lowercase; module files `<module>.<layer>.ts` | `modules/donation/donation.route.ts`, `middlewares/validateRequest.ts`, `config/db.ts` |
| Frontend files | Route files fixed by Next (`page.tsx`, `layout.tsx`); components `PascalCase.tsx`; hooks/lib `camelCase.ts` | `DonateModal.tsx`, `use-current-user.ts`, `lib/api.ts` |
| React components | `PascalCase`, noun-first feature names | `RequestTable`, `StatusFilter`, `DashboardSidebar`, `GiveFundButton` |
| Functions | `camelCase` verb phrases | `createDonationRequest`, `claimDonationRequest`, `blockUser`, `getCurrentUser` |
| Variables | `camelCase`; booleans as questions | `requesterId`, `isBlocked`, `hasSubmittedSearch` |
| Types/interfaces | `PascalCase` nouns; inputs suffixed `Input`, stored docs unsuffixed | `DonationRequest`, `CreateDonationRequestInput`, `UserRole`, `BloodGroup` |
| Constants | `SCREAMING_SNAKE_CASE` for value lists; literal-union types alongside | `BLOOD_GROUPS`, `DONATION_STATUSES` (mirrored in frontend `lib/constants.ts`) |
| API endpoints | Follow the API design document’s literals (doc 02 §4.2); frontend routes exactly as doc 02 §10.4 | `/dashboard/my-donation-requests`, `/dashboard/all-blood-donation-request` |
| MongoDB collections/fields | Doc 03 names verbatim: camelCase collections, camelCase fields, `createdAt`/`updatedAt` | `donationRequests`, `funds`, `requesterId`, `stripePaymentIntentId` |
| Environment variables | `SCREAMING_SNAKE_CASE`; server secrets unprefixed and backend-only; frontend exposes only `NEXT_PUBLIC_*` | e.g. database URI/Stripe/Gemini keys server-side; API base URL as `NEXT_PUBLIC_*` (exact names fixed in each app’s `.env.example`, validated by `config/env.ts`) |

Additional rules: no abbreviations users must decode (`request` over `req` in domain code; framework-owned names like `req`/`res` in handlers are fine); one name per concept everywhere (`donation request` in docs, `DonationRequest` in types, `donationRequests` in DB — never synonyms like “donation post”); file names match their default/main export on the frontend.

## 7. Component and Module Design

### 7.1 Frontend components

- **Compose, don’t duplicate:** page → feature component → shared/ui primitive. The same table shell, badge, modal, or form field appearing twice is a signal to promote it to `components/shared/` (or `ui/`) on the second use.
- **Separate UI from business logic:** presentational components receive data/props and emit callbacks; fetching, mutations, and rule decisions live in pages/feature components via `lib/api.ts` — never inside `ui/` primitives or `shared/` display pieces.
- **Keep files focused:** a feature component file owns one component (plus its colocated Zod schema/types where it is a form, §9.1). Giant files that mix forms, tables, and fetching are split along those seams.

### 7.2 Backend modules

- **Vertical slices, identical shape:** adding a feature means extending its existing module’s four files (and its route schemas) — not creating new top-level folders or cross-module shortcuts. One module’s service may read another module’s model accessors for composed reads (e.g. statistics, doc 02 §4.3), but writes stay with the owning module.
- **Single responsibility per function:** one service function = one use-case (`claimDonationRequest` does authz checks + one conditional update; it does not also format the response or handle HTTP). Helpers shared by ≥2 modules go to `utils/`; single-module helpers stay in the module.
- **No premature abstraction:** no generic CRUD engines, repository layers, or event systems beyond the approved structure. The model file *is* the data-access layer (doc 03 §2).

### 7.3 State

Frontend: server state through `lib/api.ts` (§3.2); local UI state in components; session/current-user as the only app-wide context (`providers/app-providers.tsx` + `hooks/use-current-user.ts`). Do not add a global store for ordinary page data. Backend: no in-memory domain state — MongoDB (doc 03) is the only system of record besides Better Auth’s adapter data.

## 8. API Development Standards

- **One flow everywhere:** frontend `lib/api.ts` → aggregated routes → module route (auth → role → validate) → controller → service → model → `sendResponse.ts` / `globalErrorHandler.ts` (doc 02 §4.2, §10.8). Any shortcut around this flow is a defect.
- **Resources and filters:** endpoints follow the API design document’s literal paths (undecided literals stay undecided — doc 02 §13). Declared behaviour is fixed: list endpoints are filterable by the confirmed criteria (donation `status`, user `status`, donor-search blood group/district/upazila), sorted newest-first (`createdAt` desc, doc 03 §10), and paginated with bounded page sizes (§13 of doc 03).
- **Status codes:** `409 Conflict` for failed/atomic-conflict claims (and duplicate-payment protection) is confirmed (doc 03 §7/§11). All other codes follow the API design’s stated conventions uniformly (doc 01 A-07) — pick once there, apply everywhere, never per-endpoint improvisation.
- **Auth on the wire:** credential transport/storage exactly per the D-01-verified contract (doc 02 §6.3), attached centrally in `lib/api.ts`, verified centrally in `auth.middleware.ts`. No endpoint accepts identity/role/status from the request body.
- **Idempotency where retries exist:** funding confirmation (doc 03 §7) must tolerate duplicate Stripe events/returns without duplicate records; claim retries must surface 409, never double-assign (§11).

## 9. Validation and Error Handling

### 9.1 Validation, both sides

- **Frontend:** each form’s Zod schema lives in its component file (doc 02 §10.7) for immediate feedback — including password-match and cascading district→upazila selectors (`lib/geo-data.ts`). Frontend validation is advisory; identical backend schemas are authoritative (Backend §4.5). Server-owned fields render read-only (§3.3).
- **Backend:** `validateRequest.ts` + per-module route schemas (§4.5). Failed validation never reaches a controller.
- **Neither side invents unresolved rules:** geo pairing (U-10), past-date rejection (U-11), password policy specifics (U-09) wait for decisions (doc 01 §13.4).

### 9.2 Error handling standards

| Source | Standard |
|---|---|
| Expected backend failures | Throw `AppError` with the correct status in the service; `globalErrorHandler.ts` formats it. No ad-hoc error bodies anywhere (§4.6) |
| Unexpected backend failures | Propagate via `catchAsync.ts` to the global handler; log server-side **without** secrets/payloads of credentials; respond generically — no stack traces or internals in production responses |
| MongoDB/driver errors | Map known cases in the service/model layer to `AppError` (e.g. duplicate-key on unique indexes → conflict-style failure; zero-match conditional update → 409). Never forward raw driver errors to clients |
| Stripe errors | A failed/abandoned payment never becomes a successful fund (doc 03 §7): keep/transition the record per its `pending → failed` path, surface a payment-failed state in the UI. Webhook signature failures are rejected, never processed [doc 02 §9.3] |
| Gemini errors | Degrade gracefully: the chatbot widget shows an unavailable state; donation features are unaffected. Medical-diagnosis/personal-advice requests are refused-with-referral by instruction (doc 02 §9.4), and errors must not leak API details |
| ImageBB errors | Registration/profile continue or fail exactly as U-08 (once decided) dictates — never silently store a broken avatar URL, never block unrelated account fields on an image failure unless U-08 says so |
| Frontend failures | Render the mapped state from `lib/api.ts` (§3.2): loading skeleton → data, or the shared empty/error state. Mutations show pending → success (refetch/navigate) or failure (message, form preserved) — never optimistic success for claims or payments |

## 10. Security Standards

Non-negotiable, derived from doc 02 §11 and doc 03 §13. A violation here blocks merge regardless of feature completeness.

1. **Secrets:** backend secrets (MongoDB URI, Better Auth/JWT key material, Stripe keys, Gemini key, ImageBB key) live only in backend env, validated by `config/env.ts`, never committed, logged, or returned. Frontend env holds only `NEXT_PUBLIC_*` public values (e.g. API base URL) — no secret may carry that prefix.
2. **Validate untrusted input on the backend** (Zod, §4.5) and treat every client-supplied value — including IDs in URLs — as hostile until ownership/role checks pass.
3. **Authorize on the server, every time:** authentication → current role (`role.middleware.ts`) → blocked-status gate → ownership in the service (doc 02 §6.5). Hiding UI is never a control (§11 tests direct-URL access).
4. **Blocked users:** current `status` is loaded per request; `blocked` accounts get no protected functionality even with a valid credential (§4.4).
5. **JWTs:** verify signature + expiry against D-01-confirmed key material; load the current user record for role/status; never trust token claims alone or assume undocumented Better Auth issuance/verification behaviour.
6. **Sensitive fields:** passwords handled only by Better Auth; projections exclude credential/session material (doc 03 §13); error responses/logs exclude secrets, tokens, and payloads.
7. **Stripe:** verify webhook signatures against the raw body (doc 02 §4.3); record success only on backend verification; never trust a frontend redirect as payment proof; store no card data (doc 03 §7).
8. **Gemini/ImageBB keys** stay server-side; the browser calls the backend, the backend calls the provider (doc 02 §9). Chatbot answers stay general-information-only with healthcare-professional referral (doc 01 AI-01…AI-04).
9. **Transport/platform:** CORS allow-list from env (never wildcard-with-credentials); TLS database URI in production; least-privilege DB user. Sensible API errors only — generic messages outside, detail in server logs.

## 11. Testing and Quality Assurance

No test framework is in the confirmed stack, so none is added silently: until tooling is decided, verification = typecheck/build of the touched app **plus** the manual acceptance scenarios below (mapped to doc 01 §14 ACs). Record results against these scenarios for each feature; §13 turns them into a review gate. When a framework is later chosen, these scenarios become its first test cases — they do not change.

| Area | Must demonstrate | Doc 01 |
|---|---|---|
| Authentication | Register (duplicate email rejected, password≠confirm blocked, defaults `donor`/`active`), login, cross-linked login/register pages; no email-verify/reset/social flows exist | AC-01/02/06 |
| Role permissions | Wrong-role direct URL/API access exposes no data; volunteer create/edit/delete and all user-management rejected **by the backend**; admin promotes/blocks (persisted); first-admin manual bootstrap works | AC-17…20 |
| Blocked accounts | Blocked user (valid session) cannot create or claim; rejection comes from backend; unblock restores access | AC-08, BR-05 |
| Donation requests | Create forces `pending` + requester from session regardless of client input; owner-only edit/delete with confirmation modal; filters/pagination-or-full-list behave | AC-07/12/15 |
| Atomic assignment | Two concurrent confirms → exactly one `inprogress`+assignee, loser gets **409**; confirming non-`pending` gets 409; terminal requests never claimable | AC-09/10, E-01/E-02 |
| Assigned-donor transitions | Only the assigned donor can `done`/`canceled` an `inprogress` request; buttons/state disappear at terminal states | AC-11 |
| Funding / Stripe | Record exists as successful **only** after backend verification, exactly once per payment under duplicate webhook/returns; bad webhook signature rejected; client-redirect “success” alone creates nothing | AC-22, FR-01…03 |
| Donor search | No results before submission; after submit, matches by blood group/district/upazila (semantics per U-07); empty state on no match | AC-21 |
| API validation | Malformed/enum-violating/missing-field payloads rejected by Zod with the standard error shape; server-owned fields in payloads cannot override status/identity/amounts | §4.5/§9.1 |
| Responsive UI | Mobile/tablet/desktop usable; dashboard sidebar collapses; contrast/spacing consistent; loading/empty/error states visible on every data surface | AC-26 |
| Reload & persistent login | Every private route survives browser reload and deep-link with the user still logged in; expired session → private content gone, redirect to login | AC-03/04, E-12/E-13 |

Also required per feature: production-minded pass — no CORS errors against the deployed frontend origin, no secret in client bundle/env examples, no console-spammed raw errors (§10).

## 12. AI-Assisted Development Guidelines

OpenCode (and any AI assistant) works under these rules on this project; human reviewers enforce them (§13).

1. **Read before writing:** relevant sections of docs 01–04 for the task, then inspect the existing code you will touch. State which requirement (BR/FR/AC) the change serves.
2. **Architecture is fixed:** follow doc 02 (backend §4, frontend §10) and doc 03 (collections/indexes) exactly. No new backend folders/files, no Mongoose/ORM, no extra frontend/global-state libraries, no duplicate components — extend the existing module/component instead.
3. **Inspect, then edit minimally:** smallest diff that does the job; do not refactor, rename, or “improve” unrelated features while implementing the task. Preserve existing naming/types (§§5–6).
4. **Never silently change business rules:** roles, blocked behaviour, volunteer scope, atomic-claim/409, funding verification, chatbot safety — if a task seems to require changing any of these, stop and surface it instead of implementing around it.
5. **Ask before deciding what docs leave open:** anything touching requirements or architecture (D-01 Better Auth/JWT verification, D-05/DB-2 Stripe mechanics, U-07 search semantics, U-12 statistics, U-14 contact storage, U-15 chatbot access, U-01 page paths) gets an explicit question and a recorded decision — never a guess baked into code.
6. **Explain consequential choices:** when a task forces a design choice, state the assumption and its basis in the change description (as docs 02–03 do with their registers), so a reviewer can overturn it cheaply.
7. **Verify, don’t declare:** run the relevant checks for the touched app (typecheck/build) and the §11 scenarios the change affects; report what was actually verified. “Should work” is not a result.
8. **Security defaults hold under automation:** no secrets in code/env examples/commits, no weakening of auth/validation to make a feature pass, no bypassing the global error handler or `lib/api.ts` for convenience.

## 13. Code Review Checklist

Reviewer (human or AI-assisted) confirms every applicable box; any unchecked “must” item blocks merge.

**Architecture & scope**
- [ ] Change traces to a doc 01 requirement; no invented features/fields/transitions
- [ ] Backend diff stays inside doc 02 §4.1 files/layers; frontend inside doc 02 §10.2 folders; DB usage matches doc 03 names/indexes
- [ ] No new library, folder, global store, or parallel auth/data path introduced

**Correctness & security**
- [ ] Backend validates input (Zod), authenticates, checks current role + not-blocked + ownership in the service — not just hidden UI
- [ ] Server-owned fields (status, identities, assignee, amounts, timestamps) cannot be client-set
- [ ] No secret in frontend code/env examples/logs/responses; no credential/session fields projected
- [ ] JWT handling only per D-01-verified contract; no assumed Better Auth behaviour
- [ ] Stripe: success only on backend verification; webhook signature verified (raw body); duplicate events idempotent; no card data anywhere
- [ ] Gemini key server-side only (`contact.service.ts`); chatbot refuses diagnosis/personal advice with referral

**Types, naming & maintainability**
- [ ] Props/inputs/returns/API responses explicitly typed; no unexplained `any`/casts/non-null assertions (§5)
- [ ] Names follow §6 (files, components, functions, types, constants, collections/fields, env vars); one name per concept
- [ ] DRY without over-abstraction: reused shared component/util where a second copy existed; focused functions; dead code/deps removed
- [ ] Comments explain *why* (decisions/assumptions), not *what*; no commented-out code left behind

**UI & errors**
- [ ] Server/Client Component split respected (`"use client"` minimal, §3.1); responsive + accessible; uniform Tailwind/shadcn styling; Motion purposeful
- [ ] Loading / empty / error / success states all reachable and correct (incl. zero-requests home, no-match search)
- [ ] Errors travel the approved paths only: backend `AppError`/`catchAsync` → `globalErrorHandler.ts`; frontend via `lib/api.ts` mapping; no raw stacks/secrets shown

**Verification**
- [ ] Typecheck/build pass for the touched app
- [ ] §11 scenarios touched by the change re-verified (auth, roles, blocked, atomic 409, funding webhook, reload/persistent login, responsive)
- [ ] Assumptions/open decisions (D/U/DB items) surfaced in the change description, not buried in code
- [ ] Commit message is meaningful and describes the change (doc 01 §6.11)

*End of standards. Amend this document (with the requirement/architecture documents) whenever a confirmed decision changes — never let code and docs silently diverge.*
