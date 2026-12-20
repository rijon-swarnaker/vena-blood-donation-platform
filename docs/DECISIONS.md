# Technical Decisions Log — Blood Donation Application

**Status:** Living log — append-only history of technical decisions
**Started:** 19 December 2026
**Companion documents:** `docs/01-requirements.md` … `docs/09-implementation-guide.md`, assignment PDF (`resources/Assignment-10_CAT_0002.pdf`). Workspace check at creation: `blood-donation-client/` and `blood-donation-server/` exist but are empty — no application configuration exists yet, so nothing here contradicts written code.

---

## 1. Purpose

This log records **why** the stack, architecture, business rules, and integrations are the way docs 01–09 say they are — so a future change (by a human or by OpenCode) can distinguish a settled decision from an open question, and never silently reopen settled ground. Docs 01–09 remain the governing specifications; this log is their decision index. If this log and a governing document disagree, the governing document wins and the log is corrected (with a superseding entry, §6).

**Recording rules:**

1. Every material technical choice gets one entry in the format of §6, appended — never edited in place to rewrite history.
2. Changing a decision means a new entry marked **Supersedes** the old ID; the old entry’s status becomes `Superseded` and stays readable.
3. `Proposed` means **not yet approved** — code must not treat proposals as settled (see §7).
4. The governing documents (01–09) are updated in the same change that accepts a decision here.

## 2. Confirmed Technology Decisions

All rows **Accepted**, sourced from doc 01 §1.2 unless noted. “Why” is the recorded rationale, kept to one line.

| ID | Technology | Why |
|---|---|---|
| TECH-01 | Next.js (App Router) + TypeScript | PDF-required frontend; App Router layouts fit public pages + sidebar dashboard; TS end-to-end |
| TECH-02 | Tailwind CSS + shadcn/ui | PDF allowed shadcn/ui; token-driven styling + owned primitives give one consistent UI (doc 05) |
| TECH-03 | Better Auth (MongoDB adapter) | PDF-required auth; owns registration/login/sessions + credential storage so app code never handles passwords (doc 02 §6) |
| TECH-04 | Express.js + TypeScript, modular pattern | PDF-required backend; five feature modules with identical layering (doc 02 §§4–5) |
| TECH-05 | MongoDB official Node.js driver (no Mongoose/ORM) | Confirmed choice over an ORM; model files own queries; no extra abstraction layer (doc 03 §2) |
| TECH-06 | JWT verification for Express APIs + role-based authorization | PDF §10 requires JWT-verified private APIs; token *mechanics* remain gated by INT-01 |
| TECH-07 | Zod validation (frontend UX + authoritative backend) | Confirmed; one schema language both sides, backend copy wins (doc 02 §5) |
| TECH-08 | Stripe payments | Confirmed over SSLCommerz (doc 01 C-04); verification-first funding rules in §5 |
| TECH-09 | Gemini API chatbot | Confirmed AI provider; backend-proxied, general-information only (§5) |
| TECH-10 | ImageBB avatar uploads | PDF-required avatar hosting; backend-mediated so the key stays server-side (§5) |
| TECH-11 | Motion animations | Confirmed (PDF optional task made standard, doc 01 C-06); purposeful, reduced-motion-safe only (doc 05 §12) |
| TECH-12 | Vercel deployment | **Accepted by project-owner instruction for this log (19 Dec 2026)** — resolves the “hosting TBD” placeholders in doc 02 §11 / doc 07 Phase 14. *Caveat recorded, not hidden:* how the long-lived Express server, MongoDB connections, and the raw-body Stripe webhook run on Vercel must be verified in Phase 14 (see §7, FUT-01); this decision selects the platform, it does not pre-decide that runtime shape |

## 3. Architecture Decisions

