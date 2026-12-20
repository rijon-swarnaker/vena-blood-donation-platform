# 06 — API Contract

**Project:** Blood Donation Application
**Document status:** API contract baseline — endpoint behaviour for implementation (no application code)
**Date:** 19 December 2026
**Sources of truth:** `docs/01-requirements.md` (business rules/permissions), `docs/02-architecture.md` (modules, lifecycle, auth contract), `docs/03-database-design.md` (collections/fields/indexes), `docs/04-skills.md` (coding standards), `docs/05-frontend-design.md` (screen states consuming this API).

## How to read this document

- **[Confirmed]** = behaviour fixed by docs 01–05. **[Proposed]** = a convention decided here for your approval (labelled in §16); implement only after confirmation, or treat the label as the decision record.
- Every endpoint lists: method + path, purpose, authentication, required role, parameters/body, a success example, and relevant errors.
- All custom endpoints live in the existing module route files (`auth.route.ts`, `user.route.ts`, `donation.route.ts`, `fund.route.ts`, `contact.route.ts`) mounted through `routes/index.ts` (doc 02 §4). No new backend folders or files.

---

## 1. API Overview

One RESTful HTTPS API on the Express backend. Resources are plural nouns; actions that are not CRUD (claim, block, checkout, webhook, chat) are explicit sub-paths, never overloaded generic updates.

| Base | Owner module file | Contents |
|---|---|---|
| `/api/v1` **[Proposed]** | `routes/index.ts` mounts all module routers under it | All custom endpoints below |
| Better Auth handler (mounted by `auth.route.ts`, exact sub-paths per pinned version — §3/§5) | `auth` module | Registration, login, logout, session — **owned by Better Auth, not designed here** |

Module map: `auth` → Better Auth mounting + avatar upload (§5); `user` → profile, admin user management, donor search, statistics (§6); `donation` → donation requests + atomic claim (§7); `fund` → Stripe checkout, funding records, webhook (§8); `contact` → contact form + Gemini chatbot (§§9–10). Lifecycle per request: `Route → auth.middleware → role.middleware → validateRequest (Zod) → Controller → Service → Model → sendResponse / globalErrorHandler` (doc 02 §4.2), with the chatbot/contact additions noted in §§9–10.

## 2. API Conventions

| Convention | Rule |
|---|---|
| Base path | `/api/v1` **[Proposed]** — all custom routes below are written relative to it |
| Methods | `GET` read · `POST` create/action · `PATCH` partial update · `DELETE` delete. No `PUT` (partial updates are the norm) |
| Naming | Resources plural kebab-case (`donation-requests`, `contact-messages`); action sub-paths are verbs (`/confirm`, `/block`-family via status patch, `/checkout-session`) |
| IDs in paths | Opaque document IDs as returned by the API (`:id`); ownership/role always re-checked server-side — an ID in a URL grants nothing |
| Query parameters | Filters/pagination/sort only (§11): `page`, `limit`, `sort`, `status`, `bloodGroup`, `district`, `upazila`, `role`. Unknown query keys are ignored; invalid values for known keys → `422` |
| Bodies | JSON (`application/json`) except avatar uploads (`multipart/form-data`, §5) and the Stripe webhook (raw body, §8). Server-owned fields (`status` on create, requester/requester identity, `role`/`status` on profile, amounts on funding records) are **not accepted**: sending one → `422` **[Proposed strictness]** |
| Dates in JSON | ISO 8601 strings; `donationDate` as a date string, `donationTime` as `"HH:mm"` (representation per doc 03 §6) |
| Auth transport | Credential attached by the frontend `lib/api.ts` exactly as the D-01-verified contract specifies (doc 02 §6.3); this contract deliberately does not fix header-vs-cookie until §3’s gate is answered |
| Versioning | Single `v1`; breaking changes require a new version decision (none anticipated) |

## 3. Authentication Integration

**Split of ownership [Confirmed]:**

- **Better Auth owns** registration, login, logout, and session management, persisting through its MongoDB adapter (doc 02 §6.1, doc 03 §4). Its HTTP handler is mounted by `auth.route.ts`; **this contract invents no Better Auth endpoints, paths, or payloads** — they are defined by the pinned Better Auth version.
- **Express owns** application data. Protected custom endpoints verify the JWT credential in `auth.middleware.ts`, load the **current** user record, then apply role allow-lists (`role.middleware.ts`) and service-level blocked/ownership checks (doc 02 §6.5).

