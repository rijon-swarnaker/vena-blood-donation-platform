# API Design — Blood Donation Application

**Status:** Implementation-ready REST contract (design only, no code)
**Date:** 19 December 2026
**Primary sources:** Assignment PDF (`resources/Assignment-10_CAT_0002.pdf`) for functional requirements; `docs/01-requirements.md` (rules/ACs), `docs/02-architecture.md` (structure), `docs/03-database-design.md` + `docs/COLLECTION_SCHEMAS.md` (data), `docs/06-api-contract.md` (prior contract — this document expands it endpoint-by-endpoint; where both exist they agree), `docs/DECISIONS.md`.

## How to read this document

- **[Confirmed]** = required by the PDF/docs 01–09. **[Proposed]** = a naming/shape decision made here for approval (collected in §10). ❓ = unresolved (U/D/DB IDs from earlier docs) — the endpoint is specified, its undecided edge is flagged, never guessed.
- Every endpoint follows the same 11-point block: purpose · method+URL · authentication · roles · headers · params · request example · success example · errors · validation · permission/ownership.
- Frontend and backend are **separate projects** communicating over HTTP: the client calls the backend base URL (env-configured, §1.1); no shared code, no database access from the client.

---

## 1. API Standards

### 1.1 Conventions

| Convention | Rule |
|---|---|
| Base path | `/api/v1` **[Proposed]** on the backend origin; all paths below are relative to it |
| Methods | `GET` read · `POST` create/action · `PATCH` partial update · `DELETE` delete |
| Naming | Plural kebab-case resources (`donation-requests`, `funds`, `contacts`); verb sub-paths for actions (`/confirm`, `/checkout-session`, `/messages`) |
| Content | `application/json` (except avatar uploads `multipart/form-data`, Stripe webhook raw body) |
| Auth header | Credential attached by the frontend API layer exactly per the verified D-01 contract (header name/transport ❓ — §2.1); endpoints below cite it as “Auth credential” |
| Query params | `page`, `limit`, `sort`, `status`, `bloodGroup`, `district`, `upazila` (§9) |
| IDs | Opaque strings in URLs/bodies (MongoDB ObjectId hex for app documents); ownership is always re-checked server-side |

### 1.2 Standard response envelopes (via `sendResponse.ts` / `globalErrorHandler.ts`)

Success:

```json
{ "success": true, "message": "Donation request created successfully",
  "data": { "id": "694a1b2c3d4e5f60718293a4", "status": "pending" } }
```

List success carries `data.items` + `data.pagination { page, limit, totalItems, totalPages }`.

Error (every failure, one shape):

```json
{ "success": false, "message": "Validation failed",
  "errorDetails": [ { "field": "bloodGroup", "message": "Invalid blood group" } ] }
```

`errorDetails` only for validation failures. Messages are display-safe; stacks/secrets/driver details never appear (doc 06 §14).

### 1.3 Status codes used

`200` ok/action · `201` created · `400` malformed/bad webhook signature · `401` missing/invalid/expired credential · `403` wrong role/blocked/non-owner/non-assignee · `404` not found · `409` claim conflict / illegal transition / duplicate payment · `422` Zod validation · `429` chatbot rate-limited **[Proposed]** · `500` unexpected (generic) · `502` Stripe/ImageBB upstream failure · `503` Gemini unavailable. (Only `409`-on-claim is assignment-confirmed; the rest is the **[Proposed]** uniform table from doc 06 §13.)

### 1.4 Validation, JWT, and authorization (applies to every endpoint)

- **Zod** schemas live in each module’s `*.route.ts` and run through `validateRequest.ts` (doc 02 §5): shape, enums (`bloodGroup`, statuses, roles), formats, bounds. Server-owned fields (`status` on create, requester/assignee identity, role/status on profile, amounts on records) submitted by clients → `422`.
- **JWT:** protected routes verify the credential in `auth.middleware.ts`, then load the **current** user record — role/status are never trusted from token claims (doc 02 §6.3).
- **Authorization order:** authenticate → role allow-list (`role.middleware.ts`) → blocked gate → validation → ownership/lifecycle in the service (doc 02 §6.5). Blocked accounts (`status:"blocked"`) fail protected calls with `403` even with a valid credential.
- **Ownership:** resource-level checks compare stored owner IDs (`requesterId`, assignee, contributor) to the caller — hiding UI controls is never enforcement (doc 08 §4).

