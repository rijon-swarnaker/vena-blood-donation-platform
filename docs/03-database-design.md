# 03 — Database Design

**Project:** Blood Donation Application
**Document status:** Database design baseline — no application code is defined by this document
**Date:** 18 December 2026
**Companion documents:** Requirements in `docs/01-requirements.md` (doc 01); architecture in `docs/02-architecture.md` (doc 02). This document designs the MongoDB data model that doc 02's module structure (`*.model.ts` files, `config/db.ts` connection) accesses.

## How to read this document

Every field and rule is labelled by origin:

- **[Confirmed]** — required by doc 01 / doc 02 (the assignment PDF as resolved there).
- **[Proposed]** — a design decision taken here for your approval (representation choices the sources leave open).
- **[Unresolved]** — needs a stakeholder decision before implementation; collected in §15 with IDs (`DB-x` here, `U-xx`/`D-xx` inherited from docs 01–02). Nothing unresolved is silently assumed.

---

## 1. Database Overview

There is **one MongoDB database** for the whole application. It holds Better Auth's authentication/session data (written only through the Better Auth instance configured in `auth.model.ts`, doc 02 §4.3) and the application's own collections listed in §3. No other database is introduced.

- **Access path:** `config/db.ts` owns the single driver connection (§2); each module's `*.model.ts` is the only file that touches its collection(s) — `user.model.ts` for users, `donation.model.ts` for donation requests, `fund.model.ts` for funds, `contact.model.ts` for contact messages, `auth.model.ts` for Better Auth wiring. This matches doc 02 §4 exactly; this design adds no folder, file, repository layer, or ORM.
- **References, not joins:** MongoDB has no foreign keys. Cross-collection links are stored ID values (§9), and display data that must survive later profile edits (requester name/email, assigned donor name/email, contributor name) is snapshotted onto the owning document at the moment of the event (§§5–7).
- **No stored aggregates:** admin/volunteer dashboard statistics (total donors/users, total funding, total donation requests) are **computed on read** with counts/aggregation in `user.service.ts` (doc 02 §4.3). There is no statistics collection and no denormalised counters to drift out of sync. The exact counted quantities remain U-12 (§9, §15); the queries §10 indexes for are shaped the same either way.
- **No geo collection:** district/upazila reference data is a frontend dataset (`lib/geo-data.ts`, doc 02 §10), not stored documents. Its delivery format is U-17.

```mermaid
erDiagram
    users ||--o{ donationRequests : "requesterId (created)"
    users ||--o{ donationRequests : "assignedDonorId (claimed, max one)"
    users ||--o{ funds : "contributorId"
    users {
        string _id "Better Auth user id"
        string email
        string role "admin | donor | volunteer"
        string status "active | blocked"
        string bloodGroup "8-value enum"
    }
    donationRequests {
        ObjectId _id
        string requesterId "ref users._id"
        string status "pending | inprogress | done | canceled"
        string assignedDonorId "ref users._id, nullable"
    }
    funds {
        ObjectId _id
        string contributorId "ref users._id"
        int amount "smallest currency unit [Proposed]"
        string status "pending | succeeded | failed [Proposed]"
        string stripeCheckoutSessionId "unique when present"
        string stripePaymentIntentId "unique when present"
    }
    contactMessages {
        ObjectId _id
        string name "[Proposed, U-14]"
        string email "[Proposed, U-14]"
        string message "[Proposed, U-14]"
    }
```

## 2. Database Technology