**How the frontend obtains and sends a compatible credential [Confirmed requirement, mechanism pending]:** after Better Auth login succeeds, the frontend session layer (`lib/auth.ts` + `lib/api.ts`, doc 02 §10.6/§10.8) presents the D-01-confirmed credential on protected calls; the backend verifies signature + expiry with configured key material from `config/env.ts` and derives the user from the token subject. **Unresolved (D-01/DB-1, §16):** whether the pinned Better Auth version issues Express-verifiable JWTs, signing/key handling, credential transport (Bearer header vs cookie) and browser storage, expiry/refresh/logout semantics, and CORS implications. Until that verification is recorded, no endpoint below may be implemented against an assumed token shape. Role/status are always read from the loaded current record — never from token claims — so blocking/promotion applies immediately.

## 4. Standard Request and Response Format

One envelope for every custom endpoint, produced by `sendResponse.ts` (success) and `globalErrorHandler.ts` (error), thrown failures via `AppError` (doc 02 §4.4). Field names below are **[Proposed]** pending confirmation; the *shape* (single success envelope, single error envelope, list meta inside `data`) is the contract.

**Success (single resource or action):**

```json
{
  "success": true,
  "message": "Donation request created successfully",
  "data": { "id": "694a1b2c3d4e5f60718293a4", "status": "pending" }
}
```

**Success (list):** `data` carries the items plus pagination meta (§11):

```json
{
  "success": true,
  "message": "Donation requests retrieved successfully",
  "data": {
    "items": [ { "id": "694a1b2c3d4e5f60718293a4", "recipientName": "Mrs. Fatema Begum" } ],
    "pagination": { "page": 1, "limit": 10, "totalItems": 1, "totalPages": 1 }
  }
}
```

**Error (all failures):**

```json
{
  "success": false,
  "message": "Human-readable summary",
  "errorDetails": [ { "field": "bloodGroup", "message": "Invalid blood group" } ]
}
```

`errorDetails` is present for validation failures and omitted otherwise. `message` is safe to display to users; stack traces, driver errors, and secrets never appear (§14).

**Worked examples:**

```json
// 422 validation error
{ "success": false, "message": "Validation failed",
  "errorDetails": [ { "field": "recipientName", "message": "Recipient name is required" },
                    { "field": "bloodGroup", "message": "Must be one of A+, A-, B+, B-, AB+, AB-, O+, O-" } ] }

// 401 unauthorized (missing/invalid/expired credential on a protected route)
{ "success": false, "message": "Unauthorized access" }

// 403 forbidden (wrong role, blocked account, or not the owner/assignee)
{ "success": false, "message": "You do not have permission to perform this action" }

// 404 not found
{ "success": false, "message": "Donation request not found" }

// 409 claim conflict (already claimed / no longer pending)
{ "success": false, "message": "This donation request has already been claimed" }

// 500 server error (unexpected; generic by design)
{ "success": false, "message": "Something went wrong. Please try again later." }
```

## 5. Authentication Endpoints

### 5.1 Better Auth-owned operations (not custom endpoints)

Registration (form fields: name, email, avatar, blood group, district, upazila, password, confirm password — doc 01 §5.1), login, logout, and session operations are served by the Better Auth handler mounted in `auth.route.ts`. Contract points that bind this API regardless of its exact paths:

- New accounts are created server-side with `role: "donor"`, `status: "active"`; clients cannot set either (doc 03 §5).
- Duplicate email → the Better Auth flow fails account creation with a form-level error (doc 01 E-07); the frontend renders it as a summary alert (doc 05 §9).
- No email verification, password reset, or social login endpoints exist (doc 01 §12).
- First-admin bootstrap is a manual MongoDB role edit — there is intentionally **no** “make first admin” endpoint (doc 01 §3.3).

### 5.2 `POST /api/v1/auth/avatar-upload` **[Proposed path]**

- **Purpose:** host the registration avatar on ImageBB via the backend (doc 02 §9.2) and return its URL for the sign-up payload. Owner: `auth.route.ts` → `auth.service.ts`.
- **Auth:** public (pre-registration by design). **Role:** —.
- **Body:** `multipart/form-data` with one file field (`avatar`). Accepted formats/size limits per U-08 (undecided — enforced here once decided, never invented).
- **Success `200`:** `data: { "avatarUrl": "https://imagebb.example/avatars/x.png" }`
- **Errors:** `422` missing/invalid file · `502` ImageBB upstream failure (generic message).

Session/current-user reads are **not** duplicated here: the application’s current-user endpoint is `GET /users/me` (§6.1).

## 6. User Endpoints

Owner: `user.route.ts`. Responses never include credential/session fields; user payloads carry only application fields (doc 03 §5).