---

## 2. Authentication

### 2.1 Integration model (read before implementing any auth endpoint) [Confirmed boundary, ❓ mechanics]

Better Auth owns registration, login, logout, and sessions (mounted by `auth.route.ts`, MongoDB adapter, doc 03/COLLECTION_SCHEMAS §3.3). **This document deliberately does not invent Better Auth endpoint paths, payloads, or token behaviour:** exact routes/fields/transport follow the pinned Better Auth version and must be verified (D-01/DB-1) and recorded as a DECISIONS entry before coding. What *is* fixed contractually:

- The frontend authenticates through the Better Auth client (`lib/auth.ts`); the resulting credential is presented by `lib/api.ts` on protected Express calls.
- Express independently verifies that credential (`auth.middleware.ts`) and loads the current `users` profile by the verified identity link (`authUserId`, COLLECTION_SCHEMAS §3.2).
- New accounts are server-set `role:"donor"`, `status:"active"`; first admin is a manual MongoDB role edit (no endpoint).
- No email-verification, password-reset, or social-login APIs exist (PDF §3.1, doc 01 §12).

### 2.2 Register (Better Auth-owned operation)

- **Purpose:** create an account from the PDF registration fields. **Method/URL:** Better Auth sign-up operation via the mounted handler ❓ (path per pinned version, hosted by `auth.route.ts`). **Auth:** public. **Roles:** — (result is always donor). **Headers:** `Content-Type: application/json`.
- **Params:** none. **Request fields (frontend form → Better Auth + app profile creation):** `name`, `email`, `password`, `confirmPassword` (UI-side match check; account creation rules below), `bloodGroup` (8-value enum), `district`, `upazila`, and `avatarUrl` obtained from §2.6 first.
- **Success:** account exists; application profile created with `role:"donor"`, `status:"active"`; frontend proceeds to login flow.
- **Errors:** duplicate email → form-level failure (no account created); password mismatch → blocked before submit by the form schema.
- **Validation/permissions:** email format + uniqueness; blood-group enum; geo values from the selector dataset (pairing rule ❓ U-10); `role`/`status` are never client input (§1.4).

### 2.3 Login (Better Auth-owned operation)

- **Purpose:** email+password login → session/credential for API access → route to `/dashboard`. **Method/URL:** Better Auth sign-in operation ❓ (as §2.2). **Auth:** public (credentials in body). **Roles:** any registered role. **Headers:** `Content-Type: application/json`.
- **Request:** `{ "email": "ayesha@example.com", "password": "••••••••" }` (example values illustrative).
- **Success:** authenticated session established; frontend loads current user (§2.5) and navigates to the role-shaped dashboard.
- **Errors:** generic credential failure alert (no account enumeration); `422` malformed input.
- **Validation/permissions:** none beyond shape — authorization begins on subsequent protected calls; a blocked account’s protected calls still fail `403` (§1.4) whatever login itself returns.

### 2.4 Logout (Better Auth-owned operation)

- **Purpose:** end the session from the navbar avatar dropdown. **Method/URL:** Better Auth sign-out operation ❓ (as §2.2); the frontend then clears local session state. **Auth:** current session. **Roles:** any authenticated.
- **Success:** session terminated; subsequent protected calls without a fresh credential → `401`; UI returns to logged-out chrome.
- **Errors:** `401` if already unauthenticated (idempotent from the user’s perspective — UI simply shows logged-out state).

### 2.5 Current session/user information — `GET /api/v1/users/me`

