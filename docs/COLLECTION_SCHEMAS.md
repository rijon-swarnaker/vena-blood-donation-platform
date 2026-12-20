# Collection Schemas — MongoDB Data Model

**Project:** Blood Donation Application
**Status:** Schema reference for implementation (no application code)
**Date:** 19 December 2026
**Sources:** `docs/01-requirements.md`, `docs/02-architecture.md`, `docs/03-database-design.md`, `docs/06-api-contract.md`, `docs/08-testing-and-security.md`, `docs/DECISIONS.md`

## How to read this document

- **[Confirmed]** = required by docs 01–09/DECISIONS or the assignment PDF. **[Proposed]** = a design choice made here for approval (sources silent). ❓ = unresolved, must be verified before implementation (collected in §12).
- **Decision-conflict notice (read first):** doc 03 §4.2 (DB-A1) *recommended* extending the Better Auth user document with application fields instead of a separate profile collection. This task’s collection list (`users` **plus** separate Better Auth collections) adopts doc 03’s documented **fallback variant**: an application `users` profile collection linked 1:1 to the Better Auth user. The two variants must never be implemented together. Implementers follow whichever variant the DB-1 verification (§12) confirms; if DB-A1-extended is chosen instead, `users` merges into the Better Auth `user` document and reference fields switch from `users` ObjectIds to Better Auth user-ID strings (doc 03 DB-A2) — record that choice as a DECISIONS entry before coding either.
- One database, MongoDB Atlas, official Node.js driver, no Mongoose. All access through `config/db.ts` + the owning `*.model.ts` (doc 02 §4) — this document introduces no new collections beyond §3’s list.

---

## 1. Naming, BSON Types, References, and Timestamps

### 1.1 Collection naming conventions

| Rule | Convention | Examples |
|---|---|---|
| Application collections | Plural camelCase nouns | `users`, `donationRequests`, `funds`, `contacts` |
| Better Auth collections | Adapter-defined (conventionally singular lowercase: `user`, `session`, `account`, `verification`) — exact configured names ❓ DB-1 | §3.3 |
| Fields | camelCase; references end in `Id` | `requesterId`, `stripeCheckoutSessionId`, `createdAt` |
| Enum fields | The field carries the domain noun (`status`, `role`, `bloodGroup`) | §2 |

*Rename note:* doc 03 proposed the contact collection as `contactMessages`; this document uses **`contacts`** per this task’s required collection list. One name only — pick `contacts` everywhere.

### 1.2 BSON data type conventions

| BSON type | Used for | Never for |
|---|---|---|
| `ObjectId` | `_id` of application collections; whole-document references (§6) | Better Auth ID fields (adapter-defined, §3.3) |
| `String` | Names, emails, enums, geo values, URLs, Stripe IDs, `donationTime` (`"HH:mm"`) | Money, dates |
| `Int32` (promote to `Int64` only if a value could exceed 2³¹−1) | `amount` — integer smallest currency unit (doc 03 DB-A5) | Fractional money (no `Double`/`Decimal128` for amounts — rounding is prohibited) |
| `Date` (BSON UTC) | All timestamps, `donationDate`, `paidAt` | Clock-time-only values → `String "HH:mm"` |
| `Null` | Absent optional references/fields (`assignedDonorId`, `avatarUrl`, Stripe IDs pre-payment) | Missing-vs-null ambiguity: optional fields are stored as `null`, not omitted, once their lifecycle has begun (e.g. assignee fields) |

### 1.3 ObjectId and reference conventions

- Application `_id`s are driver-generated `ObjectId`s. Any incoming ID string is validated as a 24-hex `ObjectId` at the Zod boundary before use; malformed → `422` (doc 06 §13), never a driver throw to the client.
- Application references store the **target document’s `_id`** (ObjectId): `donationRequests.requesterId`, `.assignedDonorId`, `funds.contributorId` → `users._id`; `contacts.senderUserId` (proposed, §6) → `users._id` when present.
- The single exception is `users.authUserId` (`String`) → Better Auth `user._id`, whose type is adapter-defined ❓ DB-1.
- References are retrieved by ordinary indexed lookups in model files (no `$lookup` joins in v1 — snapshots carry display data, §7.3). Existence/ownership is enforced by services, not by MongoDB constraints.

### 1.4 Timestamp conventions