### 6.1 `GET /api/v1/users/me`

- **Purpose:** current user’s profile (navbar, sidebar role, profile page). **Auth:** protected. **Role:** any authenticated incl. `blocked` (read-only profile remains visible, doc 05 §10.2).
- **Success `200`:** `data: { id, name, email, avatarUrl, role, status, bloodGroup, district, upazila, createdAt, updatedAt }`
- **Errors:** `401`.

### 6.2 `PATCH /api/v1/users/me`

- **Purpose:** update own profile. **Auth:** protected. **Role:** any authenticated with `status: "active"` (`blocked` → `403`).
- **Body (partial, JSON):** any of `name`, `bloodGroup` (8-value enum), `district`, `upazila`, `avatarUrl`. `email`, `role`, `status` are **not accepted** (§2).
- **Success `200`:** updated user object (§6.1 shape).
- **Errors:** `401` · `403` blocked · `422` validation.

### 6.3 `POST /api/v1/users/me/avatar` **[Proposed path]**

- **Purpose:** replace own avatar (ImageBB via `user.service.ts`, doc 02 §9.2) and return the updated user. **Auth:** protected. **Role:** any authenticated active.
- **Body:** `multipart/form-data`, field `avatar` (limits per U-08/U-19).
- **Success `200`:** user object with new `avatarUrl`. **Errors:** `401` · `403` blocked · `422` file invalid · `502` ImageBB failure.

### 6.4 `GET /api/v1/users` — Admin

- **Purpose:** admin all-users table. **Auth:** protected. **Role:** `admin` only.
- **Query:** `status` (`active|blocked`), `page`, `limit`, `sort` (§11); sorted newest-first by default.
- **Success `200`:** paginated list (`data.items[]` of §6.1 shape).
- **Errors:** `401` · `403` non-admin · `422` invalid `status`.

### 6.5 `PATCH /api/v1/users/:id/status` — Admin

- **Purpose:** block / unblock one user (`{ "status": "blocked" }` or `{ "status": "active" }`). **Auth:** protected. **Role:** `admin` only. Setting the already-current status is idempotent success.
- **Success `200`:** updated user object. **Errors:** `401` · `403` · `404` user not found · `422` invalid status value.

### 6.6 `PATCH /api/v1/users/:id/role` — Admin

- **Purpose:** promote one user. **Auth:** protected. **Role:** `admin` only.
- **Body:** `{ "role": "volunteer" | "admin" }`. Legal transitions: `donor → volunteer`, `donor → admin`, `volunteer → admin` (doc 01 §6.6). Any other target/current pair (incl. demotions — none exist) → `409`.
- **Success `200`:** updated user object. **Errors:** `401` · `403` · `404` · `409` illegal transition · `422` invalid role value.

### 6.7 `GET /api/v1/donors` **[Proposed path] — donor search (public)**

- **Purpose:** public donor search (doc 01 §6.4). **Auth:** public. **Role:** —.
- **Query:** `bloodGroup` (required **[Proposed]**, exact 8-value match), `district`, `upazila` (optional until U-07 decides mandatory-ness), `page`, `limit`. No parameters → no results are returned by the frontend (PDF rule); the API never returns an unfiltered donor dump: a request without `bloodGroup` → `422` **[Proposed]**.
- **Success `200`:** paginated `data.items[]` projected to `{ id, name, avatarUrl, bloodGroup, district, upazila }` only — **no email** or other account data is exposed.
- **Errors:** `422` missing/invalid `bloodGroup`.

### 6.8 `GET /api/v1/stats` **[Proposed path] — dashboard statistics**

- **Purpose:** admin/volunteer home cards. **Auth:** protected. **Role:** `admin`, `volunteer` (donor → `403`; donors receive their recent-requests data via §7.3).
- **Success `200`:** `data: { "totalDonors": 128, "totalFundingAmount": 1250000, "currency": "bdt", "totalDonationRequests": 340 }` — definitions (all-users vs donor-role; sum-vs-count; smallest-unit amount) follow **U-12/U-13 once decided**; field names/amount unit here are **[Proposed]**.
- **Errors:** `401` · `403`.

## 7. Donation Request Endpoints

Owner: `donation.route.ts`. Stored shape: doc 03 §6 (server-owned `status`, snapshots, timestamps). All list endpoints share §11 pagination/filtering.

### 7.1 `POST /api/v1/donation-requests` — create