- **Purpose:** the application’s authenticated-user read (session-aware profile for navbar/sidebar/profile page). **Auth:** protected. **Roles:** any authenticated role (including blocked — read-only, §6.1 of doc 06).
- **Headers:** auth credential (§2.1). **Params:** none.
- **Success `200`:** `data: { "id": "…", "name": "Ayesha Rahman", "email": "ayesha@example.com", "avatarUrl": "https://…", "role": "donor", "status": "active", "bloodGroup": "O+", "district": "Dhaka", "upazila": "Mirpur", "createdAt": "…", "updatedAt": "…" }`
- **Errors:** `401` no/invalid/expired credential.
- **Validation/permissions:** identity comes only from the verified credential → current record; no query/body input accepted.

### 2.6 `POST /api/v1/auth/avatar-upload` **[Proposed custom endpoint]**

- **Purpose:** host a registration avatar on ImageBB via the backend and return its URL for §2.2. **Auth:** public (pre-registration). **Roles:** —. **Headers:** `multipart/form-data`.
- **Body:** one file field (`avatar`). **Success `200`:** `data: { "avatarUrl": "https://imagebb.example/avatars/x.png" }`
- **Errors:** `422` missing/invalid file (formats/limits ❓ U-08) · `502` ImageBB failure.
- **Validation/permissions:** file rules enforced server-side once U-08 is decided; the key never leaves the backend.

## 3. User Management

### 3.1 `GET /api/v1/users/me` — see §2.5 (canonical definition there).

### 3.2 `PATCH /api/v1/users/me` — update own profile

- **Purpose:** profile edit (Edit→Save round-trip; email always immutable). **Auth:** protected. **Roles:** any authenticated **active** role (blocked → `403`). **Headers:** auth credential + `Content-Type: application/json`.
- **Body (partial):** any of `{ "name", "bloodGroup", "district", "upazila", "avatarUrl" }`. `email`/`role`/`status` in body → `422`.
- **Success `200`:** updated user object (§2.5 shape). **Errors:** `401` · `403` blocked · `422` validation.
- **Validation/permissions:** enum/format checks per doc 06 §6.2; the profile locked-by-default UX (doc 05 §10.2) is presentation — the service enforces the field set.

### 3.3 `POST /api/v1/users/me/avatar` **[Proposed]** — replace avatar

- **Purpose:** authenticated avatar replacement via ImageBB (`user.service.ts`). **Auth:** protected. **Roles:** any active role. **Headers:** auth credential + `multipart/form-data`.
- **Body:** file field `avatar`. **Success `200`:** updated user object. **Errors:** `401` · `403` blocked · `422` invalid file (U-08) · `502` ImageBB failure.

### 3.4 `GET /api/v1/donors` — search donors (public)

- **Purpose:** public search by blood group, district, upazila (PDF §9: nothing shown before submission — frontend rule; API never dumps unfiltered donors). **Auth:** public. **Roles:** —. **Headers:** none.
- **Query:** `bloodGroup` (required **[Proposed]**, 8-value exact match), `district`, `upazila` (optional pending ❓ U-07), `page`, `limit` (§9).
- **Success `200`:** paginated `data.items[]` projected to `{ id, name, avatarUrl, bloodGroup, district, upazila }` — **no email**.
- **Errors:** `422` missing/invalid `bloodGroup`.
- **Validation/permissions:** eligibility narrowing (role/status of listed users) per U-07 once decided; until then no guessed filter is added.

### 3.5 `GET /api/v1/users` — all users (Admin)

- **Purpose:** admin all-users table. **Auth:** protected. **Roles:** `admin`. **Headers:** auth credential.
- **Query:** `status` (`active|blocked`), `page`, `limit`, `sort` (§9).
- **Success `200`:** paginated user objects (§2.5 shape). **Errors:** `401` · `403` non-admin · `422` invalid `status`.

### 3.6 `PATCH /api/v1/users/:id/status` — block/unblock (Admin)

- **Purpose:** set account status. **Auth:** protected. **Roles:** `admin`. **Headers:** auth credential + JSON.
- **Path param:** `id` (user profile ObjectId). **Body:** `{ "status": "blocked" }` or `{ "status": "active" }` (re-setting current value is idempotent success).
- **Success `200`:** updated user. **Errors:** `401` · `403` · `404` user not found · `422` invalid status.