- `createdAt` (all collections) and `updatedAt` (all except `contacts`, which is immutable intake) are BSON `Date`, **server-generated** at the event (doc 01 A-02), never client-supplied.
- `updatedAt` is set by the model layer on every update (there is no automatic hook without an ORM). `createdAt` never changes after insert.
- “Funding date” displayed on the funding page = `paidAt` once succeeded (definition ❓ U-13, doc 03 §7).

## 2. Enum Reference (centralized)

| Enum | Values | Used in | Default |
|---|---|---|---|
| `BloodGroup` | `A+` `A-` `B+` `B-` `AB+` `AB-` `O+` `O-` | `users.bloodGroup`, `donationRequests.bloodGroup` | — (required input) |
| `UserRole` | `admin` · `donor` · `volunteer` | `users.role` | `donor` |
| `AccountStatus` | `active` · `blocked` | `users.status` | `active` |
| `DonationStatus` | `pending` · `inprogress` · `done` · `canceled` | `donationRequests.status` | `pending` (server-forced) |
| `FundStatus` **[Proposed, pending D-05]** | `pending` · `succeeded` · `failed` | `funds.status` | `pending` |
| `PaymentProvider` | `stripe` | `funds.provider` | `stripe` |

Values are stored lowercase exactly as written (blood groups are case-sensitive symbols). Any other value in these fields is a validation failure (`422` at the API boundary, doc 06 §4).

---

## 3. Better Auth Collections and the `users` Collection

### 3.1 Separation principle [Confirmed]

| Data | Lives in | App code touches it? |
|---|---|---|
| Credentials (password hashes/account secrets), sessions/tokens, verification values | Better Auth collections (§3.3) | **Never directly** — only through the Better Auth instance in `auth.model.ts` |
| Identity basics (name, email) | Better Auth `user` (source of truth for auth) + mirrored profile fields on application `users` (below) | Read for display via `user.service.ts`; email immutable after registration |
| Application/authorization data (`role`, `status`, `bloodGroup`, district/upazila, `avatarUrl`) | Application `users` collection (§3.2) | Yes — via `user.model.ts` only |

No authentication credential or session data is ever copied into `users`, and no application field is written into Better Auth collections except through the verified adapter configuration.

### 3.2 Collection: `users` (application profile)

**Overview** — Name: `users` · Purpose: one profile/authorization document per registered account (role, status, blood group, geo, avatar) backing donor search, admin management, and dashboards. Responsibilities: registration defaults, profile edits, block/promote targets, search index subject. Related: Better Auth `user` (1:1 via `authUserId`); referenced by `donationRequests` (×2) and `funds` (§7).

#### Field definitions

| Field | MongoDB type | Required | Default | Validation rules | Description |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | driver-generated | Valid ObjectId | Application profile ID; target of all app references |
| `authUserId` | `String` | Yes | — | Non-empty; **unique**; must reference an existing Better Auth `user._id` (verified at creation by the auth flow) | 1:1 link to Better Auth identity ❓ type/format per DB-1 |
| `name` | `String` | Yes | — | Trimmed, 1–100 chars **[Proposed limit]** | Display/profile name (editable) |
| `email` | `String` | Yes | — | Email format (Zod-checked), ≤254 chars **[Proposed]**; **unique**; immutable after registration | Login identity mirror for display/search/admin |
| `role` | `String` (enum) | Yes | `"donor"` | `admin\|donor\|volunteer` only; server-set | Authorization role (doc 01 §3); first admin set manually in MongoDB |
| `status` | `String` (enum) | Yes | `"active"` | `active\|blocked` only; server-set | Account status; blocked → no protected functionality (BIZ-03) |
| `bloodGroup` | `String` (enum) | Yes | — | 8-value enum (§2) | Donor blood group; search criterion |
| `district` | `String` | Yes | — | Non-empty, ≤100 chars **[Proposed]**; geo-pairing validation ❓ U-10 | Home district (selector value) |
| `upazila` | `String` | Yes | — | Non-empty, ≤100 chars **[Proposed]**; depends on district in UI | Home upazila |
| `avatarUrl` | `String` or `Null` | No | `null` | Valid URL when present, ≤2048 chars **[Proposed]** | ImageBB-hosted avatar URL (binary never stored) |
| `createdAt` | `Date` | Yes | server time | — | Registration completion time |
| `updatedAt` | `Date` | Yes | server time | Maintained on every update | Last profile/role/status change |