- **Purpose:** create a request (status forced `pending`; requester identity from the authenticated user — both are undesired in the body and rejected per §2). **Auth:** protected. **Role:** `donor` with `status: "active"` (admin creation is **U-03** — undecided, so admin is not granted here yet; volunteer → `403` always).
- **Body:**
```json
{ "recipientName": "Mrs. Fatema Begum", "recipientDistrict": "Dhaka", "recipientUpazila": "Dhanmondi",
  "hospitalName": "Dhaka Medical College Hospital", "fullAddress": "Zahir Raihan Rd, Dhaka",
  "bloodGroup": "B+", "donationDate": "2026-12-20", "donationTime": "10:30",
  "requestMessage": "Urgent: surgery scheduled, two units needed." }
```
- **Success `201`:** full created request (`status: "pending"`, `assignedDonorId: null`, snapshots, timestamps).
- **Errors:** `401` · `403` blocked/non-donor · `422` validation.

### 7.2 `GET /api/v1/donation-requests/public` **[Proposed path] — public pending list

- **Purpose:** public page (pending only). **Auth:** public. **Role:** —.
- **Query:** `page`, `limit` (sort newest-first fixed).
- **Success `200`:** paginated items projected to `{ id, recipientName, recipientDistrict, recipientUpazila, bloodGroup, donationDate, donationTime, status }` — the exact public card fields (doc 01 §6.2).
- **Errors:** `422` invalid pagination. (Route-segment note for implementers: register `/public` before `/:id`.)

### 7.3 `GET /api/v1/donation-requests` — role-scoped list

- **Purpose:** dashboard tables. **Auth:** protected. **Role:** all authenticated roles, **scoped server-side**: `donor` → only own requests; `admin`/`volunteer` → all requests. A donor can never widen scope via query parameters.
- **Query:** `status` (`pending|inprogress|done|canceled`), `page`, `limit`, `sort` (§11). Donor home recent-3 = this endpoint with `limit=3` (own scope, newest first).
- **Success `200`:** paginated full request objects (`inprogress` rows include assigned-donor snapshot fields).
- **Errors:** `401` · `422` invalid `status`/pagination.

### 7.4 `GET /api/v1/donation-requests/:id` — details

- **Purpose:** full request details + Donate modal data. **Auth:** protected (guests are redirected to login by the frontend; the API itself answers `401`). **Role:** `donor` any (per doc 01 §7 modal flow); `volunteer`/`admin` detail access is **U-04/U-03** — until decided, only the access doc 01 already confirms applies and implementers must not widen it by guesswork.
- **Success `200`:** full request object. **Errors:** `401` · `403` (once U-03/U-04 scope is applied) · `404`.

### 7.5 `PATCH /api/v1/donation-requests/:id` — update own (or any, as admin)

- **Purpose:** edit editable fields. **Auth:** protected. **Role:** owning `donor`, or `admin` (any). `volunteer` → `403`.
- **Body (partial):** any of `recipientName`, `recipientDistrict`, `recipientUpazila`, `hospitalName`, `fullAddress`, `bloodGroup`, `donationDate`, `donationTime`, `requestMessage`. `status`, `requester*`, `assignedDonor*` are not accepted here (§2). Edit-by-status eligibility is **U-06** (undecided) — no status-based restriction is invented in this contract.
- **Success `200`:** updated request. **Errors:** `401` · `403` non-owner/volunteer · `404` · `422`.

### 7.6 `DELETE /api/v1/donation-requests/:id` — delete own (or any, as admin)

- **Purpose:** delete after the frontend confirmation modal (BR-07). **Auth:** protected. **Role:** owning `donor`, or `admin`. `volunteer` → `403`. Status eligibility per U-06 as above.
- **Success `200`:** `data: { "id": "<deleted-id>" }`. **Errors:** `401` · `403` · `404`.

### 7.7 `PATCH /api/v1/donation-requests/:id/status` — status update

- **Purpose:** lifecycle transitions **other than claiming**. **Auth:** protected. **Role:** the assigned donor (`inprogress → done|canceled`, BR-03); `volunteer`/`admin` status-only updates exist in the requirements but their exact transition sets are **U-02/U-03** — this endpoint accepts a `status` value and the service authorizes the (actor, from→to) pair against those decisions once made; until then only the confirmed assigned-donor transitions are granted.
- **Body:** `{ "status": "done" | "canceled" }` (other values → `422`; `pending → inprogress` via this endpoint is **never** accepted — claiming is §7.8 only).
- **Success `200`:** updated request. **Errors:** `401` · `403` not assignee/permitted actor · `404` · `409` request not in a transitionable state · `422`.

### 7.8 `POST /api/v1/donation-requests/:id/confirm` — atomic claim