### 3.7 `PATCH /api/v1/users/:id/role` — update role (Admin)

- **Purpose:** promote a user. **Auth:** protected. **Roles:** `admin`. **Headers:** auth credential + JSON.
- **Path param:** `id`. **Body:** `{ "role": "volunteer" }` or `{ "role": "admin" }`.
- **Success `200`:** updated user. **Errors:** `401` · `403` · `404` · `409` illegal transition (legal: `donor→volunteer`, `donor→admin`, `volunteer→admin`; demotions don’t exist) · `422` invalid role value.

## 4. Donation Requests

Stored shape: COLLECTION_SCHEMAS §4. Lifecycle: `pending → inprogress → done|canceled`.

### 4.1 `POST /api/v1/donation-requests` — create

- **Purpose:** publish a request (server-forced `pending`; requester snapshots from session). **Auth:** protected. **Roles:** `donor` active (admin-create ❓ U-03 not granted; volunteer → `403`). **Headers:** auth credential + JSON.
- **Body:**
```json
{ "recipientName": "Mrs. Fatema Begum", "recipientDistrict": "Dhaka", "recipientUpazila": "Dhanmondi",
  "hospitalName": "Dhaka Medical College Hospital", "fullAddress": "Zahir Raihan Rd, Dhaka",
  "bloodGroup": "B+", "donationDate": "2026-12-20", "donationTime": "10:30",
  "requestMessage": "Urgent: surgery scheduled, two units needed." }
```
- **Success `201`:** full created request (`status:"pending"`, assignee fields `null`).
- **Errors:** `401` · `403` blocked/non-donor · `422` validation (missing fields, bad enum/formats, server-owned fields submitted).
- **Validation/permissions:** geo pairing ❓ U-10 and past-date rule ❓ U-11 are **not** enforced until decided; blocked check is server-side (BR-05).

### 4.2 `GET /api/v1/donation-requests/public` — public pending list

- **Purpose:** public page (pending only, PDF §6). **Auth:** public. **Roles:** —. **Headers:** none.
- **Query:** `page`, `limit` (newest-first fixed).
- **Success `200`:** paginated projections `{ id, recipientName, recipientDistrict, recipientUpazila, bloodGroup, donationDate, donationTime, status }`.
- **Errors:** `422` invalid pagination. (Register `/public` before `/:id`.)

### 4.3 `GET /api/v1/donation-requests/:id` — details

- **Purpose:** full details + Donate modal source (PDF §7). **Auth:** protected (guests: UI redirects to login; API answers `401`). **Roles:** `donor` ✓ confirmed; `volunteer`/`admin` detail rights ❓ U-04/U-03 — implement only the confirmed grant until decided. **Headers:** auth credential.
- **Path param:** `id` (ObjectId-validated). **Success `200`:** full request incl. `inprogress` assignee snapshots.
- **Errors:** `401` · `403` (outside confirmed grant) · `404` · `422` malformed ID.

### 4.4 `GET /api/v1/donation-requests` — scoped list (mine / all-by-role) + filtering

- **Purpose:** donor “my requests”, donor-home recent list, and admin/volunteer all-requests with status filter + pagination (PDF §4.1–4.3). **Auth:** protected. **Roles:** all authenticated roles, **scoped server-side** — donor: own only; volunteer/admin: all. Query params can never widen a donor’s scope.
- **Query:** `status` (`pending|inprogress|done|canceled`), `page`, `limit`, `sort` (§9). **Recent-3 pattern:** donor home calls this with `limit=3` (own scope, `-createdAt`) — max 3, section hidden at zero is a frontend rule over this result.
- **Success `200`:** paginated full requests. **Errors:** `401` · `422` invalid status/pagination (blocked caller → `403`).

### 4.5 `PATCH /api/v1/donation-requests/:id` — update

- **Purpose:** edit editable fields. **Auth:** protected. **Roles:** owning donor or admin (volunteer → `403`). **Headers:** auth credential + JSON.
- **Body (partial):** any of the §4.1 create fields except server-owned ones (`status`, `requester*`, `assignedDonor*` → `422`). Edit-by-status eligibility ❓ U-06 — none invented here.
- **Success `200`:** updated request. **Errors:** `401` · `403` non-owner/volunteer/blocked · `404` · `422`.