**Sync rule [Proposed, pending DB-1]:** `auth.service.ts` creates the `users` document in the same registration flow that creates the Better Auth account, copying name/email once; afterwards `email` never changes, and profile edits write only to `users`. If DB-1 instead confirms the extended-single-document variant (doc 03 DB-A1), this collection disappears into Better Auth `user` — see the notice atop this document.

**Example document:**

```json
{
  "_id": "<better-auth-user-id>",
  "name": "Ayesha Rahman",
  "email": "ayesha@example.com",
  "role": "donor",
  "status": "active",
  "bloodGroup": "O+",
  "district": "Dhaka",
  "upazila": "Mirpur",
  "avatarUrl": "https://imagebb.example/avatars/ayesha.png",
  "createdAt": "2026-12-01T09:15:00.000Z",
  "updatedAt": "2026-12-01T09:15:00.000Z"
}
```

**Validation rules:** required fields enforced at the Zod boundary **and** unrepresentable otherwise (no document may exist without role/status/bloodGroup/district/upazila — registration is the only creation path); enums exactly per §2; `email` unique (index §3.4) and format-checked; `role`/`status` writable only by admin operations/manual bootstrap — registration payloads carrying them are rejected (doc 06 §2).

**Relationships:** `authUserId` → Better Auth `user._id` (1:1); referenced by `donationRequests.requesterId`, `.assignedDonorId`, `funds.contributorId` (ObjectId → `_id`). Retrieval: profile/search/admin reads hit `users` directly (name/email snapshots local); identity/session questions go to Better Auth only.

**Indexes:** `{ email: 1 }` **unique** (login-identity uniqueness, E-07) · `{ authUserId: 1 }` **unique** (1:1 link lookup) · `{ bloodGroup: 1, district: 1, upazila: 1 }` compound (donor search) · `{ status: 1 }` (admin filter) · `{ role: 1 }` (statistics/eligibility). No others (§9).

### 3.3 Better Auth-managed collections (separate — do not design application code against their internals)

Per Better Auth’s MongoDB adapter conventions the adapter manages core collections conventionally named **`user`**, **`session`**, **`account`**, and **`verification`**; exact collection names, ID types, and field names are whatever the pinned version/configures ❓ DB-1 — the table below records *responsibility boundaries*, with field lists as the conventional core to verify, not as app-owned schema:

| Collection | Managed by | Conventional core content (❓ verify per DB-1) | App rule |
|---|---|---|---|
| `user` | Better Auth adapter | Identity basics (name, email, email-verification flag, avatar/image field if configured, timestamps) | Source of truth for *authentication identity*; application profile fields live in `users` (§3.2) under this variant |
| `session` | Better Auth adapter | Session token/expiry, owning user reference, request metadata, timestamps | Never read/written by app code; expiry handled by adapter |
| `account` | Better Auth adapter | Per-provider credential/account records incl. hashed passwords and provider tokens where applicable | Never projected, logged, or copied anywhere |
| `verification` | Better Auth adapter | Short-lived verification values (identifier/value/expiry) | Never touched by app code; note: no email-verification flow is enabled (doc 01 §12) |

Application code interacts with all four **only** through the Better Auth instance (`auth.model.ts`); indexes on them are the adapter’s business, not proposed here.

### 3.4 `users` validation summary

Required-at-creation: `authUserId`, `name`, `email`, `role` (default), `status` (default), `bloodGroup`, `district`, `upazila`, timestamps. Optional: `avatarUrl`. Unique: `email`, `authUserId`. Deletion: none exists (blocking ≠ deletion, §8.2).

## 4. Collection: `donationRequests`

**Overview** — Name: `donationRequests` · Purpose: blood donation requests and their single-assignee lifecycle. Responsibilities: creation data, public pending discovery, owner/admin management, atomic claim, status tracking. Related: `users` via `requesterId` (creator) and `assignedDonorId` (claimant). Model file: `donation.model.ts`.

### 4.1 Field definitions