- **Purpose:** Donate-modal confirmation. Atomically assigns the caller and flips `pending → inprogress` in one conditional update (doc 03 §11). **Auth:** protected. **Role:** `donor` with `status: "active"` (volunteer/admin claim rights are U-04/U-03 — undecided, not granted here; requester-claiming-own is U-05); `blocked` → `403`.
- **Body:** none required (donor identity comes from the authenticated user; the modal’s name/email are display-only).
- **Success `200`:** updated request (`status: "inprogress"`, `assignedDonorId/Name/Email` snapshots set).
- **Errors:** `401` · `403` blocked/wrong role · `404` · **`409` already claimed / no longer pending** (incl. concurrent loser) · `422` never (no body).

## 8. Funding and Payment Endpoints

Owner: `fund.route.ts` (Stripe called only from `fund.service.ts`, doc 03 §7). The browser never touches Stripe with a secret key and never submits card data; a frontend “success” redirect alone **never** creates or marks a fund successful (FR-01/FR-02).

### 8.1 `GET /api/v1/funds`

- **Purpose:** funding page table. **Auth:** protected. **Role:** any authenticated active role.
- **Query:** `page`, `limit`, `sort` (§11). Returns **`succeeded` funds only** **[Proposed scope]**: contributor name, amount, currency, funding date (`paidAt` per doc 03 §7 proposal).
- **Success `200`:** paginated items `{ id, contributorName, amount, currency, paidAt, createdAt }`.
- **Errors:** `401` · `422`.

### 8.2 `POST /api/v1/funds/checkout-session` **[Proposed path] — start a fund

- **Purpose:** backend-initiated Stripe payment. Creates the `funds` document as `pending` and a Stripe Checkout Session (mechanic confirmation: D-05 — Checkout vs PaymentIntent elements is still open (DB-2); this contract names the Checkout-shaped flow and must be reconciled if D-05 chooses otherwise). **Auth:** protected. **Role:** any authenticated active role.
- **Body:** `{ "amount": <integer, smallest currency unit> }` **[Proposed pending U-13]** — the amount charged is the backend-verified amount recorded here, never a client-asserted success afterwards (FR-01). Currency/minimum/entry mode follow U-13 when decided.
- **Success `201`:** `data: { "fundId": "…", "checkoutUrl": "https://checkout.stripe.com/…", "amount": 50000, "currency": "bdt", "status": "pending" }` (example values illustrative until U-13).
- **Errors:** `401` · `403` blocked · `422` invalid/missing amount · `502` Stripe upstream failure (no `succeeded` record exists).

### 8.3 `GET /api/v1/funds/:id` — payment status retrieval

- **Purpose:** after Stripe return, the frontend polls/reads this fund’s backend-verified status (succeeded/pending/failed) — the success page must rely on this (plus webhook arrival), never on return-URL parameters alone. **Auth:** protected. **Role:** any authenticated active role **[Proposed]**.
- **Success `200`:** `{ id, contributorName, amount, currency, status, paidAt, createdAt }`. **Errors:** `401` · `404`.

### 8.4 `POST /api/v1/funds/webhook` — Stripe webhook

- **Purpose:** Stripe→backend confirmation. **Auth:** Stripe signature only (no user credential). **Role:** —
- **Body:** raw Stripe event payload (raw-body handling in `app.ts` per doc 02 §4.3); header `Stripe-Signature` verified against the webhook secret in `fund.service.ts` before any processing.
- **Behaviour:** `checkout.session.completed` / `payment_intent.succeeded` (per final D-05 choice) conditionally transition the pending fund → `succeeded` (setting `stripePaymentIntentId`, `paidAt`); failure/expiry events mark `failed` where applicable. Duplicate deliveries are idempotent: an already-`succeeded` fund (or sparse-unique Stripe ID clash, doc 03 §10) changes nothing and still answers success.
- **Success `200`:** `{ "success": true, "message": "Webhook received", "data": { "received": true } }`
- **Errors:** `400` invalid signature/malformed payload (Stripe will retry; nothing recorded) · `500` internal (Stripe retries).

**Success/cancellation handling (narrative):** success/cancel return URLs land on frontend pages (doc 05 §8.7). The success page reads `GET /funds/:id` (§8.3) until `succeeded` (webhook may lag briefly) and only then celebrates; the cancel page shows “payment not completed” and the fund remains `pending`/`failed`, never displayed as a fund (§8.1).

## 9. Contact Endpoints

Required by the assignment (home-page contact form, doc 01 §6.1), but fields and delivery (stored vs emailed) are **U-14** — so this endpoint is defined **conditionally** on the doc 03 §8 proposal:

### 9.1 `POST /api/v1/contact-messages` **[Proposed path, pending U-14]**

- **Purpose:** submit the home-page contact form through the `contact` module. **Auth:** public. **Role:** —.
- **Body (proposed, doc 03 §8):** `{ "name": "…", "email": "…", "subject": "…optional", "message": "…" }` — replace wholesale if U-14 supplies the real field set. If U-14 chooses email-only delivery, this endpoint’s persistence step is dropped and only delivery remains (response shape unchanged); if it chooses no submission endpoint at all, this section is deleted.
- **Success `201`:** `data: { "id": "…", "createdAt": "…" }` (when stored). **Errors:** `422` validation · `502` delivery-provider failure (email variant).

No GET/list endpoint for contact messages is defined — no requirement (admin inbox UI) exists for one. Do not invent it.

## 10. AI Chatbot Endpoints

Owner: `contact.route.ts` → `contact.service.ts` (Gemini proxied server-side; key never leaves the backend — doc 02 §9.4).

### 10.1 `POST /api/v1/chatbot/messages` **[Proposed path]**

- **Purpose:** one question → one general-information answer about eligibility, preparation, process, aftercare. **Auth:** public **[Proposed]** (placement/access is U-15; if decided authenticated-only, add the standard auth chain — nothing else changes). **Role:** —
- **Body:** `{ "message": "Who can donate blood?" }` — Zod-validated: non-empty string, max length **[Proposed: 1000 chars]**; extra fields → `422`.
- **Success `200`:**
```json
{ "success": true, "message": "Chatbot response generated successfully",
  "data": { "reply": "Most healthy adults … General information only: for personal medical advice, please consult a healthcare professional." } }
```
- **Safety contract [Confirmed]:** the backend instructs Gemini to answer general information only, refuse medical diagnosis and personal-eligibility determinations, and refer to healthcare professionals (AI-01…AI-04). The UI repeats the disclaimer permanently (doc 05 §8.8).
- **Errors:** `422` empty/oversized/invalid · `429` rate-limited · `503` Gemini unavailable (generic message; the widget shows its error state, doc 05 §8.8).
- **Rate limiting [Proposed]:** per-IP cap at the route/service layer (suggested starting point 20 messages/minute/IP — confirm in §16; tooling choice follows doc 04 §11’s no-new-library stance). Conversations are **not persisted** (doc 03 §8) — each call is stateless; multi-turn memory would need a U-15 decision and a schema change.

## 11. Pagination and Filtering

Applies to every list endpoint (`GET /users`, `GET /donors`, `GET /donation-requests`, `GET /donation-requests/public`, `GET /funds`).

| Parameter | Convention |
|---|---|
| `page` | 1-based, default `1` **[Proposed]** |
| `limit` | Default `10`, maximum `50` **[Proposed pending U-16]** — larger values → `422`, never silently unbounded; lists the PDF allows unpaginated (my-requests/all-users may show all in one table if pagination is not implemented, doc 01 §6.5/§6.6) still pass through the same bounded parameters when the frontend paginates |
| `sort` | `createdAt` newest-first by default (`-createdAt`); `-` prefix means descending. Only `createdAt` is supported in v1 **[Proposed]** (matches doc 03 §10 indexes; no other-sort requirement exists) |
| `status` | Donation lists: `pending\|inprogress\|done\|canceled`; users list: `active\|blocked`; funds list: succeeded-only scope (§8.1), no client `status` filter in v1 |
| `bloodGroup` / `district` / `upazila` | Exact-match donor search (§6.7); enums/values validated (`422` on invalid blood group) |
| `role` | Reserved for admin user filtering if needed later; **not** exposed in v1 (status filter covers the requirement) |

Response meta is the §4 list envelope (`data.items`, `data.pagination {page, limit, totalItems, totalPages}`). Out-of-range pages return an empty `items` array with correct totals, not an error.

## 12. Role and Permission Matrix

“Active” = authenticated **and** current `status: "active"` (except the read-only profile §6.1). ❓ = undecided in doc 01 (U-02…U-05) — not granted by this contract until decided.