### 4.6 `DELETE /api/v1/donation-requests/:id` — delete

- **Purpose:** delete after frontend confirmation modal (BR-07). **Auth:** protected. **Roles:** owning donor or admin (volunteer → `403`). **Headers:** auth credential.
- **Success `200`:** `data: { "id": "<deleted-id>" }`. **Errors:** `401` · `403` · `404`. (U-06 status eligibility ❓ as §4.5.)

### 4.7 `POST /api/v1/donation-requests/:id/confirm` — confirm/claim (atomic)

- **Purpose:** Donate-modal confirmation: the caller becomes the sole assignee and the request flips `pending → inprogress` in **one conditional MongoDB update** (`_id` + `status:"pending"` filter; doc 03 §11). **Auth:** protected. **Roles:** active `donor` (volunteer/admin claim ❓ U-04/U-03 not granted; self-claim ❓ U-05). **Headers:** auth credential. **Body:** none (identity from session; modal name/email are display-only).
- **Success `200`:** updated request with assignee snapshots.
- **Errors:** `401` · `403` blocked/wrong role · `404` · **`409` already claimed / no longer pending** (including the concurrent loser — existing assignee never overwritten).
- **Validation/permissions:** no body to validate; service checks (auth → active → role) run *before* the conditional update.

### 4.8 `PATCH /api/v1/donation-requests/:id/status` — update status (Done/Cancel)

- **Purpose:** post-claim lifecycle actions and permitted status-only updates. **Auth:** protected. **Roles:** assigned donor (`inprogress → done|canceled`, BR-03); volunteer/admin status-only transitions only within U-02/U-03 once decided. **Headers:** auth credential + JSON.
- **Body:** `{ "status": "done" }` or `{ "status": "canceled" }`. `pending → inprogress` through this endpoint is **never** accepted (claiming is §4.7 only) → `422`/`409` per service outcome.
- **Success `200`:** updated request. **Errors:** `401` · `403` not assignee/permitted actor · `404` · `409` not in a transitionable state · `422` invalid value.

## 5. Funding

Owner: `fund.route.ts`; Stripe (approved provider — PDF allowed Stripe/SSLCommerz, decision: Stripe only, doc 01 C-04). Fulfilment only from verified Stripe events; no card data stored or transited (doc 03 §7).

### 5.1 `GET /api/v1/funds` — funding records

- **Purpose:** funding page table (contributor, amount, date). **Auth:** protected. **Roles:** any authenticated active role. **Headers:** auth credential.
- **Query:** `page`, `limit`, `sort` (§9). Scope **[Proposed]**: `succeeded` funds only — pending/failed attempts are internal records, never presented as funds.
- **Success `200`:** paginated `{ id, contributorName, amount, currency, paidAt, createdAt }` (amount = integer smallest unit, §7 of COLLECTION_SCHEMAS).
- **Errors:** `401` · `422`.

### 5.2 `POST /api/v1/funds/checkout-session` — initiate payment

- **Purpose:** backend creates the pending fund record + Stripe Checkout Session (mechanic ❓ D-05: Checkout vs PaymentIntent elements — reconcile paths/fields when decided). **Auth:** protected. **Roles:** any authenticated active role. **Headers:** auth credential + JSON.
- **Body:** `{ "amount": 50000 }` — integer smallest-unit **[Proposed pending U-13]** (currency/min/entry mode per U-13).
- **Success `201`:** `data: { "fundId": "…", "checkoutUrl": "https://checkout.stripe.com/…", "amount": 50000, "currency": "bdt", "status": "pending" }` (values illustrative until U-13).
- **Errors:** `401` · `403` blocked · `422` invalid amount · `502` Stripe failure (no succeeded record exists).

### 5.3 `GET /api/v1/funds/:id` — verify payment result / status