| Field | MongoDB type | Required | Default | Validation rules | Description |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | driver-generated | Valid ObjectId | Request identity (claim filter key) |
| `requesterId` | `ObjectId` | Yes | — | Must reference existing `users._id`; set from authenticated user, never body input | Creator reference |
| `requesterName` | `String` | Yes | — | Snapshot at creation, 1–100 chars **[Proposed]** | Creator display name (BR-09) |
| `requesterEmail` | `String` | Yes | — | Snapshot, email format, ≤254 **[Proposed]** | Creator contact channel — the only contact field (no phone field exists; adding one needs §12 approval) |
| `recipientName` | `String` | Yes | — | 1–150 chars **[Proposed]** | Person needing blood |
| `recipientDistrict` | `String` | Yes | — | Non-empty ≤100 **[Proposed]**; pairing ❓ U-10 | Recipient district (“location” = district+upazila) |
| `recipientUpazila` | `String` | Yes | — | Non-empty ≤100 **[Proposed]** | Recipient upazila |
| `hospitalName` | `String` | Yes | — | 1–200 chars **[Proposed]** | Donation location (hospital) |
| `fullAddress` | `String` | Yes | — | 1–300 chars **[Proposed]** | Full address line |
| `bloodGroup` | `String` (enum) | Yes | — | 8-value enum (§2) | Needed blood group |
| `donationDate` | `Date` | Yes | — | Valid date; past-date rule ❓ U-11 (not enforced until decided) | Appointment date (date part only) **[Proposed representation, doc 03 DB-A3]** |
| `donationTime` | `String` | Yes | — | `"HH:mm"` 24-hour, regex-validated **[Proposed]** | Appointment time (separate UI column) |
| `requestMessage` | `String` | Yes | — | 1–2000 chars **[Proposed]** | Why blood is needed |
| `status` | `String` (enum) | Yes | `"pending"` | `pending\|inprogress\|done\|canceled`; **server-forced at creation**, never client-set (BR-01) | Lifecycle state |
| `assignedDonorId` | `ObjectId` or `Null` | No | `null` | When set: existing `users._id`; set **only** by the atomic claim (§4.3) | The single confirmed donor |
| `assignedDonorName` | `String` or `Null` | No | `null` | Snapshot at claim, ≤100 **[Proposed]**; null ⟺ unclaimed | Display while `inprogress` (A-05) |
| `assignedDonorEmail` | `String` or `Null` | No | `null` | Snapshot at claim, email format; retention after terminal ❓ U-18 | Display while `inprogress` |
| `createdAt` | `Date` | Yes | server time | — | Defines “recent” (BR-10) |
| `updatedAt` | `Date` | Yes | server time | Maintained on every update | Last transition/edit |

### 4.2 Example documents

Freshly created (`pending`):

```json
{
  "_id": "ObjectId('694a1b2c3d4e5f60718293a4')",
  "requesterId": "ObjectId('694a1b2c3d4e5f60718293a2')",
  "requesterName": "Tanvir Hasan",
  "requesterEmail": "tanvir@example.com",
  "recipientName": "Mrs. Fatema Begum",
  "recipientDistrict": "Dhaka",
  "recipientUpazila": "Dhanmondi",
  "hospitalName": "Dhaka Medical College Hospital",
  "fullAddress": "Zahir Raihan Rd, Dhaka",
  "bloodGroup": "B+",
  "donationDate": "2026-12-20T00:00:00.000Z",
  "donationTime": "10:30",
  "requestMessage": "Urgent: surgery scheduled, two units needed.",
  "status": "pending",
  "assignedDonorId": null,
  "assignedDonorName": null,
  "assignedDonorEmail": null,
  "createdAt": "2026-12-18T08:00:00.000Z",
  "updatedAt": "2026-12-18T08:00:00.000Z"
}
```

After the winning claim (only these fields change, atomically): `status:"inprogress"`, `assignedDonorId` = claimant’s `users` ObjectId, `assignedDonorName/Email` = claimant snapshots, `updatedAt` refreshed. Terminal `done`/`canceled` documents keep the same shape (snapshot retention ❓ U-18).

### 4.3 Atomic confirmation (required operation)

The claim is **one** conditional update in `donation.model.ts`, after service-side auth/active/role checks:

```text
filter: { _id: <ObjectId>, status: "pending" }
update: { $set: { status: "inprogress",
                  assignedDonorId: <caller users._id>,
                  assignedDonorName: <caller name snapshot>,
                  assignedDonorEmail: <caller email snapshot>,
                  updatedAt: <server time> } }
```