| Endpoint | Method & path | Access | Required role |
|---|---|---|---|
| Better Auth operations | (handler-owned, §5.1) | Public (sign-up/login) / session | — |
| Avatar upload (register) | `POST /auth/avatar-upload` | Public | — |
| Current profile | `GET /users/me` | Protected | Any authenticated role |
| Update profile / avatar | `PATCH /users/me`, `POST /users/me/avatar` | Protected, active | Donor, Volunteer, Admin |
| All users | `GET /users` | Protected | Admin |
| Block/unblock | `PATCH /users/:id/status` | Protected | Admin |
| Promote | `PATCH /users/:id/role` | Protected | Admin |
| Donor search | `GET /donors` | Public | — |
| Statistics | `GET /stats` | Protected | Admin, Volunteer |
| Create request | `POST /donation-requests` | Protected, active | Donor (Admin ❓ U-03) |
| Public pending list | `GET /donation-requests/public` | Public | — |
| Request list (scoped) | `GET /donation-requests` | Protected | Donor=own / Volunteer,Admin=all |
| Request details | `GET /donation-requests/:id` | Protected | Donor ✓; Volunteer/Admin ❓ U-04/U-03 |
| Update request | `PATCH /donation-requests/:id` | Protected | Owning Donor, Admin (Volunteer ✗) |
| Delete request | `DELETE /donation-requests/:id` | Protected | Owning Donor, Admin (Volunteer ✗) |
| Update status | `PATCH /donation-requests/:id/status` | Protected | Assigned Donor (done/canceled); Volunteer/Admin transitions ❓ U-02/U-03 |
| Confirm/claim | `POST /donation-requests/:id/confirm` | Protected, active | Donor (Volunteer/Admin ❓ U-04/U-03) |
| Funding list | `GET /funds` | Protected, active | Donor, Volunteer, Admin |
| Start checkout | `POST /funds/checkout-session` | Protected, active | Donor, Volunteer, Admin |
| Payment status | `GET /funds/:id` | Protected, active | Donor, Volunteer, Admin **[Proposed]** |
| Stripe webhook | `POST /funds/webhook` | Stripe signature | — |
| Contact submit | `POST /contact-messages` | Public | — (pending U-14) |
| Chatbot ask | `POST /chatbot/messages` | Public **[Proposed]** | — (pending U-15) |

## 13. HTTP Status Codes

| Code | Used for |
|---|---|
| `200` | Successful read/update/action (incl. claim, status/role changes, webhook receipt, chatbot answer) |
| `201` | Resource created (donation request, checkout session + pending fund, contact message when stored) |
| `400` | Malformed request / invalid Stripe webhook signature or payload |
| `401` | Missing, invalid, or expired credential on a protected endpoint |
| `403` | Authenticated but not permitted: wrong role, blocked account, non-owner, non-assignee |
| `404` | Resource ID not found (also used where revealing existence would leak another user’s data, per service judgement) |
| `409` | Claim conflict (already claimed / not `pending`); illegal role transition; illegal lifecycle transition; duplicate-payment uniqueness hit |
| `422` | Zod validation failure (shape, enum, bounds, server-owned field submitted, invalid filter/pagination) |
| `429` | Chatbot rate limit exceeded **[Proposed]** |
| `500` | Unexpected server error (generic envelope, §14) |
| `502` | Upstream provider failure (Stripe/ImageBB) on a user-initiated call |
| `503` | Gemini unavailable on chatbot calls |

Only `409`-on-claim is confirmed by the requirements; the rest is the **[Proposed]** uniform convention above (doc 01 A-07 anticipated this document fixing them).

## 14. Error Handling

- **Single exit:** controllers/services throw `AppError` (expected) or propagate unexpected errors through `catchAsync.ts`; `globalErrorHandler.ts` alone formats the §4 error envelope. No endpoint builds bespoke error bodies (doc 02 §4.4, doc 04 §9.2).
- **Validation:** Zod failures become `422` with per-field `errorDetails` (§4); they never reach controllers.
- **Domain mapping:** services translate storage outcomes — zero-match atomic claim → `409`; illegal transitions → `409`; duplicate Stripe IDs → idempotent success (webhook) / `409`; driver errors → mapped generic failures, never raw (`502` upstream, `500` unexpected). MongoDB’s duplicate-key on `users.email` surfaces as the registration failure the frontend renders (doc 01 E-07), not a stack leak.
- **Production hygiene:** generic `message` for `500`s; no stack traces, queries, tokens, or provider payloads in responses; server-side logs exclude secrets/credentials (doc 02 §11).
- **Frontend consumption:** `lib/api.ts` maps codes centrally (doc 02 §10.8): `401` → login, `403` → access message, `422` → form field errors, `409` claim → “already claimed” + refresh, `429/503` chatbot → widget error state.

## 15. Security Considerations