| Aspect | Decision |
|---|---|
| Database | MongoDB, accessed with the **official MongoDB Node.js driver** from the backend only [Confirmed] |
| ORM | **None.** No Mongoose or similar; document types are TypeScript types declared in each module's `*.model.ts` file (doc 02 §4.3) [Confirmed] |
| Connection | One client owned by `config/db.ts`, built from the URI validated in `config/env.ts`, connected at startup from `server.ts` (doc 02 §4.3–§4.4). Model files receive/use that connection; none opens its own [Confirmed] |
| IDs | Application collections (`donationRequests`, `funds`, `contactMessages`) use driver-generated `ObjectId` for `_id`. The `users` collection is Better Auth-managed and its `_id` is the Better Auth user ID — its type/format is set by the pinned adapter version and must be verified (DB-1, §15); references to users therefore store that ID **value as a string** in this design [Proposed, pending DB-1] |
| Timestamps | `createdAt` / `updatedAt` are `Date` values generated **server-side** at the moment of the event (doc 01 A-02); the server maintains `updatedAt` on every update through the model layer (there is no automatic timestamp hook without an ORM) [Confirmed + Proposed mechanism] |
| Validation boundary | Request-shape validation is Zod in the route layer (doc 02 §5). The database design adds the storage-level constraints in §12; the service layer additionally enforces authorization/ownership/blocked rules, which are not expressible as document constraints [Confirmed] |
| Money | Amounts are stored as **integers in the currency's smallest unit** (e.g. poisha/cents), never floating-point major units, so no binary rounding can occur; conversion to display units happens at presentation [Proposed — currency itself is U-13] |

## 3. Collection Overview

| Collection | Owning model file | Managed by | Purpose |
|---|---|---|---|
| `users` | `user.model.ts` (application fields); `auth.model.ts` (Better Auth wiring) | Better Auth adapter for identity fields; application services for profile/role/status fields (§4) | Registered accounts: identity, role, account status, blood group, district, upazila, avatar URL. Backs donor search, admin user management, dashboards [Confirmed] |
| `donationRequests` | `donation.model.ts` | Application | Blood donation requests: creation data, lifecycle status, single assigned donor (§6) [Confirmed] |
| `funds` | `fund.model.ts` | Application | One document per Stripe funding attempt that reaches the backend; successful payments distinguished from pending/failed (§7) [Confirmed + Proposed lifecycle] |
| `contactMessages` | `contact.model.ts` | Application | Home-page contact-form submissions — **only if** doc 01 U-14 resolves to storage; otherwise this collection does not exist (§8) [Conditional] |
| *(Better Auth internal collections)* | `auth.model.ts` (adapter config only) | Better Auth adapter | Session/account/verification data per the pinned adapter. Names and fields are determined by that adapter version and are **not designed here** (DB-1) [Confirmed boundary] |

Chatbot conversations are **not** a collection: Gemini answers are generated per question by `contact.service.ts` (doc 02 §9.4) and are not persisted unless U-15 later decides otherwise (§8).

## 4. Authentication and User Data

### 4.1 Where each kind of data lives

| Data | Lives in | Written/read by |
|---|---|---|
| Credentials (password hashes), sessions, tokens | Better Auth-managed collections (§3) | Better Auth only. Application code never reads, writes, or duplicates them [Confirmed] |
| Identity basics shown across the app (name, email) | The user record (§5) | Better Auth at sign-up; application reads for display. Email is immutable in the application (doc 01 §5.6) [Confirmed] |
| Application/authorization data: `role`, `status`, `bloodGroup`, `district`, `upazila`, avatar URL | The same user record, as application fields (§4.2) | `auth.service.ts` at registration (defaults), `user.service.ts` for profile/admin operations [Confirmed responsibility; mechanism DB-1] |

### 4.2 Association strategy — one user document, no duplication [Proposed, pending DB-1]