- **Purpose:** after Stripe return, the frontend reads the fund’s **backend-verified** status (never trusts return parameters). **Auth:** protected. **Roles:** any authenticated active role **[Proposed]**. **Headers:** auth credential.
- **Path param:** `id`. **Success `200`:** `{ id, contributorName, amount, currency, status, paidAt, createdAt }` (`pending|succeeded|failed`).
- **Errors:** `401` · `404`. (Success/cancel return *pages* poll this endpoint; a slow webhook shows `pending`, never a false success — doc 06 §8.)

### 5.4 `POST /api/v1/funds/webhook` — Stripe webhook

- **Purpose:** verified payment fulfilment. **Auth:** Stripe signature (`Stripe-Signature` header) — no user credential. **Roles:** —. **Headers:** `Stripe-Signature` + raw event body (signature checked before parsing-as-trusted).
- **Behaviour:** success events conditionally transition the matched pending fund → `succeeded` (setting `stripePaymentIntentId`, `paidAt`); failure/expiry → `failed`; duplicate deliveries are no-ops.
- **Success `200`:** `{ "success": true, "message": "Webhook received", "data": { "received": true } }`
- **Errors:** `400` bad signature/malformed payload (nothing recorded) · `500` internal (Stripe retries).

**Total successful funding** is reported by the dashboard statistics endpoint (§6.2) as the sum over `succeeded` funds only — definitions follow U-12/U-13 once decided; pending/failed amounts never contribute.

## 6. Dashboard

### 6.1 `GET /api/v1/dashboard/donor-overview` **[Proposed consolidation]**

- **Purpose:** donor home in one call: profile basics + most recent own requests (PDF §4.1: welcome + max 3). **Auth:** protected. **Roles:** `donor` active (others → `403`; admins/volunteers use §6.2 + §4.4 lists). **Headers:** auth credential.
- **Success `200`:**
```json
{ "success": true, "message": "Donor dashboard overview retrieved successfully",
  "data": { "user": { "id": "…", "name": "Ayesha Rahman", "bloodGroup": "O+" },
            "recentRequests": [ /* ≤3 full request objects, newest first — empty array when none */ ] } }
```
- **Errors:** `401` · `403`.
- **Alternative:** the frontend may compose §2.5 + §4.4 (`limit=3`) instead — this endpoint is a convenience consolidation, not a new data source. Confirm preference at API-8 (§10).

### 6.2 `GET /api/v1/dashboard/statistics` **[Proposed rename of doc 06 `GET /stats`]**

- **Purpose:** admin + volunteer home cards (PDF §§4.2/4.3 — volunteer home is the admin home). **Auth:** protected. **Roles:** `admin`, `volunteer` (donor → `403`). **Headers:** auth credential.
- **Success `200`:** `data: { "totalDonors": 128, "totalFundingAmount": 1250000, "currency": "bdt", "totalDonationRequests": 340 }` — quantities per ❓ U-12 (total donors = all users vs donor-role; total funding = sum-over-succeeded vs count), field names/units **[Proposed]** (API-4).
- **Errors:** `401` · `403`.

## 7. Contact

### 7.1 `POST /api/v1/contacts` **[Proposed path, pending ❓ U-14]**

- **Purpose:** home-page contact-form submission (PDF §5). **Auth:** public. **Roles:** —. **Headers:** `Content-Type: application/json`.
- **Body (proposed per COLLECTION_SCHEMAS §6 — replace wholesale if U-14 supplies the real fields/delivery):** `{ "name": "Rahim Uddin", "email": "rahim@example.com", "subject": "Donation question", "message": "How do I register as a donor?" }` (`subject` optional).
- **Success `201`:** `data: { "id": "…", "createdAt": "…" }` (stored variant) — email-only variant answers the same envelope without an `id` **[Proposed]**.
- **Errors:** `422` validation · `502` delivery-provider failure (email variant only).
- **Validation/permissions:** none beyond shape (public form); no list/read endpoint exists (no requirement for one — doc 06 §9).

## 8. AI Blood Donation Chatbot

### 8.1 `POST /api/v1/chatbot/messages`