| ID | Decision (Accepted) | Reason / source |
|---|---|---|
| ARCH-01 | Exact backend tree of doc 02 §4.1 (five modules × route/controller/service/model, `config/`, `middlewares/`, `utils/`, `routes/index.ts`, `types/index.d.ts`) — no added/renamed folders or files | Owner-mandated structure; every feature locates identically (doc 02 §4.3) |
| ARCH-02 | Request lifecycle `Route → Middleware → Controller → Service → Model/Database → Response`; controllers adapt HTTP, services own rules, models own MongoDB; errors exit via `globalErrorHandler.ts`, successes via `sendResponse.ts` | Separation keeps authorization/validation testable in one place each (doc 02 §4.2) |
| ARCH-03 | Frontend talks to the backend only through `lib/api.ts` (doc 02 §10.8); pages/components never call providers or the database directly; Better Auth handler is mounted on the backend (`auth.route.ts`) | One seam for credentials, envelopes, and error mapping (doc 06 §§2–4) |
| ARCH-04 | Auth split: Better Auth owns identity/sessions; Express (`auth.middleware.ts`) independently verifies the JWT credential, loads the **current** user record, then `role.middleware.ts` + service ownership/blocked checks authorize (doc 02 §6.5) | Server-side enforcement; stale token claims can never confer role/status |
| ARCH-05 | One MongoDB database; Better Auth adapter data + `users`, `donationRequests`, `funds`, conditional `contactMessages`; statistics computed on read; geo data is a frontend dataset, not a collection (doc 03 §§1–3) | No duplicated identity store, no drifting counters, no invented collections |

*Note:* frontend/backend folder structures are Accepted as documented (doc 02 §§4.1/10.2). Literal API paths/envelope field names (`/api/v1`, `success/message/data`) remain **[Proposed]** API-1…API-8 in doc 06 §16 until confirmed — structure is settled, those spellings are not.

## 4. Business Rule Decisions

All **Accepted** (doc 01; PDF §2.1 volunteer line superseded by detail §4.3 per doc 01 C-01).

| ID | Rule | Reason / source |
|---|---|---|
| BIZ-01 | New users receive role `donor` and status `active`, set server-side | PDF registration defaults, exact value per doc 01 C-03 |
| BIZ-02 | First admin is assigned manually by editing `role` in MongoDB; no admin registration | PDF bootstrap + doc 01 §3.3; prevents privilege self-minting |
| BIZ-03 | Blocked users cannot access protected functionality (backend-enforced, current record) | Doc 01 §5.4–§5.5, doc 02 §6.5; valid credential does not override a block |
| BIZ-04 | Volunteers only view/filter all requests and update donation status; no create/edit/delete, no user management | PDF §4.3 detail wins over §2.1 summary (C-01) |
| BIZ-05 | Only one donor can successfully confirm a pending request | Single-assignment product rule (BR-02) |
| BIZ-06 | Confirmation is one atomic conditional MongoDB update matching `_id` + `status:"pending"` | Database arbitrates concurrency; read-then-write is provably unsafe (doc 03 §11) |
| BIZ-07 | Unavailable/already-claimed requests return HTTP `409 Conflict`, changing nothing | Confirmed contract (BR-02/BR-06); the only pre-confirmed status code (A-07) |

## 5. Integration Decisions

Split of duties for each integration is **Accepted**; mechanisms marked ❓ are **unverified — do not implement against assumptions**.

| ID | Integration | Accepted | Unresolved ❓ (verify before coding that part) |
|---|---|---|---|
| INT-01 | Better Auth + Express JWT | Better Auth owns registration/login/sessions via its MongoDB adapter; Express verifies credentials and loads the current user per request (ARCH-04) | **Mechanics (D-01/DB-1):** does the pinned version issue Express-verifiable JWTs? Signing/key material + verification path, transport (header vs cookie), browser storage, expiry/refresh/logout, adapter collection names, user-ID type, additional-fields support, timestamp handling. No token shape is assumed anywhere in docs 01–09 |
| INT-02 | Stripe funding | Backend-created sessions; amounts backend-determined (FR-01); `succeeded` only on signature-verified Stripe events via the raw-body webhook; idempotent processing (FR-02/FR-03); no card data stored (doc 03 §7, doc 06 §8) | **Mechanics (D-05/DB-2 + U-13):** Checkout Session vs PaymentIntent elements; webhook vs return-URL verification; currency, amount entry/minimum, contributor-name source, “funding date” definition. Doc 06 §8’s Checkout-shaped flow is **[Proposed]** until decided |
| INT-03 | Gemini chatbot | Backend-proxied from `contact.service.ts` only; key server-side; general information (eligibility/preparation/process/aftercare) with diagnosis/personal-advice refusal + professional referral (AI-01…AI-04) | **Access/shape (U-15):** public vs authenticated, placement (widget proposed), persistence (none assumed), language, real rate limits. Endpoint caps in doc 06 §10.1 are **[Proposed]** (API-7) |
| INT-04 | ImageBB avatars | Backend-mediated uploads (`auth.service.ts` at registration, `user.service.ts` on profile); only the hosted URL (`avatarUrl`) is stored; key server-side (doc 02 §9.2) | **Product values (U-08/U-19):** avatar required-vs-optional, format/size limits, failure behaviour, replace-on-profile-edit extent. Endpoint paths in doc 06 §§5.2/6.3 are **[Proposed]** (API-5) |