The application does **not** create a second users collection mirroring Better Auth accounts. Instead, the design extends the Better Auth user record with the application fields above (Better Auth's additional-fields mechanism on its user model, configured in `auth.model.ts`). Consequences:

- There is exactly one user document per account; the Better Auth user ID **is** the application user ID. Every other collection's user reference (§6 `requesterId`/`assignedDonorId`, §7 `contributorId`) stores that ID value — valid under either mechanism below.
- Registration writes one document (Better Auth creates core identity; application fields are set server-side in the same flow — role/status can never be client-supplied, doc 01 §5.1).
- Donor search, admin filters, and authorization checks (§9, §12) read fields from this one document; no join or sync job exists.

**Verification gate (DB-1):** confirm against the pinned Better Auth version (with its MongoDB adapter) that (a) additional user fields are supported and how they are configured, (b) the configured collection name for users/sessions/accounts, (c) the user ID type/format, and (d) which timestamp fields the adapter maintains. If (a) is unavailable in the pinned version, the fallback within the same module files is a separate application profile document keyed by the Better Auth user ID (1:1, `user.model.ts`), holding exactly the §5 application fields — references in §§6–7 are unaffected because they store the ID value either way. **Do not implement either variant until DB-1 is answered** (doc 02 D-03).

### 4.3 Role and account-status handling [Confirmed]

- `role`: `admin | donor | volunteer`, exactly one per user. New registrations: `donor`. Only an admin (via `user.service.ts`) promotes donor→volunteer or donor/volunteer→admin; there is no admin self-registration — the first admin is created by manually editing `role` in MongoDB (doc 01 §3.3).
- `status`: `active | blocked`, default `active`. Only admins block/unblock (`user.service.ts`).
- Protected operations load the **current** user document and reject `blocked` accounts (doc 02 §6.5) — status is never trusted from a token claim, so blocking takes effect immediately without waiting for session expiry.

## 5. User Collection Design

**Collection:** `users` (Better Auth-managed; exact configured name per DB-1) · **Model file:** `user.model.ts` (application fields), `auth.model.ts` (adapter wiring)

| Field | TypeScript type | Required | Default | Constraints / notes | Source |
|---|---|---|---|---|---|
| `_id` | `string` | Yes | — (adapter-generated) | Better Auth user ID; format per DB-1. Referenced by value from §§6–7 | [Confirmed boundary] |
| `name` | `string` | Yes | — | Core identity field; non-empty; editable on profile | [Confirmed] |
| `email` | `string` | Yes | — | Unique login identity; **unique index** (§10); never editable in the application (doc 01 §5.6) | [Confirmed] |
| `role` | `'admin' \| 'donor' \| 'volunteer'` | Yes | `'donor'` | Server-set at registration; changed only by admin promotion or manual first-admin bootstrap | [Confirmed] |
| `status` | `'active' \| 'blocked'` | Yes | `'active'` | Server-set at registration; changed only by admin block/unblock | [Confirmed] |
| `bloodGroup` | `'A+'\|'A-'\|'B+'\|'B-'\|'AB+'\|'AB-'\|'O+'\|'O-'` | Yes | — | Exact 8-value enum; required at registration. Donor-search criterion | [Confirmed] |
| `district` | `string` | Yes | — | Bangladesh district selector value; pairing with upazila validation is U-10 (not enforced until decided) | [Confirmed] |
| `upazila` | `string` | Yes | — | Depends on `district` in the UI; pairing validation U-10 | [Confirmed] |
| `avatarUrl` | `string` (nullable) | No | `null` | Hosted ImageBB URL (§9.2 of doc 02); binary never stored. Required-vs-optional at registration is U-08 — field stays nullable until then. Exact adapter field name per DB-1 | [Confirmed feature; Proposed field name] |
| `createdAt` | `Date` | Yes | server time | Server-generated (A-02) | [Confirmed] |
| `updatedAt` | `Date` | Yes | server time | Maintained by the model layer on every update | [Proposed mechanism] |

**Excluded by design:** password/credential fields and session data (Better Auth-owned, §4.1 — never projected into application responses, §13); any client-supplied `role`/`status` at registration (ignored/rejected by the §5-of-doc-02 validation layer).

**Profile edits** update `name`, `avatarUrl`, `district`, `upazila`, `bloodGroup` only; `email` is immutable even in edit mode (doc 01 §5.6). The exact editable set (e.g. avatar replacement) is U-19. A blood-group change simply updates this document — donor search reads current values.

**Relationships:** this collection is the target of `donationRequests.requesterId`, `donationRequests.assignedDonorId`, and `funds.contributorId` (§9).

## 6. Donation Request Collection Design

**Collection:** `donationRequests` · **Model file:** `donation.model.ts` · **Lifecycle:** `pending → inprogress → done | canceled` (doc 01 §7)

| Field | TypeScript type | Required | Default | Constraints / notes | Source |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | driver-generated | Primary key | [Confirmed] |
| `requesterId` | `string` | Yes | — | Ref → `users._id`; taken from the authenticated creator, never client input (BR-09) | [Confirmed] |
| `requesterName` | `string` | Yes | — | Snapshot of creator's name at creation (read-only in form) | [Confirmed] |
| `requesterEmail` | `string` | Yes | — | Snapshot of creator's email at creation; also the contact channel for the request — the requirements define **no phone/contact field**, and none is added without approval (§15) | [Confirmed] |
| `recipientName` | `string` | Yes | — | Form input | [Confirmed] |
| `recipientDistrict` | `string` | Yes | — | Selector value; shown as “recipient location” with upazila (§8.1 of doc 01) | [Confirmed] |
| `recipientUpazila` | `string` | Yes | — | Selector value; pairing validation U-10 | [Confirmed] |
| `hospitalName` | `string` | Yes | — | Form input (donation location) | [Confirmed] |
| `fullAddress` | `string` | Yes | — | Form input (e.g. street line) | [Confirmed] |
| `bloodGroup` | 8-value union (§5) | Yes | — | Exact enum | [Confirmed] |
| `donationDate` | `Date` | Yes | — | Date part of the appointment as a `Date` [Proposed representation]; past-date rejection undecided (U-11) | [Confirmed field; Proposed type] |
| `donationTime` | `string` | Yes | — | Time part kept separate because UI tables show date and time in separate columns; proposed `"HH:mm"` 24-hour text [Proposed representation] | [Confirmed field; Proposed type] |
| `requestMessage` | `string` | Yes | — | Why blood is needed, in detail (free text) | [Confirmed] |
| `status` | `'pending'\|'inprogress'\|'done'\|'canceled'` | Yes | `'pending'` | **Server-forced at creation** — never client input (BR-01); transitions per §11 | [Confirmed] |
| `assignedDonorId` | `string \| null` | No | `null` | Ref → `users._id`; set only by the atomic claim (§11), exactly once | [Confirmed] |
| `assignedDonorName` | `string \| null` | No | `null` | Snapshot at claim time, displayed while `inprogress` (A-05) | [Confirmed] |
| `assignedDonorEmail` | `string \| null` | No | `null` | Snapshot at claim time (A-05); retention after `done`/`canceled` is U-18 | [Confirmed field; retention Unresolved] |
| `createdAt` | `Date` | Yes | server time | Defines “recent” ordering: newest first, max 3 on donor home (BR-10/A-01) | [Confirmed] |
| `updatedAt` | `Date` | Yes | server time | Maintained on every update incl. claim/status transitions | [Proposed mechanism] |

**No other fields.** In particular: no client-chosen `status` at creation, no requester identity from the request body, no compatibility/matching fields (BR-08 forbids invented matching logic), and — repeating the note above — no invented phone/contact field beyond `requesterEmail` snapshots.

**Status semantics:** `pending` → claimed once → `inprogress` → terminal `done`/`canceled`. Terminal documents can never be claimed again (BR-06); deletion (owner/admin, confirmation modal BR-07) removes the document entirely and is not a status.

## 7. Funding and Payment Collection Design

**Collection:** `funds` · **Model file:** `fund.model.ts` · **Provider:** Stripe (doc 02 §9.3)

| Field | TypeScript type | Required | Default | Constraints / notes | Source |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Yes | driver-generated | Primary key | [Confirmed] |
| `contributorId` | `string` | Yes | — | Ref → `users._id` of the logged-in funder (funding page is private) | [Confirmed] |
| `contributorName` | `string` | Yes | — | Display name on the funding table. **Proposed:** snapshot of the account name at payment time; source undecided (U-13) | [Confirmed field; source Unresolved] |
| `amount` | `number` (integer) | Yes | — | Smallest-currency-unit integer as charged/verified by Stripe (§2); backend-determined — never a trusted client amount (FR-01). Minimum/entry mode/currency are U-13 | [Confirmed rule; representation Proposed] |
| `currency` | `string` | Yes | — | Lowercase ISO code as charged (e.g. example `bdt` in §14 is illustrative only until U-13 decides) | [Proposed, pending U-13] |
| `status` | `'pending' \| 'succeeded' \| 'failed'` | Yes | `'pending'` | **Proposed lifecycle:** created `pending` when the backend initiates the Stripe flow; becomes `succeeded` only on backend-verified confirmation (FR-02), else `failed`. Only `succeeded` rows are “funds made” for display/statistics | [Proposed enum, pending D-05] |
| `stripeCheckoutSessionId` | `string \| null` | No | `null` | Set when a Checkout Session is created [if D-05 chooses Checkout]; **sparse unique index** (§10) — the idempotency anchor for initiation | [Proposed, pending D-05] |
| `stripePaymentIntentId` | `string \| null` | No | `null` | Set when Stripe provides it; **sparse unique index** (§10) — guarantees exactly one record per successful payment (FR-03) | [Proposed, pending D-05] |
| `paidAt` | `Date \| null` | No | `null` | Server timestamp of verified success; proposed meaning of “funding date” (U-13) | [Proposed, pending U-13] |
| `createdAt` | `Date` | Yes | server time | Initiation time | [Confirmed] |
| `updatedAt` | `Date` | Yes | server time | Maintained on status transitions | [Proposed mechanism] |

**Lifecycle & idempotency (proposed mechanics under FR-01…FR-04, D-05):** `fund.service.ts` creates the document `pending` (with the Checkout Session ID if applicable) → Stripe confirms via webhook and/or verified return → the service conditionally transitions that same document `pending → succeeded` (setting `stripePaymentIntentId`, `paidAt`) exactly once; duplicate events find the document already `succeeded` (and the sparse-unique payment-intent index rejects a second insert) and change nothing. Failed/abandoned attempts end `failed` and never appear as funds. Funding records are immutable after `succeeded` (no edit/delete exists in the requirements, A-06).

**Never stored:** card numbers, CVC, expiry, bank details, or any raw card payload — Stripe handles all card data; this collection holds only IDs, amount, currency, status, and timestamps [Confirmed].

## 8. Contact Data Design (conditional)

The home page has a contact form (name/contact number shown on the page), but **what gets stored — and whether anything is stored — is undecided (U-14)**, and the form's fields are unspecified in both sources. This section is therefore conditional:

- **If U-14 resolves to “store submissions”:** collection `contactMessages` (model file `contact.model.ts`) with the **proposed** fields below. Every field here needs approval (§15) because the sources do not enumerate a contact form:
  `name: string` (required, proposed) · `email: string` (required, proposed) · `subject: string | null` (optional, proposed) · `message: string` (required, proposed) · `userId: string | null` (optional; set only if the submitter is authenticated — currently unspecified) · `createdAt: Date` (required, server time; no `updatedAt` — submissions are immutable intake).
- **If U-14 resolves to email delivery:** no collection is created and `contact.model.ts` performs no persistence for this feature.
- **Chatbot:** no collection either way (assistant answers are not persisted) unless U-15 decides conversation persistence (doc 02 §9.4).

## 9. Collection Relationships

MongoDB enforces none of these links itself; the service/model layer maintains them (§12). No cascading deletion exists anywhere — the requirements define no user-deletion feature at all, and blocking is a status flag, not a deletion.

| Relationship | Cardinality | Mechanism | Effect of later user changes |
|---|---|---|---|
| Better Auth identity ↔ application profile | 1:1 (same document per §4.2, or keyed profile document under the DB-1 fallback) | Shared user ID value; Better Auth owns identity fields, application services own `role`/`status`/profile fields | Role/status updates apply in place; references elsewhere (IDs) stay valid |
| User → donation requests **created** | 1 : many | `donationRequests.requesterId` + name/email snapshots | Profile rename does not rewrite history: snapshots preserve what was displayed; ownership checks always use `requesterId`, never the snapshot |
| User → donation requests **claimed** | 1 : many, but each request has **at most one** assignee | `assignedDonorId` + name/email snapshots, written only by the atomic claim (§11) | Same snapshot rule. Blocking an assigned donor mid-flight: assignment behaviour is U-18 — this design changes nothing automatically on block (no release/cascade is invented) |
| User → funds | 1 : many | `funds.contributorId` + name snapshot | Funding history survives renames/blocking; only `succeeded` rows count as funds (§7) |
| Contact message → user | 0/1, optional I'd only if authenticated submission is later decided (§8) | `userId` nullable | None specified |

**Deleted users:** no deletion flow exists in the requirements, so no cascade is designed. If a user document were ever removed manually (operations action), referring documents would keep their ID values and snapshots and simply have no live profile to join — another reason snapshots, not joins, carry display data.

## 10. Indexing Strategy

Only indexes serving named queries are created. `_id` is indexed by definition in every collection.

| Collection | Index | Kind | Serves |
|---|---|---|---|
| `users` | `{ email: 1 }` | **Unique** | Login identity uniqueness (E-07); duplicate registration rejection |
| `users` | `{ bloodGroup: 1, district: 1, upazila: 1 }` | Compound | Public donor search (all three criteria submitted together; exact blood-group match A-03). Eligibility narrowing (role/status) per U-07 — compound order follows the submitted criteria |
| `users` | `{ status: 1 }` | Ordinary | Admin all-users filter `active`/`blocked` (+ pagination sort by `createdAt`) |
| `users` | `{ role: 1 }` | Ordinary | Statistics counts by role and any role-restricted donor-search eligibility (U-07/U-12) |
| `donationRequests` | `{ status: 1, createdAt: -1 }` | Compound | Public pending list (`status:"pending"`, newest first); dashboard status filters paginated/sorted the same way |
| `donationRequests` | `{ requesterId: 1, createdAt: -1 }` | Compound | Donor “my requests” (filtered/sorted) and the max-3 recent-requests query (BR-10) |
| `donationRequests` | `{ assignedDonorId: 1 }` | Ordinary, **sparse** (only claimed requests carry the field value) | Assigned-donor lookups (service-side assigned-donor checks; admin views). Sparse because most documents are unclaimed |
| `funds` | `{ stripeCheckoutSessionId: 1 }` | **Unique, sparse** | Idempotent initiation/lookup by Checkout Session (FR-03) |
| `funds` | `{ stripePaymentIntentId: 1 }` | **Unique, sparse** | Exactly one record per successful Stripe payment (FR-02/FR-03) |
| `funds` | `{ contributorId: 1, createdAt: -1 }` | Compound | A funder's own funding history, newest first |
| `funds` | `{ status: 1, createdAt: -1 }` | Compound | Funding table of successful funds; statistics aggregation over `succeeded` rows only |
| `contactMessages` | `{ createdAt: -1 }` | Ordinary | Newest-first intake listing — **only if the collection is created (§8)** |

**Deliberately not indexed:** donation-request `bloodGroup`/`recipientDistrict`/`recipientUpazila` — no requirement filters donation requests by them (dashboard filters are by `status`; “recipient location” is a display label, doc 01 §8.1); `donationDate` — no query sorts/filters by it (recency is by `createdAt`); `users.name` — no name search exists. Add indexes only when a query (§15 decisions) actually needs them.

## 11. Atomic Donation Assignment

**Rule (BR-02):** exactly one donor can ever claim a request. The claim must be one conditional update whose filter requires the status to still be `pending` (doc 01 §8.2, doc 02 §8.2).

**Why read-then-update is unsafe:** if the service first reads the request, sees `pending`, and later writes `inprogress` + assignee, two concurrent confirmations can both pass the read (both donors’ requests interleave before either writes). Both then “succeed”, producing two assignees or silently overwriting the first — a lost update. Checking-then-writing in application code cannot close that window; only making the check part of the write itself can.

**Required operation** (in `donation.model.ts`, after `donation.service.ts` has verified authentication, active status, and role permission): a single conditional update matching **both** the request ID **and** `status: "pending"`, setting the new status and assignee in the same operation. Illustrative shape only (not application code):

```text
findOneAndUpdate / updateOne:
  filter: { _id: <requestId>, status: "pending" }
  update: { $set: { status: "inprogress",
                    assignedDonorId: <caller user id>,
                    assignedDonorName: <caller name snapshot>,
                    assignedDonorEmail: <caller email snapshot>,
                    updatedAt: <server time> } }
```

- **Exactly one document matched** → the claim succeeded.
- **Zero matched** (already claimed, already terminal, or concurrent loser) → the service returns **HTTP 409 Conflict** and nothing was changed (E-01/E-02).

MongoDB executes the match-and-write atomically per document, so the database itself arbitrates concurrent claims: the first writer flips the status, and every concurrent writer’s filter stops matching. The same conditional shape (ID + expected current status) is required for the assigned-donor `inprogress → done|canceled` transitions (BR-03).

## 12. Data Validation and Integrity

Validation is layered; each layer does only its own job:

1. **API boundary (Zod, doc 02 §5):** shapes, types, enums (`bloodGroup`, statuses, roles), email format — validated before any service runs. Server-owned fields (`status` at creation, requester/assignee identity, amounts, timestamps) are never accepted from the client.
2. **Service layer:** authorization that documents cannot express — caller is the authenticated current user; account `active`; role permitted; ownership (`requesterId` match for donor edit/delete; any-request for admin; none for volunteer); assigned-donor-only transitions (BR-03/BR-04/BR-05).
3. **Model layer:** collection operations only (§2). Enums are re-checked by the TypeScript literal-union types in the model files so invalid values cannot reach the driver from typed code.
4. **Storage-level hardening [Proposed, optional]:** MongoDB `$jsonSchema` validators mirroring required fields/enums per collection, as defence-in-depth if a bug ever bypasses the service layer. Recommended for `donationRequests` (status enum + required creation fields) and `funds` (status enum, integer amount); deliberately **not** proposed for the Better Auth-managed `users` document, whose shape the adapter owns. Decide per collection at implementation; nothing here depends on it.

**Integrity rules:** references (§9) are maintained by the services that create the documents (creator/contributor/assignee always comes from the authenticated current user, never the body); snapshots make historical display independent of later profile edits; funds are immutable once `succeeded` (§7); blocked status blocks protected operations at the service layer, not by deleting or rewriting related documents (§9).

## 13. Security and Performance

- **Server-side access only.** Every query runs in the Express backend through `config/db.ts`; the browser (and Better Auth client) never holds database credentials or talks to MongoDB (doc 02 §11).
- **Connection & credentials.** The URI comes from `config/env.ts` validation and `.env` (never committed); production uses the provider's TLS-protected URI with a least-privilege database user. No credential is logged or returned.
- **Projection of sensitive fields.** Application queries against `users` project only application/display fields; credential/session collections (§3) are never queried by application code, and user payloads exclude any such material (doc 02 §6.1). Funding payloads expose IDs/status/amount only — never card data (none is stored, §7).
- **Bounded reads.** Every list query (donor search, dashboards, funding table, public pending list) is paginated/filtered through the §10 indexes with a service-enforced maximum page size (exact size U-16) — the design assumes no unbounded `find()` over a whole collection.
- **Efficient patterns.** Single conditional update for claims (§11) instead of read-modify-write; compound indexes matched to filter+sort pairs (§10); statistics as `countDocuments`/aggregation over indexed fields rather than loading documents; snapshots (§9) instead of per-row joins to `users`.
- **Atomicity where it matters:** claim and status transitions (§11) and funding confirmation (§7) are conditional single-document updates — no multi-document transactions are introduced, because no requirement needs one.

## 14. Example Documents

*Illustrative values only. ObjectIds and the placeholder user ID are invented for readability; the user-ID format itself is DB-1.*

**User** (`users`, registration defaults applied):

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

**Donation request — freshly created** (`donationRequests`, `pending`, unassigned):

```json
{
  "_id": "ObjectId('694a1b2c3d4e5f60718293a4')",
  "requesterId": "<better-auth-user-id>",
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

**Same request after a successful claim** (`inprogress`; only the marked fields changed, atomically per §11):

```json
{
  "status": "inprogress",
  "assignedDonorId": "<better-auth-user-id-of-claiming-donor>",
  "assignedDonorName": "Ayesha Rahman",
  "assignedDonorEmail": "ayesha@example.com",
  "updatedAt": "2026-12-18T08:05:00.000Z"
}
```

**Funding — initiated, then verified** (`funds`):

```json
{
  "_id": "ObjectId('694a1b2c3d4e5f60718293b1')",
  "contributorId": "<better-auth-user-id>",
  "contributorName": "Ayesha Rahman",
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

```json
{
  "status": "succeeded",
  "stripePaymentIntentId": "pi_example",
  "paidAt": "2026-12-18T10:01:00.000Z",
  "updatedAt": "2026-12-18T10:01:00.000Z"
}
```

**Contact message — only if §8 storage is approved** (`contactMessages`, proposed fields):

```json
{
  "_id": "ObjectId('694a1b2c3d4e5f60718293c9')",
  "name": "Rahim Uddin",
  "email": "rahim@example.com",
  "subject": null,
  "message": "How do I register as a donor?",
  "userId": null,
  "createdAt": "2026-12-18T11:00:00.000Z"
}
```

## 15. Open Questions and Assumptions

### Assumptions taken in this design [Proposed — please confirm]

| ID | Assumption | Why / alternative |
|---|---|---|
| DB-A1 | One `users` document per account: Better Auth user extended with application fields; no separate application users collection (§4.2) | Avoids duplicated identity data (per task constraint). Fallback if the pinned adapter cannot do this: 1:1 profile document keyed by the same ID — references unchanged |
| DB-A2 | User references (`requesterId`, `assignedDonorId`, `contributorId`) store the Better Auth user ID **as a string** | Better Auth IDs are adapter-defined (DB-1); if they turn out to be ObjectIds, only these fields' types change |
| DB-A3 | `donationDate: Date` + `donationTime: "HH:mm"` string (§6) | UI shows date/time separately. Alternative: one combined datetime — display splits it back out |
| DB-A4 | `funds.status` lifecycle `pending → succeeded \| failed`, records created at initiation (§7) | Satisfies FR-01…FR-03 under either D-05 mechanic. Alternative: insert only on verified success (then `pending` rows never exist and failure tracking is lost) |
| DB-A5 | Money as integer smallest-unit `amount` + `currency` (§2, §7) | Prevents float rounding. Display converts back |
| DB-A6 | Optional `$jsonSchema` validators as hardening (§12.4) | Defence-in-depth only; Zod + typed model layer remain primary |

### Open questions to confirm before implementation

| ID | Question | Source / blocks |
|---|---|---|
| **DB-1** (= doc 02 D-03) | Pinned Better Auth + MongoDB adapter: additional user fields supported/configured how? Collection names for user/session/account? User ID type? Timestamps maintained by adapter? | §4 mechanism, §5 field names, all user references' types |
| **DB-2** (= doc 02 D-05 + U-13) | Stripe mechanics (Checkout Session vs PaymentIntent; webhook vs return verification) and funding details: currency, amount entry/minimum, contributor-name source, “funding date” = `paidAt`? Reconcile the §7 proposed status/ID fields with the chosen mechanic | `fund` collection final shape |
| DB-3 (U-14) | Contact form: stored or emailed? If stored, approve §8 proposed fields (incl. optional `subject`, authenticated `userId`) or supply the real field list | Whether `contactMessages` exists |
| DB-4 (U-15) | Chatbot: any conversation persistence? (Design assumes none) | Possible future collection — none proposed now |
| DB-5 (U-07) | Donor-search eligibility: `donor`-role only? `active` only? All three criteria mandatory? Exact blood-group match (A-03) confirmed? | §10 search index/filter shape |
| DB-6 (U-12) | Statistics definitions: “total donors” = all users or `donor` role? “Total funding” = sum of `amount` over `succeeded`, or count? | Statistics queries (§1) |
| DB-7 (U-08/U-19) | Avatar required at registration? Formats/size limits? Replaceable on profile edit (→ `avatarUrl` updates)? | §5 `avatarUrl` constraints |
| DB-8 (U-10/U-11/U-17) | District↔upazila pairing validation? Past donation dates allowed? Geo data delivery format (frontend dataset, §1) | §5/§6 constraints |
| DB-9 (U-16) | Pagination page size (and enforced maximum, §13)? | All list queries |
| DB-10 (U-18) | Blocking a currently-assigned donor: assignment retained? Assigned-donor snapshots retained after `done`/`canceled`? (Design currently retains snapshots, changes nothing on block) | §6/§9 lifecycle |
| DB-11 | Is a requester **phone/contact field** wanted on donation requests? (Design: **no** — only `requesterEmail` snapshot, per the confirmed field list) | §6 field list |

*End of database design. Confirmed shapes (§§5–7), the atomic claim (§11), and the indexing strategy (§10) are fixed subject to the DB-1 verification; everything tagged [Proposed] or listed above needs your explicit confirmation before implementation begins.*