Exactly one match → success (`200`). Zero matches (already claimed, terminal, concurrent loser) → **HTTP `409 Conflict`**, no write, existing assignee never overwritten. A prior read-then-write is prohibited: two concurrent readers can both observe `pending` and both write (lost update). The same conditional shape (ID + expected status) governs assignee `done`/`canceled` transitions.

### 4.4 Validation rules

All creation fields required (table above); enums per §2; `requester*`/`assignedDonor*`/`status` are server-owned — client submission of them → `422` (doc 06 §2). ObjectId references validated for format at the boundary and existence/ownership in the service. Edit eligibility by status ❓ U-06 (no extra restriction invented here).

### 4.5 Relationships

`requesterId` → `users._id` (many requests per user); `assignedDonorId` → `users._id` (nullable; at most one donor per request, enforced by §4.3). Retrieval: dashboards/public lists read this collection directly — snapshots mean **no join is needed** to display requester/assignee names (§8.3). Ownership checks compare `requesterId`/`assignedDonorId` to the caller’s `users._id`.

### 4.6 Indexes

`{ status: 1, createdAt: -1 }` compound — public pending list + status-filtered paginated dashboards · `{ requesterId: 1, createdAt: -1 }` compound — my-requests + recent-3 · `{ assignedDonorId: 1 }` sparse ordinary — assignee lookups. Deliberately **no** index on `bloodGroup`/recipient geo/`donationDate`: no query filters/sorts by them (doc 03 §10).

## 5. Collection: `funds`

**Overview** — Name: `funds` · Purpose: one document per backend-initiated Stripe funding attempt, distinguishing verified successes from pending/failed attempts. Responsibilities: checkout initiation record, webhook-driven confirmation, funding listing/statistics source. Related: `users` via `contributorId`. Model file: `fund.model.ts`; provider calls only in `fund.service.ts`.

### 5.1 Field definitions

| Field | MongoDB type | Required | Default | Validation rules | Description |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | driver-generated | Valid ObjectId | Fund record identity |
| `contributorId` | `ObjectId` | Yes | — | Existing `users._id`; from authenticated user | Funder reference |
| `contributorName` | `String` | Yes | — | Snapshot ≤100 **[Proposed]** (source ❓ U-13) | Name shown on funding table |
| `provider` | `String` (enum) | Yes | `"stripe"` | `stripe` only (§2) | Payment provider reference |
| `amount` | `Int32`/`Int64` | Yes | — | **Integer > 0**, smallest currency unit; bounds ❓ U-13 | Backend-verified charged amount (FR-01); never client-trusted |
| `currency` | `String` | Yes | — | Lowercase ISO code ≤3 chars (value ❓ U-13; example `bdt` illustrative) | Charge currency |
| `status` | `String` (enum) | Yes | `"pending"` | `pending\|succeeded\|failed` **[Proposed enum, doc 03]** | Only `succeeded` counts as funding |
| `stripeCheckoutSessionId` | `String` or `Null` | No | `null` | Stripe ID format (opaque string); **sparse unique** (§5.4) | Set at initiation if Checkout mechanic chosen (❓ D-05) |
| `stripePaymentIntentId` | `String` or `Null` | No | `null` | Opaque string; **sparse unique** | Set on verified success; one record per payment (FR-03) |
| `paidAt` | `Date` or `Null` | No | `null` | Server time of verified success; null until succeeded | Proposed “funding date” (❓ U-13) |
| `createdAt` | `Date` | Yes | server time | — | Initiation time |
| `updatedAt` | `Date` | Yes | server time | Maintained on transitions | Last status change |

**Never stored:** card numbers, CVC, expiry, bank details, or raw provider payloads beyond the IDs above.

### 5.2 Example documents

Initiated, awaiting Stripe:

```json
{
  "_id": "ObjectId('694a1b2c3d4e5f60718293b1')",
  "contributorId": "ObjectId('694a1b2c3d4e5f60718293a1')",
  "contributorName": "Ayesha Rahman",
  "provider": "stripe",
  "amount": 50000,
  "currency": "bdt",
  "status": "pending",
  "stripeCheckoutSessionId": "cs_test_example",
  "stripePaymentIntentId": null,
  "paidAt": null,
  "createdAt": "2026-12-18T10:00:00.000Z",
  "updatedAt": "2026-12-18T10:00:00.000Z"
}
```