- **Purpose:** ask Gemini a blood-donation question; receive a general-information answer. **Auth:** public **[Proposed]** (access ❓ U-15 — if decided authenticated-only, add the standard auth chain, nothing else changes). **Roles:** —. **Headers:** `Content-Type: application/json`.
- **Body:** `{ "message": "Who can donate blood?" }` — Zod: non-empty, max length **[Proposed: 1000 chars]**.
- **Success `200`:**
```json
{ "success": true, "message": "Chatbot response generated successfully",
  "data": { "reply": "Most healthy adults … This is general information only — for personal medical advice, please consult a healthcare professional." } }
```
- **Errors:** `422` empty/oversized/invalid · `429` rate-limited **[Proposed cap: 20/min/IP, API-7]** · `503` Gemini unavailable (generic message; widget degrades, rest of app unaffected).
- **Validation & safety:** backend instructs Gemini: topics limited to eligibility/preparation/process/aftercare; **no diagnoses, no personal-eligibility guarantees** — personal questions get general information + healthcare-professional referral (AI-01…AI-04). API key server-side only; conversations not persisted (U-15 pending).

## 9. Pagination, Filtering, and Sorting

Applies to all list endpoints (§§3.5, 3.4, 4.2, 4.4, 5.1):

| Parameter | Convention |
|---|---|
| `page` | 1-based, default `1` **[Proposed]** |
| `limit` | Default `10`, **maximum `50`** **[Proposed pending U-16]** — above max or non-numeric → `422` |
| `sort` | `-createdAt` (newest-first) default; only `createdAt` supported in v1 **[Proposed]** |
| `status` | Donation lists: `pending\|inprogress\|done\|canceled`; users list: `active\|blocked` |
| `bloodGroup`, `district`, `upazila` | Donor search exact-match (§3.4); invalid blood group → `422` |

List envelope: `data.items[]` + `data.pagination { page, limit, totalItems, totalPages }`. Out-of-range page → empty `items` with correct totals, not an error.

## 10. Unresolved Decisions and Proposed Conventions

### Proposed conventions needing confirmation

| ID | Proposal |
|---|---|
| API-1 | Base path `/api/v1`; envelope spellings (§1.2); strict rejection of server-owned body fields |
| API-2 | Pagination defaults/bounds in §9 (default 10 / max 50, `createdAt`-only sort) |
| API-3 | Action paths (`/confirm`, `/status`, `/users/:id/status`, `/users/:id/role`, `/funds/checkout-session`, `/chatbot/messages`) |
| API-4 | `GET /dashboard/statistics` name/fields (renaming doc 06’s `/stats`), donor-overview consolidation (§6.1) |
| API-5 | Avatar-upload endpoints (§§2.6/3.3) |
| API-6 | Funding shapes: succeeded-only listing, smallest-unit `amount`, status-by-id verification (§5) |
| API-7 | Chatbot: public access, 1000-char cap, 20/min/IP rate limit, `503` on outage (§8.1) |
| API-8 | Status-code table beyond confirmed `409` (§1.3), incl. `429/502/503` |

### Unresolved (must be decided; affected endpoints flagged inline)

| ID | Question | Blocks |
|---|---|---|
| D-01/DB-1 | Better Auth JWT capability, transport, storage, expiry, mount paths, adapter fields (§2.1) | All credential mechanics (not shapes) |
| CS-1 (doc 03 DB-A1) | Separate `users` profile vs extended Better Auth user — reference ID types follow the choice (COLLECTION_SCHEMAS top notice) | §3.1/§2.5 payload `id` semantics |
| D-05/DB-2 + U-13 | Stripe mechanic (Checkout vs PaymentIntent; webhook vs return), currency, amount entry/minimum, contributor-name source, funding-date definition | §5.2–§5.4 final fields |
| U-02/U-03/U-04/U-05/U-06 | Volunteer transition set; admin create/details/claim; volunteer details/claim; self-claim; edit/delete-by-status | §§4.3/4.5/4.7/4.8 grants |
| U-07 | Donor-search mandatory criteria + eligible-account filtering | §3.4 |
| U-08/U-19 | Avatar required/limits; profile editable set | §§2.6/3.2/3.3 |
| U-10/U-11/U-17 | Geo pairing, past-date rule, geo data delivery | Validation in §§3/4 |
| U-12 | Statistics definitions (donors/funding totals) | §6.2 values |
| U-14 | Contact storage vs email + real fields | §7.1 existence/shape |
| U-15 | Chatbot access/placement/persistence/limits | §8.1 auth + caps |
| U-16 | Pagination size confirmation (API-2 interim) | §9 |
| U-18 | Blocking an assignee; snapshot retention at terminal states | §§4.3/4.8 responses |