- **Authentication/authorization on every custom endpoint** (except the explicitly public ones: donor search, public pending list, contact submit, chatbot, avatar-upload, webhook-by-signature), enforced server-side in the doc 02 §6.5 order — frontend hiding is never a control.
- **Blocked accounts** (`status: "blocked"`, current record) are rejected from protected functionality with `403`, including valid-credential requests (doc 02 §6.5); the sole read exception is `GET /users/me` (§6.1).
- **Token safety:** verification per D-01 only; no assumed Better Auth internals anywhere in this contract (§3). Tokens, Stripe/Gemini/ImageBB keys, and DB credentials live only in backend env and never appear in responses, logs, or the frontend bundle (doc 04 §10).
- **Payments:** webhook signature verification on the raw body before processing; success only from verified Stripe events; no card data stored or transited (doc 03 §7); amounts backend-verified (FR-01).
- **Data minimisation:** donor search exposes no email (§6.7); public listing exposes only pending-card fields (§7.2); user payloads exclude credential/session material (doc 03 §13).
- **Abuse bounds:** Zod enums/bounds on every input, bounded pagination (§11), chatbot message-size + rate limits (§10.1), upload validation once U-08 lands (§5.2/§6.3). CORS is an explicit frontend-origin allow-list from `config/env.ts` (doc 02 §11) — wildcard-with-credentials is forbidden; exact credentialled-CORS need follows D-01.
- **Chatbot safety:** server-held Gemini key, general-information-only system instruction, diagnosis/personal-advice refusal with professional referral (§10.1).

## 16. Open Questions and Proposed Conventions

### Proposed conventions needing your confirmation

| # | Proposal in this document |
|---|---|
| API-1 | Base path `/api/v1`; envelope field names (`success`, `message`, `data`, `errorDetails`, `data.pagination.*`); `422` for all validation failures; strict rejection of server-owned fields in bodies (§2) |
| API-2 | Default `limit=10`, max `50`; sort only by `createdAt` (newest-first default) (§11) |
| API-3 | `GET /donation-requests` as one role-scoped dashboard list; `GET /donation-requests/public` pending projection; dedicated action paths `/confirm`, `/status`, `/users/:id/status`, `/users/:id/role` (§§6–7) |
| API-4 | `GET /donors` (public, `bloodGroup` required, no email exposed); `GET /stats` field names/units (§6.7–§6.8) |
| API-5 | Avatar upload endpoints (`POST /auth/avatar-upload`, `POST /users/me/avatar`) implementing doc 02 §9.2’s backend-mediated ImageBB flow (§§5.2, 6.3) |
| API-6 | Funding: checkout-session endpoint + succeeded-only listing + status-by-id polling; amount as smallest-unit integer (§8) |
| API-7 | Chatbot public with proposed 1000-char / 20-per-minute caps and `503` on Gemini outage (§10.1) |
| API-8 | Status-code table beyond the confirmed `409` (§13), incl. `429`/`502`/`503` usage |

### Open questions inherited (must be decided; contract marks every affected endpoint)

| ID | Question | Affected endpoints |
|---|---|---|
| **D-01 / DB-1** | Better Auth JWT capability, token transport/storage/expiry, mount paths, adapter collection/field names (§3) | All protected endpoints’ credential mechanics (not their shapes) |
| **D-05 / DB-2 (U-13)** | Stripe mechanic (Checkout vs PaymentIntent; webhook vs return verification) + currency, amount entry/minimum, contributor-name source, funding-date definition | §8.2–§8.4 final request/response fields |
| U-02/U-03/U-04 | Volunteer status transitions; admin create/details/claim rights; volunteer details/claim rights | §7.4, §7.7, §7.8 grants |
| U-05 | Requester claiming own request | §7.8 |
| U-06 | Edit/delete eligibility by request status | §7.5–§7.6 |
| U-07 | Donor-search criteria mandatory-ness and eligible-account filtering (role/status) | §6.7 |
| U-08/U-19 | Avatar required/format/size limits; profile editable set | §5.2, §6.2–§6.3 |
| U-12 | Statistics definitions behind `GET /stats` | §6.8 |
| U-14 | Contact: stored vs emailed; real field set | §9.1 existence/shape |
| U-15 | Chatbot: public vs authenticated, placement, persistence, real rate limits | §10.1 auth + limits |
| U-16 | Pagination page size (API-2 proposes 10/50 until then) | All list endpoints |
| U-18 | Blocking an assigned donor; snapshot retention at terminal states | §7.4/§7.7 responses (snapshots already in contract) |

*Consistency check performed: endpoint shapes use doc 03 collection fields, mounting follows doc 02 §4, and every role grant matches doc 01 §4 as annotated. End of API contract.*