After verified webhook success: `status:"succeeded"`, `stripePaymentIntentId:"pi_example"`, `paidAt` set, `updatedAt` refreshed. Failed/abandoned attempts end `status:"failed"` with `paidAt:null` and never appear in funding lists/statistics.

### 5.3 Validation & lifecycle rules

`amount` must be a positive integer (smallest unit); `currency` non-empty ISO-style; status transitions only `pending → succeeded|failed`, executed as conditional updates from `fund.service.ts` after Stripe signature verification (raw body). Already-`succeeded` records are immutable (no edit/delete path exists, A-06); duplicate events are no-ops (§7.1).

### 5.4 Relationships & indexes

`contributorId` → `users._id` (many funds per user; snapshot name carried for display). Indexes: `{ stripeCheckoutSessionId: 1 }` **sparse unique** (initiation idempotency) · `{ stripePaymentIntentId: 1 }` **sparse unique** (one record per payment) · `{ contributorId: 1, createdAt: -1 }` (own history) · `{ status: 1, createdAt: -1 }` (succeeded listing + statistics aggregation).

## 6. Collection: `contacts` (conditional — ❓ U-14)

**Overview** — Name: `contacts` **[Decision: this task’s required name; supersedes doc 03’s proposed `contactMessages`]** · Purpose: home-page contact-form submissions, **only if** U-14 resolves to storage. Responsibilities: immutable intake record. Related: optional `senderUserId` → `users._id`. Model file: `contact.model.ts` (only if created).

> ❓ Gate: doc 01 leaves contact fields and storage-vs-email delivery undecided (U-14). If the decision is email-only delivery, **this collection must not be created**. Fields below are the doc 03 §8 proposal, pending approval — flagged, not asserted as assignment requirements.

### 6.1 Field definitions **[Proposed, pending U-14]**

| Field | MongoDB type | Required | Default | Validation rules | Description |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | driver-generated | Valid ObjectId | Submission identity |
| `name` | `String` | Yes | — | 1–100 chars **[Proposed]** | Submitter name |
| `email` | `String` | Yes | — | Email format, ≤254 **[Proposed]** | Reply-to contact |
| `subject` | `String` or `Null` | No | `null` | ≤150 chars **[Proposed]** when present | Optional subject line |
| `message` | `String` | Yes | — | 1–2000 chars **[Proposed]** | Message body |
| `senderUserId` | `ObjectId` or `Null` | No | `null` | Existing `users._id` when authenticated; null for guests | Optional submitter link **[Proposed]** |
| `createdAt` | `Date` | Yes | server time | — | Submission time (no `updatedAt` — immutable) |

**Example (only if §6 gate passes):**

```json
{
  "_id": "ObjectId('694a1b2c3d4e5f60718293c9')",
  "name": "Rahim Uddin",
  "email": "rahim@example.com",
  "subject": null,
  "message": "How do I register as a donor?",
  "senderUserId": null,
  "createdAt": "2026-12-18T11:00:00.000Z"
}
```

**Indexes (only if created):** `{ createdAt: -1 }` ordinary (newest-first intake listing). No other index is justified — there is no contact admin UI in the requirements. Chatbot conversations are **not** stored in any collection (doc 03 §8) unless U-15 decides otherwise.

## 7. Relationships, Integrity, and Deletion Policy

### 7.1 Relationship map

| From | Field | To | Cardinality | Identifier type |
|---|---|---|---|---|
| `users` | `authUserId` | Better Auth `user._id` | 1:1 | `String` (adapter-defined ❓) |
| `donationRequests` | `requesterId` | `users._id` | many : 1 | `ObjectId` |
| `donationRequests` | `assignedDonorId` | `users._id` | many : 0..1 (nullable) | `ObjectId` |
| `funds` | `contributorId` | `users._id` | many : 1 | `ObjectId` |
| `contacts` | `senderUserId` (if created) | `users._id` | many : 0..1 | `ObjectId` |

### 7.2 Integrity and consistency rules