*Consistency verified: fields/enums match COLLECTION_SCHEMAS; role grants match doc 01 §4/doc 06 §12 as annotated; module ownership matches doc 02 §4 (`auth/user/donation/fund/contact` route files). End of API design.*

## 11. API Endpoint Summary

| Module | Method | Endpoint | Access | Description |
|---|---|---|---|---|
| Authentication | POST | `/auth/avatar-upload` | Public | Upload registration avatar to ImageBB, return URL (§2.6) |
| Authentication | (Better Auth) | sign-up / sign-in / sign-out / session operations | Public / session | Owned by Better Auth handler; paths per pinned version ❓ D-01 (§§2.2–2.4) |
| Authentication | GET | `/users/me` | Protected (any role) | Current user/session information (§2.5) |
| User Management | PATCH | `/users/me` | Protected, active | Update own profile (email immutable) (§3.2) |
| User Management | POST | `/users/me/avatar` | Protected, active | Replace own avatar via ImageBB (§3.3) |
| User Management | GET | `/donors` | Public | Search donors by blood group/district/upazila (§3.4) |
| User Management | GET | `/users` | Admin | List/filter all users (§3.5) |
| User Management | PATCH | `/users/:id/status` | Admin | Block/unblock a user (§3.6) |
| User Management | PATCH | `/users/:id/role` | Admin | Promote user to volunteer/admin (§3.7) |
| Donation Requests | POST | `/donation-requests` | Donor (active) | Create request, server-forced `pending` (§4.1) |
| Donation Requests | GET | `/donation-requests/public` | Public | Pending-only public list (§4.2) |
| Donation Requests | GET | `/donation-requests/:id` | Protected (Donor ✓; others ❓) | Request details (§4.3) |
| Donation Requests | GET | `/donation-requests` | Protected, role-scoped | Own (donor) / all (admin·volunteer) list + filter + pagination (§4.4) |
| Donation Requests | PATCH | `/donation-requests/:id` | Owning Donor / Admin | Edit request (§4.5) |
| Donation Requests | DELETE | `/donation-requests/:id` | Owning Donor / Admin | Delete request (§4.6) |
| Donation Requests | POST | `/donation-requests/:id/confirm` | Donor (active) | Atomic claim `pending → inprogress`; `409` if unavailable (§4.7) |
| Donation Requests | PATCH | `/donation-requests/:id/status` | Assignee (+ ❓ U-02/U-03 actors) | Done/Canceled and permitted status updates (§4.8) |
| Funding | GET | `/funds` | Protected, active | Succeeded funding records (§5.1) |
| Funding | POST | `/funds/checkout-session` | Protected, active | Initiate Stripe payment, create pending fund (§5.2) |
| Funding | GET | `/funds/:id` | Protected, active | Verify payment result/status (§5.3) |
| Funding | POST | `/funds/webhook` | Stripe signature | Verified, idempotent fulfilment (§5.4) |
| Dashboard | GET | `/dashboard/donor-overview` | Donor | Welcome data + ≤3 recent own requests (§6.1) |
| Dashboard | GET | `/dashboard/statistics` | Admin, Volunteer | Total donors/users, total funding, total requests (§6.2) |
| Contact | POST | `/contacts` | Public | Submit contact form (pending U-14) (§7.1) |
| AI Chatbot | POST | `/chatbot/messages` | Public **[Proposed]** | Ask Gemini; safe general answer + disclaimer (§8.1) |

*All paths relative to the **[Proposed]** base `/api/v1` (§1.1, API-1).*