## 6. Decision Record Format

Append new entries with **all** fields below. IDs are sequential per series already in use (`TECH-`, `ARCH-`, `BIZ-`, `INT-`, `FUT-`), continuing the numbering — never reuse an ID.

```text
### <ID> — <Title>
- Status: Proposed | Accepted | Rejected | Superseded (by <ID>)
- Date: YYYY-MM-DD
- Context:     <the situation/question that forced a choice, with doc references>
- Decision:    <what was chosen — or, while Proposed, what is recommended and why it is not yet settled>
- Reason:      <the decisive argument(s); rejected alternatives in one line each>
- Consequences: <what this now requires, forbids, or makes testable; affected docs/phases>
```

**Status meanings:** `Proposed` = awaiting approval, code must not depend on it · `Accepted` = settled, implement as-is · `Rejected` = considered and refused (kept so it is not re-proposed blindly) · `Superseded` = replaced by a newer entry (link it both ways).

**Worked example (style only):**

```text
### FUT-01 — Vercel backend runtime shape
- Status: Proposed
- Date: 2026-12-19
- Context: TECH-12 selects Vercel, but docs 02/07 assumed a long-lived Express process.
- Decision: Verify during Phase 14 whether the Express app runs acceptably in Vercel’s
  serverless model (connection reuse, raw-body webhook, cold starts) before Accepted.
- Reason: Platform choice does not by itself prove the runtime shape fits the architecture.
- Consequences: Phase 14 gate; if it fails, a new entry supersedes or qualifies TECH-12.
```

## 7. Future Decisions

Open items requiring verification or approval, in the order they block work (full text: doc 06 §16, doc 03 §15). Nothing below is treated as decided anywhere in docs 01–09.

| ID | Open decision | Blocks |
|---|---|---|
| FUT-01 | Vercel runtime shape for the Express backend (see TECH-12 caveat + worked example) | Phase 14 deployment design |
| FUT-02 | Better Auth/JWT mechanics + adapter details (INT-01; D-01/DB-1) | Phase 4 auth coding; all protected-API credential handling |
| FUT-03 | Stripe mechanic + funding product values (INT-02; D-05/DB-2, U-13) | Phase 10 final shapes |
| FUT-04 | Volunteer status transitions; admin create/claim/details rights; volunteer details/claim; self-claim; edit/delete-by-status (U-02…U-06) | Donation permission edges (§§7.4–7.8 of doc 06) |
| FUT-05 | Donor-search semantics: mandatory criteria, eligible accounts (U-07) | Phase 6 acceptance |
| FUT-06 | Statistics definitions behind `GET /stats` (U-12) | Phase 9 acceptance |
| FUT-07 | Contact storage vs email delivery + real field set (U-14) | §9 of doc 06 existence/shape |
| FUT-08 | Chatbot access/placement/persistence/limits (U-15) | Phase 11 exposure model |
| FUT-09 | Avatar required/limits + profile editable set (U-08/U-19) | Registration/profile validation |
| FUT-10 | Geo pairing + past-date validation + geo data delivery format (U-10/U-11/U-17) | Selectors and request validation |
| FUT-11 | Confirm doc 06 API-1…API-8 conventions (base path, envelope spellings, pagination defaults/bounds, status-code table, endpoint paths, rate caps) | All implementation against doc 06 |
| FUT-12 | Pagination page size confirmation (U-16; doc 06 proposes 10 / max 50) | List endpoints |
| FUT-13 | Blocking an assigned donor; snapshot retention at terminal states (U-18) | Lifecycle edge behaviour |
| FUT-14 | Test tooling adoption (doc 08 §1 proposals: Vitest/Supertest/Playwright etc.) — none installed or assumed | Phase 13 automation |
| FUT-15 | Literal frontend page paths for U-01 items (proposed in doc 02 §10.4) | Routing/navigation finalisation |

*End of log. To change any Accepted decision above: add a new entry (`Supersedes` the old ID), update the governing documents, and only then change code (doc 09 §3 step 10).*