1. **No MongoDB foreign keys** exist; services maintain references: creator/contributor/assignee IDs always come from the authenticated current user, existence is verified at write time, and ownership checks compare IDs server-side on every operation.
2. **Snapshots are display history, IDs are truth:** `requesterName/Email`, `assignedDonorName/Email`, `contributorName` freeze the value at the event; later profile edits never rewrite old documents, and authorization never reads snapshots.
3. **Statistics are derived:** totals are counts/aggregations over `users`/`donationRequests`/`funds(status:"succeeded")` at read time (definitions ❓ U-12) — no stored counters to drift.
4. **Atomicity where it matters:** claim (§4.3) and fund confirmation are single conditional updates. No multi-document transactions are introduced (no requirement needs one).
5. **Immutability:** succeeded `funds` documents and `contacts` submissions never change after their terminal write.

### 7.3 Deletion policy (no soft delete)

- **Hard delete:** `donationRequests` only, by owning donor or admin (delete-confirmation modal in UI; backend authorization is the real gate). Deletion removes the document — it is not a status.
- **No deletion exists / no soft-delete flag:** users (blocking is the status mechanism — records and history are retained; blocking an assignee changes no related document automatically, ❓ U-18), `funds` (financial records retained), `contacts` (retained intake). Adding `deletedAt`-style soft delete anywhere would be a new decision (§12), not inferred here.

## 8. Index Strategy (consolidated)

| Collection | Index | Type | Query it serves |
|---|---|---|---|
| `users` | `{ email: 1 }` | Unique | Login-identity uniqueness (E-07) |
| `users` | `{ authUserId: 1 }` | Unique | Better Auth ↔ profile 1:1 lookup |
| `users` | `{ bloodGroup: 1, district: 1, upazila: 1 }` | Compound | Donor search exact-match (A-03; eligibility ❓ U-07) |
| `users` | `{ status: 1 }` | Ordinary | Admin filter active/blocked |
| `users` | `{ role: 1 }` | Ordinary | Statistics/eligibility counts |
| `donationRequests` | `{ status: 1, createdAt: -1 }` | Compound | Public pending list; status-filtered dashboards |
| `donationRequests` | `{ requesterId: 1, createdAt: -1 }` | Compound | My-requests; recent-3 (limit 3) |
| `donationRequests` | `{ assignedDonorId: 1 }` | Ordinary, sparse | Assignee lookups (unclaimed docs carry `null` — sparse keeps it lean) |
| `funds` | `{ stripeCheckoutSessionId: 1 }` | Unique, sparse | Checkout initiation idempotency |
| `funds` | `{ stripePaymentIntentId: 1 }` | Unique, sparse | One record per successful payment |
| `funds` | `{ contributorId: 1, createdAt: -1 }` | Compound | Funder history |
| `funds` | `{ status: 1, createdAt: -1 }` | Compound | Succeeded-funds listing; totals aggregation |
| `contacts` | `{ createdAt: -1 }` | Ordinary | Intake listing — only if §6 gate passes |
| Better Auth collections | (adapter-managed) | — | Not proposed or altered by the application |

Rejected candidates (deliberately unindexed): `donationRequests.bloodGroup`/recipient geo/`donationDate` (no such filters/sorts), `users.name` (no name search). Add an index only when a named query in §9 needs it.

## 9. Important Query Patterns

| # | Query (service) | Filter / sort | Supporting index |
|---|---|---|---|
| Q1 | Public pending list | `status:"pending"`, `createdAt` desc, paginated, projected fields | `donationRequests {status, createdAt:-1}` |
| Q2 | Donor my-requests / recent-3 | `requesterId:<caller>`, optional `status`, `createdAt` desc | `{requesterId, createdAt:-1}` |
| Q3 | Admin/volunteer all-requests | optional `status`, `createdAt` desc | `{status, createdAt:-1}` |
| Q4 | Claim | `_id` + `status:"pending"` conditional update | `_id` (default) |
| Q5 | Donor search | `bloodGroup` (+district/upazila exact), paginated | `users {bloodGroup, district, upazila}` |
| Q6 | Admin users by status | `status`, paginated | `users {status}` |
| Q7 | Funds listing/dedupe | `status:"succeeded"` newest-first; lookup by Stripe IDs | `{status, createdAt:-1}`; sparse-unique Stripe indexes |
| Q8 | Dashboard statistics | counts by role/status; sum over succeeded funds (❓ U-12) | `{role}`, `{status}`, `funds {status,…}` |

All list queries are bounded (`page`/`limit`, doc 06 §11) — no unbounded scans are part of this design.

## 10. Security Considerations

- **Server-only access:** the database is reached solely by the backend (`config/db.ts`); no client holds DB credentials (deployment doc §8). Atlas credentials live in server env, TLS URI, least-privilege user (DEPLOYMENT §3).
- **No credential duplication:** password hashes, account secrets, session tokens exist only in Better Auth collections (§3.3) and are never projected into application responses, logs, or the `users` profile collection.
- **Input safety:** enum/format/bounds validation at the Zod boundary before any query; filters are built only from typed model functions (no string-built queries, no operator injection — doc 08 §6 tests); ObjectId format validated before use.
- **Money & cards:** integer minor units only; Stripe IDs are references, not secrets; **no** PAN/CVC/bank data in any field, log, or error (doc 03 §7).
- **Projections:** public/donor-search payloads expose only their contracted fields (doc 06 §7.2/§6.7); snapshots intentionally carry name/email only where the UI contract requires them.

## 11. Final Collection Relationship Overview

```mermaid
erDiagram
    BA_USER ||--|| users : "authUserId (1:1, String)"
    users ||--o{ donationRequests : "requesterId (creator)"
    users ||--o{ donationRequests : "assignedDonorId (max one, nullable)"
    users ||--o{ funds : "contributorId"
    users ||--o{ contacts : "senderUserId (optional, if contacts exists)"
    BA_USER {
        string _id "adapter-defined ❓ DB-1"
        string email "identity (mirrored on users)"
    }
    users {
        ObjectId _id
        string authUserId "unique ref → BA user"
        string role "admin|donor|volunteer"
        string status "active|blocked"
        string bloodGroup "8-value enum"
    }
    donationRequests {
        ObjectId _id
        ObjectId requesterId "ref users._id"
        string status "pending|inprogress|done|canceled"
        ObjectId assignedDonorId "ref users._id, nullable"
    }
    funds {
        ObjectId _id
        ObjectId contributorId "ref users._id"
        int32 amount "smallest unit, > 0"
        string status "pending|succeeded|failed"
    }
    contacts {
        ObjectId _id
        ObjectId senderUserId "ref users._id, nullable [Proposed]"
    }
```

Better Auth `session`/`account`/`verification` collections (§3.3) reference the Better Auth `user` only and are reachable solely through the adapter instance.

## 12. Open Decisions and Assumptions

| ID | Item | Status / blocks |
|---|---|---|
| CS-1 ❓ (= DB-1/D-03) | **Profile-variant choice (top-of-doc notice):** separate `users` collection per this document vs extended Better Auth user doc (doc 03 DB-A1). Also: BA collection names, `authUserId` type/format, adapter timestamps, avatar field name | Confirm before any user/auth model code; record as DECISIONS entry; references (`ObjectId` here vs BA-ID strings in doc 03) follow the choice |
| CS-2 ❓ (= U-14) | `contacts` existence + field set (§6 all [Proposed]) | Contact persistence |
| CS-3 ❓ (= D-05/DB-2, U-13) | Stripe mechanic, currency, amount entry/minimum, contributor-name source, `paidAt` definition, fund status enum finalisation | `funds` field finalisation |
| CS-4 ❓ (U-07, U-12) | Donor-search eligibility/mandatory criteria; statistics definitions | §8 indexes’ filter shape; Q5/Q8 |
| CS-5 ❓ (U-08/U-19, U-10/U-11/U-17) | Avatar required/limits/editable profile set; geo pairing + past-date validation; geo data delivery | `users`/request validation values |
| CS-6 ❓ (U-18) | Snapshot retention after terminal states; effect of blocking an assignee | `donationRequests` assignee fields’ lifecycle |
| CS-7 **[Proposed]** | String-length limits in tables (sources give none — values above are starting defaults to confirm), `donationDate:Date` + `donationTime:"HH:mm"` split (DB-A3), optional `$jsonSchema` hardening (doc 03 §12) | Validation exactness |

**Assumptions taken (confirm or amend):** CS-A1 separate-profile variant per this task’s collection list (with CS-1 escape hatch); CS-A2 integer smallest-unit money; CS-A3 snapshots for all display history; CS-A4 no soft delete anywhere (§7.3); CS-A5 `contacts` naming per this task (superseding doc 03’s `contactMessages` proposal — one name only).

*Consistency verified before writing: every referenced field exists in its home schema above; enums match §2 everywhere; every §9 query has a §8 index; Better Auth internals are quarantined in §3.3. End of collection schemas.*
