# 02 — System Architecture

**Project:** Blood Donation Application
**Document status:** Architecture baseline — no application code is defined by this document
**Date:** 18 December 2026
**Companion documents:** Requirements in `docs/01-requirements.md` (doc 01). Literal API endpoints, database field-level schemas, and hosting choices belong to follow-up design documents; this document fixes the system structure, layering, module responsibilities, cross-cutting flows, and integration contracts those documents must conform to.

## How to read this document

- The backend structure in §4.1 is the **only** backend architecture for this project. It is mandatory and exact: no folder or file may be added, removed, renamed, or reorganized.
- Rules traced to the confirmed sources are stated as decisions. Anything the sources do not settle is **not** silently assumed: it appears in the open-decision register in §13 with an ID (`D-xx` for architecture decisions, `U-xx` for requirements-register items inherited from doc 01).
- §10 defines the frontend architecture and folder structure for `blood-donation-client/`. Segment names for pages whose literal paths were unresolved in doc 01 (U-01) are proposed in §10.4 and must be confirmed before implementation; renaming a segment there does not affect the backend.

---

## 1. Purpose and principles

This document describes how the Blood Donation Application is structured so that the confirmed requirements (doc 01) can be built, tested, and deployed without ambiguity at the architectural level.

**Architectural principles**

1. **Modular backend, one responsibility per file.** Each feature domain is a module with the same four files — route, controller, service, model — so any feature can be located, tested, and changed without touching unrelated code (§4).
2. **Server-side enforcement.** Every role, ownership, and account-status rule is enforced by the Express backend. Frontend hiding of buttons or routes is presentation only, never the enforcement mechanism (doc 01 §5.4, constraint A-04).
3. **Thin controller layer, business logic in the service layer.** Controllers adapt HTTP; services own business rules; model files own MongoDB access. No layer reaches past its neighbour (§4.2).
4. **Validate at the boundary, authorize on the server.** Zod validates input shape at the route boundary (§5); authentication, roles, blocked status, and ownership are checked server-side on every protected operation (§6–§8).
5. **Never trust the client.** Client-supplied amounts, statuses, requester identities, roles, and assigned donors are never accepted as authoritative (doc 01 FR-01, BR-01, BR-09).
6. **Secrets stay on the server.** Database, Stripe, Gemini, ImageBB, and token-signing credentials exist only in backend environment variables (§11).
7. **No invented behaviour.** Features, fields, folders, files, and transitions not present in doc 01 or §4.1 are out of scope or logged as open decisions (§13).

---

## 2. Confirmed technology stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend framework | Next.js (App Router) | §10 |
| Frontend language | TypeScript | Throughout, client and server |
| Styling / UI | Tailwind CSS, shadcn/ui | — |
| Animation | Motion | Purposeful animation only (doc 01 §6.10) |
| Backend runtime | Node.js + Express.js | TypeScript, modular structure (§4) |
| Database | MongoDB via the official MongoDB Node.js driver | No ORM; model files own collection access (§9.1) |
| Validation | Zod | Backend request validation (§5); frontend form validation reuses Zod but the backend copy is authoritative |
| Authentication | Better Auth (registration, login, sessions) + JWT verification on Express APIs + role-based authorization | Integration contract and verification gate in §6 |
| Profile images | ImageBB | §9.2 |
| Payments | Stripe | §9.3 |
| AI chatbot | Gemini API (backend-proxied) | §9.4 |

---

## 3. Overall system architecture

### 3.1 Components

- **Browser** — renders the Next.js application; holds no backend secrets.
- **Next.js frontend** — public pages, role-shaped dashboard, forms, chatbot UI. Talks to the Express backend for all application data and to the Better Auth HTTP handler (mounted on the backend, §6.2) for authentication.
- **Express backend** — the only trusted application server, organized into the five modules in §4.1. It authenticates requests, authorizes by role/status/ownership, validates input, applies business rules, and is the only component that talks to MongoDB, Stripe, Gemini, and ImageBB.
- **MongoDB** — system of record: Better Auth auth/session data (via its MongoDB adapter), application user data, donation requests, funding records, and contact submissions if storage is confirmed (U-14).
- **External providers** — ImageBB (avatar hosting), Stripe (payments), Gemini (chatbot answers). None is called with a browser-exposed secret.

### 3.2 Diagram — overall system

```mermaid
flowchart TD
    Browser["Browser"]
    Next["Next.js frontend<br/>App Router · TypeScript · Tailwind · shadcn/ui · Motion"]
    Express["Express backend (TypeScript)<br/>auth · user · donation · fund · contact modules"]
    DB[("MongoDB<br/>official Node.js driver")]
    BA["Better Auth instance<br/>in backend, MongoDB adapter"]
    Stripe["Stripe"]
    Gemini["Gemini API"]
    ImageBB["ImageBB"]

    Browser --> Next
    Next -->|"application data + credential<br/>(protected APIs)"| Express
    Express --> DB
    Express --> BA
    BA --> DB
    Express -->|"payment initiation and verification (fund module)"| Stripe
    Express -->|"chatbot questions, key server-side (contact module)"| Gemini
    Express -->|"avatar uploads (auth and user modules)"| ImageBB
```

Every external provider is reached only from inside its owning module's service file (§9); the browser never calls Stripe, Gemini, or ImageBB with a secret-bearing key.

---

## 4. Backend architecture

### 4.1 Mandatory folder structure (exact — the only backend architecture)

```text
blood-donation-server/
│
├── src/
│   ├── app.ts
│   ├── server.ts
│   │
│   ├── config/
│   │   ├── db.ts
│   │   └── env.ts
│   │
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.route.ts
│   │   │   └── auth.model.ts
│   │   │
│   │   ├── user/
│   │   │   ├── user.controller.ts
│   │   │   ├── user.service.ts
│   │   │   ├── user.route.ts
│   │   │   └── user.model.ts
│   │   │
│   │   ├── donation/
│   │   │   ├── donation.controller.ts
│   │   │   ├── donation.service.ts
│   │   │   ├── donation.route.ts
│   │   │   └── donation.model.ts
│   │   │
│   │   ├── fund/
│   │   │   ├── fund.controller.ts
│   │   │   ├── fund.service.ts
│   │   │   ├── fund.route.ts
│   │   │   └── fund.model.ts
│   │   │
│   │   └── contact/
│   │       ├── contact.controller.ts
│   │       ├── contact.service.ts
│   │       ├── contact.route.ts
│   │       └── contact.model.ts
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.ts
│   │   ├── role.middleware.ts
│   │   ├── validateRequest.ts
│   │   └── globalErrorHandler.ts
│   │
│   ├── utils/
│   │   ├── catchAsync.ts
│   │   ├── sendResponse.ts
│   │   └── AppError.ts
│   │
│   ├── routes/
│   │   └── index.ts
│   │
│   └── types/
│       └── index.d.ts
│
├── .env
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

### 4.2 Request lifecycle

Every API request follows the same path:

```text
Route → Middleware → Controller → Service → Model/Database → Response
```

- **Route** (`*.route.ts`) declares the endpoint and attaches its middleware chain in fixed order: authentication (`auth.middleware.ts`) → role restriction (`role.middleware.ts`) → input validation (`validateRequest.ts`) → controller. Public routes skip the first two steps; the rest of the chain is unchanged. Authentication always precedes validation, and validation never substitutes for authorization.
- **Middleware** (`src/middlewares/`) handles cross-cutting concerns only: credential verification, role allow-lists, Zod validation, and centralized error formatting (§4.4).
- **Controller** (`*.controller.ts`) is a thin HTTP adapter: it reads the validated request data and the authenticated user, calls one service function, and returns the outcome through `sendResponse.ts`. No business rules, no database access.
- **Service** (`*.service.ts`) contains all business logic for its module: ownership checks, blocked-status checks, lifecycle transitions, external-provider calls (Stripe, Gemini, ImageBB — §9), and statistics assembly. Services signal expected failures by throwing `AppError.ts` values; they never format HTTP responses.
- **Model/Database** (`*.model.ts`) owns MongoDB collection access for its module: document types and that module's data operations against the connection provided by `config/db.ts`. Model files contain no HTTP or authorization logic.
- **Response** leaves through `sendResponse.ts` (success) or `globalErrorHandler.ts` (error). Literal endpoint paths and response envelope shapes are fixed by the API design document, not this one.

```mermaid
flowchart TD
    Req["Incoming HTTP request"]
    Route["*.route.ts<br/>endpoint + middleware chain"]
    AuthMW["auth.middleware.ts<br/>verify credential, load current user"]
    RoleMW["role.middleware.ts<br/>role allow-list"]
    ValMW["validateRequest.ts<br/>Zod parse body / query / params"]
    Ctrl["*.controller.ts<br/>HTTP adapter only"]
    Svc["*.service.ts<br/>business rules + provider calls"]
    Model["*.model.ts<br/>MongoDB collection access"]
    DB[("MongoDB via config/db.ts")]
    Resp["sendResponse.ts (success)"]
    Err["globalErrorHandler.ts<br/>AppError / ZodError / unexpected"]

    Req --> Route --> AuthMW --> RoleMW --> ValMW --> Ctrl --> Svc --> Model --> DB
    DB --> Model --> Svc --> Ctrl --> Resp
    AuthMW -.->|reject| Err
    RoleMW -.->|reject| Err
    ValMW -.->|ZodError| Err
    Svc -.->|AppError| Err
    Ctrl -.->|next error| Err
```

Async handlers are wrapped with `catchAsync.ts` so rejections reach `globalErrorHandler.ts` instead of crashing the request (§4.4).

### 4.3 File-by-file responsibilities

**Entry points**

| File | Responsibility |
|---|---|
| `src/app.ts` | Assembles the Express application: JSON body parsing, CORS from environment configuration, mounts the aggregated router from `routes/index.ts`, registers `globalErrorHandler.ts` last. Contains no business logic and does not start listening. One architectural exception: the Stripe confirmation route in the fund module needs the raw request body to verify Stripe's signature, so raw-body handling for that route is arranged here before JSON parsing consumes the body — the exact mechanism belongs to the API/payment design (§9.3). |
| `src/server.ts` | Process bootstrap only: load and validate configuration through `config/env.ts`, connect to MongoDB through `config/db.ts`, then start the HTTP listener. Startup failure (missing/invalid env, unreachable database) aborts loudly without printing secrets. Keeping `app.ts` listen-free lets the assembled app be exercised without binding a port. |

**Configuration** (`src/config/`)

| File | Responsibility |
|---|---|
| `config/env.ts` | The single read point for all environment variables: MongoDB URI, Better Auth/JWT settings, Stripe keys, Gemini API key, ImageBB key, allowed frontend origin(s), and port. It validates presence and shape of every required variable at startup (fail fast, before the listener opens) and exports typed values, so no other file reads `process.env` directly. It provides no default values for secrets. |
| `config/db.ts` | The MongoDB connection, using the official Node.js driver. It creates the client from the URI supplied by `config/env.ts`, connects once at startup (called from `server.ts`), and exposes the database/collection accessor that every `*.model.ts` file uses. It also owns graceful shutdown. Model files never construct their own connections. |

**Modules** (`src/modules/`) — each module is a vertical slice with the same four files: `*.route.ts` (endpoints, middleware chain, and that module's Zod schemas — §5), `*.controller.ts` (HTTP adapter), `*.service.ts` (business logic and external-provider calls), `*.model.ts` (collection access and stored-document types).

| Module | Owns | Explicitly does not own |
|---|---|---|
| `auth` | Better Auth instance configuration and MongoDB-adapter wiring in `auth.model.ts` (allocation note below); registration/login/session use-cases through Better Auth in `auth.service.ts`; enforcement of new-account defaults (role `donor`, status `active` — doc 01 §5.1) at the user-creation boundary; the registration-time ImageBB avatar upload in `auth.service.ts` (§9.2) | Donation, funding, or profile rules; any credential storage of its own — Better Auth owns credentials through its adapter |
| `user` | Own-profile view/update (email immutable, enforced in `user.service.ts` — doc 01 §5.6) including profile-time ImageBB avatar handling (§9.2); public donor search (doc 01 §6.4); admin user management: list/filter by status, block/unblock, promote donor→volunteer and donor-or-volunteer→admin (doc 01 §6.6); dashboard-statistics assembly for the admin/volunteer cards, reading through the donation and fund model files | Authentication itself; donation lifecycle rules |
| `donation` | Donation-request create/read/update/delete for owner and admin scopes; status filtering; the public pending-only list; request details; the Donate-modal claim with atomic single-donor assignment (§8.2); assigned-donor `done`/`canceled` transitions; the recent-requests query (own requests, newest first, max 3 — doc 01 BR-10/A-01) | User management; payments |
| `fund` | Funding initiation and verification against Stripe inside `fund.service.ts`; idempotent funding-record creation after backend-verified success (§9.3); funding list and total reads | Donation requests; any client-asserted payment success |
| `contact` | Contact-form intake from the home page (doc 01 §6.1) through `contact.route.ts` / `contact.controller.ts` / `contact.service.ts`, persisting through `contact.model.ts` if storage is confirmed (U-14); and the Gemini chatbot endpoint — its route in `contact.route.ts`, HTTP handling in `contact.controller.ts`, and the Gemini call with its safety instructions in `contact.service.ts` (§9.4) | Donation or funding logic; medical diagnosis or personal advice of any kind |

> **Allocation note (Better Auth instance).** The structure in §4.1 contains no standalone auth-configuration file, and none may be added. Better Auth instance creation (MongoDB adapter + database wiring) therefore lives in `auth.model.ts`, because that file already owns auth-side database access; `auth.service.ts` consumes the instance for sign-up/sign-in operations and `auth.route.ts` mounts its HTTP handler.

**Cross-cutting files**

| File | Responsibility |
|---|---|
| `middlewares/auth.middleware.ts` | Authentication gate for protected routes: verifies the credential per the §6.3 contract, loads the **current** user record so role and blocked status are never trusted from a stale token claim, rejects blocked accounts from protected functionality (§6.5), attaches the user to the request (typed via `types/index.d.ts`), and rejects unauthenticated requests. |
| `middlewares/role.middleware.ts` | Role-based authorization: a factory taking the roles permitted for a route and rejecting any other current role. Runs after `auth.middleware.ts`. Ownership is operation-specific and is enforced in the service layer (§6.5). |
| `middlewares/validateRequest.ts` | The one shared validation middleware: applies a module-supplied Zod schema (§5) to body/query/params, replaces request data with the parsed output, and forwards failures as `ZodError` to the global handler. |
| `middlewares/globalErrorHandler.ts` | Centralized error handling: the single place converting `AppError` values, `ZodError`s, and unexpected errors into the API's error response. Production responses never leak stack traces; errors are logged server-side without secrets or credentials. Registered last in `app.ts`. |
| `utils/catchAsync.ts` | Wraps async route handlers so rejections are forwarded to `next(error)` and land in `globalErrorHandler.ts` instead of crashing the process. |
| `utils/sendResponse.ts` | Standard API responses: the uniform success-response helper every controller uses (envelope shape fixed by the API design document). |
| `utils/AppError.ts` | Operational error type carrying an HTTP status code. Services throw it for expected failures (e.g. 409 on claim conflict, §8.2); `globalErrorHandler.ts` formats it. |
| `routes/index.ts` | Aggregates the five module routers and exposes the single router that `app.ts` mounts. |
| `types/index.d.ts` | Shared type declarations inside the existing structure: the Express `Request` augmentation carrying the authenticated user attached by `auth.middleware.ts`, plus ambient shared types. Module-specific request and document types live in their own module files (§5). |

**Repository root**

| File | Responsibility |
|---|---|
| `.env` | Local secrets only. Never committed (see `.gitignore`). |
| `.env.example` | Every variable name the server requires, with placeholder values — no real credentials. `config/env.ts` validates against this contract at startup. |
| `.gitignore` | Excludes `.env`, dependencies, and build output from version control. |
| `package.json` | Dependencies (confirmed stack only) and run scripts. |
| `tsconfig.json` | TypeScript compiler settings (strict mode expected). |
| `README.md` | Project name, purpose, live URL, key features, npm packages used (doc 01 §6.11) — written during implementation, listed here because the structure includes it. |

### 4.4 Cross-cutting mechanics, summarized

- **MongoDB connection — `config/db.ts`.** One driver client per process, connected at startup, shared by all model files (§9.1).
- **Environment validation — `config/env.ts`.** Every required variable is checked before the server accepts traffic; misconfiguration is a startup failure, never a runtime surprise (§11).
- **Authentication — `auth.middleware.ts`.** Credential verification plus current-user loading on every protected route (§6).
- **Authorization — `role.middleware.ts`.** Per-route role allow-lists against the current role (§6.5, §7).
- **Validation — `validateRequest.ts`.** One shared Zod middleware fed by per-module schemas (§5).
- **Errors — `globalErrorHandler.ts` + `AppError.ts` + `catchAsync.ts`.** Services throw `AppError` for expected failures; `catchAsync.ts` forwards async rejections; the global handler formats everything uniformly. Controllers never build ad-hoc error responses.
- **Responses — `sendResponse.ts`.** Every success, from every controller, leaves through the same helper.

---

## 5. Validation architecture

- **Tool:** Zod, applied on the backend exclusively through the shared `middlewares/validateRequest.ts`. The frontend also validates with Zod for user experience, but the backend schemas are authoritative — client validation is never trusted.
- **Where schemas live:** there are no separate validation files in this architecture. Each module defines its Zod schemas **inside its existing `*.route.ts` file**, beside the endpoint they guard, and passes the schema to `validateRequest(schema)` in that route's middleware chain. This keeps “which input does this endpoint accept” readable in one place and makes the §4.2 lifecycle literal: `Route → validateRequest → Controller`.
- **Where types live:** request-input types are inferred from the schemas (`z.infer`) and used in the same module's controller/service signatures; stored-document types live in the module's `*.model.ts`; only genuinely cross-module ambient types (such as the authenticated-user request augmentation) live in `types/index.d.ts`. Validation types describe *requests*; model types describe *stored documents* — the service maps one to the other and adds server-owned fields (requester identity, forced `pending` status, timestamps).
- **What validation covers** (shape only — never authorization): required fields and types, email format, enum membership for blood group (`A+ A- B+ B- AB+ AB- O+ O-`), donation-status and account-status filter values, role values on admin operations, and query shapes for search/filter/pagination. Cross-field rules such as password/confirm-password matching are expressed as schema refinements where the field reaches the backend. Rules whose *values* are unresolved in doc 01 are not invented here: district↔upazila pairing (U-10), past donation dates (U-11), and password policy specifics (U-09) stay out of the schemas until decided.
- **Server-owned fields are not client input.** The create-donation-request schema must not accept a client-chosen status (BR-01) or requester identity (BR-09): the service sets `status: "pending"` and takes requester name/email from the authenticated user. How unknown extra fields are treated (stripped vs rejected) is fixed by the API design document and applied uniformly by `validateRequest.ts`.
- **Failure behaviour:** a failed parse forwards `ZodError` to `globalErrorHandler.ts`, producing the API's standard validation-error response. Invalid input never reaches the controller or service.

---

## 6. Authentication and authorization

### 6.1 Components and their split of duties

| Component | Duty |
|---|---|
| Better Auth (instance in backend, configured in `auth.model.ts`) | Registration, login, credential verification, session persistence via its MongoDB adapter. Password hashing and storage are delegated to Better Auth — application code never stores, logs, or compares passwords itself. |
| `auth.middleware.ts` (JWT verification) | Protects application APIs: verifies the credential on every protected request (§6.3) and loads the current user. |
| `role.middleware.ts` + service-layer checks | Restricts endpoints by current role, then enforces blocked status and ownership per operation (§6.5). |

There is no email verification, password reset, or social login (doc 01 §12) — the architecture provides no endpoints or flows for them.

### 6.2 Registration and login flows

**Registration** (frontend form → backend): name, email, avatar (uploaded to ImageBB by `auth.service.ts`, §9.2), blood group, district, upazila, password, confirm password (doc 01 §5.1). The frontend validates with Zod (including password-match); the request reaches the Better Auth sign-up handler mounted by `auth.route.ts` and orchestrated by `auth.service.ts`. Duplicate-email rejection is an accountable outcome (doc 01 E-07). On success the account exists with role `donor` and status `active` — server-enforced defaults, never client-supplied. Whether the avatar is mandatory, and its format/size limits, are U-08.

**Login:** email + password against Better Auth; on success the user is routed to the single `/dashboard` route, whose content varies by role (doc 01 §5.2). Login and registration pages cross-link.

**Session persistence:** a logged-in user reloading or deep-linking any private route must stay logged in (doc 01 §5.3, AC-03). This is a property of the chosen token/session contract (D-01, §6.4) plus frontend session restoration (§10) — the architecture requires it, and the D-01 verification must confirm the pinned Better Auth version supports it before the auth module is signed off.

**First admin bootstrap:** there is no admin-registration flow. The first admin is created by manually editing a user's role directly in MongoDB (doc 01 §3.3, AC-19). No code path mints an admin except the admin-only promotion operation (§7).

### 6.3 The token contract Express requires

Whatever issuing mechanism D-01 confirms, `auth.middleware.ts` requires a credential with these verifiable properties:

1. **Issued by the configured Better Auth setup** for a successfully authenticated user — never minted by application code with ad-hoc secrets.
2. **Signature-verifiable by Express alone** using configuration from `config/env.ts` (a shared secret or a public key, per the confirmed mechanism). Forged or tampered tokens must be rejectable without trusting the client.
3. **Claims sufficient to identify the user** (subject = user identity) **with an expiry**; expired tokens are rejected.
4. **Transport defined** (e.g. an `Authorization: Bearer …` header or a cookie the browser sends to the backend) — chosen under D-01, then applied uniformly by the frontend API layer (§10) and `auth.middleware.ts`.
5. **Token claims are never the source of truth for role or status.** After verification the middleware loads the current user record by subject. A token issued before an admin blocked or promoted the user must not keep conferring the old privileges (doc 01 §5.4).

### 6.4 Mandatory integration verification gate (decision D-01)

> ⚠️ **Do not implement against assumed Better Auth JWT behaviour.** Before the auth module is coded, verify against the documentation of the *pinned* Better Auth version and record the answers in the follow-up auth/API design:
>
> - Does the pinned version provide a JWT capability that issues tokens a separate Express process can verify? Through what endpoint or plugin?
> - Signing algorithm and key material: shared secret vs asymmetric key pair; how Express obtains the verification key (env secret vs published public key) and how rotation is handled.
> - Token lifetime/expiry, refresh behaviour, and logout semantics (revocation vs natural expiry).
> - Claims emitted (subject, expiry, issued-at) and the header or cookie name verifiers expect.
> - Whether the browser→Express credential can ride the same cookie Better Auth sets (cross-origin implications for CORS, §11), or whether an explicit token exchange is needed.
>
> If the pinned version cannot issue Express-verifiable JWTs, the fallback is **not** to invent a parallel auth system: pinning a capable version vs changing the JWT requirement is a stakeholder decision (§13). The diagrams in §6.6 show the *required* properties, not an assumed mechanism.

### 6.5 Authorization enforcement order (per protected request)

1. `auth.middleware.ts` — credential present and verifiable; **current** user record loaded and attached. Failure → unauthenticated response.
2. Blocked-account gate — a user whose current status is `blocked` has **no access to protected functionality**, even with an otherwise valid credential: protected operations verify current account status in addition to authentication and role (doc 01 §5.4). This covers, among others, creating donation requests and claiming them (BR-05).
3. `role.middleware.ts` — the user's current role is in the route's allow-list. Failure → forbidden response.
4. `validateRequest.ts` — input shape valid (§5).
5. Service layer — operation-specific ownership rules against the current user record: donors manage only their own requests; admins any user's; volunteers neither (§7). Failure → forbidden response.
6. Model/database — the operation executes (for claims, atomically per §8.2).

### 6.6 Diagram — authentication and authorization

```mermaid
sequenceDiagram
    participant U as Browser (Next.js)
    participant BA as Better Auth (backend)
    participant MW as auth.middleware + role.middleware
    participant Svc as Service layer
    participant DB as MongoDB

    Note over U,DB: Registration / login (public)
    U->>BA: sign-up or sign-in (credentials, profile fields)
    BA->>DB: verify / create account via MongoDB adapter
    Note over BA: new account defaults: role=donor, status=active
    BA-->>U: session / credential issued per D-01 contract

    Note over U,DB: Protected API request
    U->>MW: request + credential (transport per D-01)
    MW->>MW: verify signature + expiry (config/env.ts)
    MW->>DB: load current user by token subject
    DB-->>MW: current role + status
    MW->>MW: blocked? reject : role allow-list check
    MW->>Svc: authenticated, authorized request proceeds
    Svc->>Svc: ownership checks
    Svc->>DB: operation (via model file)
    DB-->>U: response (sendResponse / globalErrorHandler)
```

---

## 7. User roles and permissions

Exactly three roles exist — `donor`, `volunteer`, `admin` — one per user at a time (doc 01 §3). The matrix below restates doc 01 §3–§4 (which prevailed over the PDF's template copy, conflicts C-01/C-03); cells marked ❓ are unresolved in the sources and must **not** be implemented by guesswork (§13). Every ✓/⚠ cell additionally requires an `active` (non-blocked) account (§6.5).

| Capability | Donor | Volunteer | Admin |
|---|---|---|---|
| Manage own profile (email immutable) | ✓ active | ✓ active | ✓ active |
| Create donation request | ✓ active only | — | ❓ U-03 |
| View own requests; filter by status | ✓ | — | ✓ via all-requests |
| View **all** requests; filter by status | — | ✓ | ✓ |
| Edit / delete a donation request | own only | — | any user's |
| Claim a pending request (Donate modal) | ✓ active only, sole claimant | ❓ U-04 | ❓ U-03 |
| Mark assigned `inprogress` → `done` / `canceled` | assigned donor only | ❓ transitions U-02 | ❓ U-03 |
| Update donation status (status-only scope) | only via assigned-donor transitions | ✓ (transitions U-02) | ✓ |
| Search donors | ✓ public | ✓ public | ✓ public |
| Give fund (Stripe); view funding records | ✓ active | ✓ active | ✓ active |
| View dashboard statistics | — (welcome + recent requests instead) | ✓ | ✓ |
| Manage users: block/unblock, promote to volunteer/admin | — | — | ✓ |
| Open donation-request details page | ✓ | ❓ U-04 | ❓ U-03 |

**Role narratives**

- **Admin** — manages all users (filter `active`/`blocked`, block/unblock, promote donor→volunteer, donor-or-volunteer→admin); manages all donation requests with donor-equivalent capabilities across all users; views dashboard statistics (totals per U-12 definitions, unfixed). Whether admin may also *create* own requests or *claim* via Donate is U-03 — the routes exist in the structure; the service-level rule waits for that decision.
- **Donor** — owns profile; creates requests (active only); views/edits/deletes own requests (deletion behind a confirmation modal); confirms (claims) pending requests; as assigned donor, completes/cancels; searches donors; funds via Stripe and views funding records.
- **Volunteer** — view all requests, filter by status, update donation status **only**. Cannot create, edit, or delete requests, cannot manage users, cannot reach admin pages. The backend rejects volunteer create/edit/delete and all user-management attempts, not merely hides the UI. Which from→to status transitions the volunteer status-only right covers is U-02.
- **Guest** — home, public pending-requests list, and donor search only; opening a private details page redirects to login (doc 01 §3.4).

---

## 8. Donation business logic

### 8.1 Lifecycle

Allowed statuses: `pending | inprogress | done | canceled` (doc 01 §7).

```mermaid
stateDiagram-v2
    [*] --> pending: Donor creates request (status forced server-side)
    pending --> inprogress: Eligible donor confirms (single atomic claim)
    inprogress --> done: Assigned donor marks done
    inprogress --> canceled: Assigned donor marks canceled
    done --> [*]
    canceled --> [*]
```

| # | Transition | Rule |
|---|---|---|
| T-1 | — → `pending` | Active donor creates; requester identity taken from the authenticated user; no client status accepted (BR-01, BR-09). |
| T-2 | `pending` → `inprogress` | Authenticated active donor confirms via Donate modal; **single atomic claim** (§8.2). Losers receive HTTP 409. |
| T-3/T-4 | `inprogress` → `done` / `canceled` | Assigned donor only (BR-03); terminal states never re-enter the lifecycle (BR-06). |

Volunteer/admin status updates exist (doc 01 §4.3) but their exact transition sets are **U-02/U-03** — this architecture does not extend T-2/T-3/T-4 to any other actor until decided. No transition returns a request to `pending`; no re-assignment exists. Deletion (owner/admin, confirmation modal BR-07) removes the record and is not a status transition. Eligibility by status for edit/delete is U-06; requester claiming their own request is U-05 — neither is assumed.

### 8.2 Atomic single-donor assignment (BR-02 — mandatory)

The claim is a **single conditional MongoDB update** in `donation.model.ts`, invoked by `donation.service.ts` after authentication, blocked-status, and role checks:

| Aspect | Contract |
|---|---|
| Match filter | Request ID **and** `status: "pending"` — both conditions in the same filter |
| Update | Set status to `inprogress` and record the assigned donor (identity + name/email snapshot per doc 01 A-05, needed for inprogress-row display) in the **same** operation |
| Success | Exactly one document matched/modified → claim succeeded |
| Conflict | Zero matched → HTTP **409 Conflict**; no partial write, no second assignee, ever |
| Concurrency | The database arbitrates: two simultaneous confirms produce exactly one success and one 409 (doc 01 E-01). No read-then-write, no application-level locking |

Server-side validation and authorization are mandatory around the claim: the service verifies the caller is authenticated, active (not blocked), and role-permitted per §7, and only then executes the conditional update. The same conditional-update pattern (match on ID + expected current status) is the required shape for the assigned-donor `done`/`canceled` transitions.

### 8.3 Diagram — donation confirmation flow

```mermaid
sequenceDiagram
    participant D as Donor (browser)
    participant API as Express donation module
    participant DB as MongoDB

    D->>API: Confirm claim (Donate modal)
    API->>API: auth + role + active-status check (blocked → reject)
    API->>DB: conditional update<br/>filter: id AND status = "pending"<br/>set: status="inprogress", assigned donor = caller
    alt One document matched
        DB-->>API: modified = 1
        API-->>D: 200 — request is inprogress, assigned to caller
    else No match (already claimed / terminal / concurrent loser)
        DB-->>API: modified = 0
        API-->>D: 409 Conflict — no assignment changed
    end
```

### 8.4 Other donation rules carried into the architecture

- Donors manage (dashboard view, edit, delete) **only their own** requests; admins all requests; volunteers have no edit/delete rights at all (BR-04) — enforced in `donation.service.ts`, not the UI.
- Blocked users cannot create or claim (BR-05); the backend rejects them from protected functionality generally (§6.5).
- Recent-requests (donor dashboard home) = the donor's own requests, newest first, max 3, section hidden when zero (BR-10, A-01).
- Blood-group compatibility/medical matching logic is **not** a software rule (BR-08); donor search (§7, U-07 semantics) is the only matching mechanism.

---

## 9. Database and external providers

All provider calls happen inside the owning module's service file. No new folders or files are introduced for any integration.

### 9.1 MongoDB through `config/db.ts`

- **Connection:** `config/db.ts` owns the single official-driver client, created from the `config/env.ts` URI and connected at startup from `server.ts`. Every `*.model.ts` file works against the accessor it exposes; there are no per-module connections and no ORM.
- **Data responsibilities by module:** auth (Better Auth adapter-owned auth/session data), user (profile fields, role, status), donation (requests incl. lifecycle status and assigned donor), fund (funding records), contact (submissions if U-14 resolves to storage).
- **Open structural decision (D-03):** how application user data (role, status, blood group, district, upazila, avatar) relates to Better Auth's adapter-managed user record — extended fields on the Better Auth user vs a separate application user record linked by identity. This must be verified against the pinned Better Auth adapter's capabilities; collection *names* are whatever the adapter/configuration produces and are **not** invented here. Field-level schemas and indexes belong to the database design follow-up.
- **Index-level requirements the schema design must satisfy** (architecture constraints, not a schema): unique login email (E-07); the claim filter on donation status (§8.2); newest-first ordering support for recent requests; a unique idempotency key per successful Stripe payment in funding records (§9.3, FR-03).
- **Timestamps** (`createdAt`, funding date) are server-generated at the moment of the event (A-02); client clocks are never trusted.

### 9.2 ImageBB — inside the auth and user modules

- **Where it lives:** the registration-time avatar upload is performed by `auth.service.ts`; profile-time avatar handling (if avatar replacement is confirmed, U-19) is performed by `user.service.ts`. Both call ImageBB **from the backend**, so the ImageBB API key stays in server environment variables (§11) and the browser never holds a provider key.
- **What is stored:** the hosted image URL on the user record. Image binaries are not stored in MongoDB.
- **Open (U-08):** avatar required-vs-optional at registration, accepted formats/size limits, and failure behaviour when an upload fails (E-16). The architecture fixes the owning files; these product values wait for that decision.

### 9.3 Stripe — inside the fund module

- **Where it lives:** entirely in the `fund` module — routes in `fund.route.ts`, HTTP handling in `fund.controller.ts`, and Stripe initiation/verification plus record creation in `fund.service.ts` with persistence through `fund.model.ts`, following §4.2.
- **Security contract (non-negotiable, doc 01 FR-01…FR-04):**
  1. The charged amount is determined/verified by the backend — a client-submitted amount is never trusted as the charge amount.
  2. A funding record is marked successful **only after backend-verified confirmation** from Stripe. A success-looking client redirect is not proof.
  3. Confirmation processing is **idempotent**: duplicate submissions/callbacks for one successful payment create exactly one funding record, keyed on the payment.
  4. Stripe secrets (including the webhook-signing secret, if webhooks are chosen) live only in backend env (§11).
- **Open decision (D-05):** checkout mechanics — Checkout Session vs PaymentIntent elements, and webhook vs return-URL verification — constrained by the contract above, plus U-13 details (currency, amount entry/minimum, contributor-name source, funding-date definition). Webhook processing requires raw-body signature verification (§4.3, `app.ts` note).

### 9.4 Gemini API chatbot — inside the contact module

- **Where it lives:** the chatbot endpoint uses the existing contact module files — route in `contact.route.ts`, HTTP handling in `contact.controller.ts`, and the Gemini call (including its safety instructions) in `contact.service.ts`. The contact module is the architecture's visitor-communication surface (contact form plus chatbot), so no new module, folder, or file is needed. `contact.model.ts` plays no part in chat answers unless conversation persistence is later decided (U-15).
- **Confidentiality:** the browser never calls Gemini and never sees its key (AI-03); every question is proxied by `contact.service.ts` with the key from server env.
- **Behavioural contract:** answers general information on eligibility, preparation, procedure, and aftercare (AI-04 scope); never diagnoses (AI-01); responses/surfaces direct users to healthcare professionals for personal advice (AI-02). No booking, reminders, matching, or personal-eligibility determinations.
- **Open (U-15):** public vs authenticated access, placement (widget vs page), conversation persistence, language(s), rate/abuse limits.

### 9.5 Better Auth persistence

Better Auth persists its auth/session data through its MongoDB adapter into the same database reached via `config/db.ts` (§9.1; D-03 for the user-record relationship). Application modules never read or write credential material directly; the auth module accesses auth data only through the Better Auth instance it configures in `auth.model.ts`.

### 9.6 Integration summary

| Provider | Called from (existing files only) | Secret location | Failure principle |
|---|---|---|---|
| MongoDB | `*.model.ts` files via `config/db.ts` | Server env (DB URI, validated by `config/env.ts`) | Startup fails fast if unreachable; requests never fall back to client data |
| Better Auth | `auth` module (`auth.model.ts` instance, `auth.service.ts` use-cases) | Server env (per D-01) | Auth failures are explicit errors, never silent downgrades |
| ImageBB | `auth.service.ts`; `user.service.ts` for profile avatars | Server env | Upload failure behaviour per U-08/E-16 once decided |
| Stripe | `fund.service.ts` only | Server env | No funding record without backend-verified success; idempotent confirmation |
| Gemini | `contact.service.ts` only | Server env | Chatbot failure shows an unavailable state in the UI; core donation features unaffected |

---

## 10. Frontend architecture and frontend-to-backend communication

The frontend is a Next.js (App Router) application in `blood-donation-client/`: TypeScript throughout, Tailwind CSS + shadcn/ui for UI, Motion for purposeful animation. Its component folders mirror the backend module names (auth, user, donation, fund, contact) so any feature can be traced screen → API call → backend module.

### 10.1 Rendering and composition principles

- **App Router first.** Pages are route segments under `src/app/` (§10.2); nested layouts compose shared chrome (public navbar/footer, dashboard sidebar) without remounting.
- **Server Components by default.** Pages and display components that only read data are Server Components. `"use client"` is reserved for interactive islands: forms, modals (Donate, delete-confirm), filters, tables with row actions, the navbar dropdown, and the chatbot widget.
- **No extra state/data libraries.** The confirmed stack contains no global-store or query-cache package, and none is added. Server data is fetched through the single API layer (§10.8) and refetched after mutations; the only global client state is the session (§10.6), held by the provider in `src/providers/`.
- **Standard route states.** `loading.tsx`, `error.tsx`, and `not-found.tsx` at the app root (and inside `dashboard/` where a segment needs its own) provide the loading/error/empty presentation every surface requires (doc 01 §6.10), so suspense/error handling is never reinvented per page.

### 10.2 Frontend folder structure

```text
blood-donation-client/
│
├── public/                          static assets (logo, images)
│
├── src/
│   ├── app/
│   │   ├── layout.tsx               root layout: providers + public chrome
│   │   ├── page.tsx                 home page (/)
│   │   ├── globals.css              Tailwind entry + theme tokens
│   │   ├── loading.tsx
│   │   ├── error.tsx
│   │   ├── not-found.tsx
│   │   │
│   │   ├── login/
│   │   │   └── page.tsx             login page (proposed path, U-01)
│   │   ├── register/
│   │   │   └── page.tsx             registration page (proposed path, U-01)
│   │   ├── donation-requests/
│   │   │   ├── page.tsx             public pending-requests list (proposed, U-01)
│   │   │   └── [id]/
│   │   │       └── page.tsx         private request details + Donate modal (proposed, U-01)
│   │   ├── search-donors/
│   │   │   └── page.tsx             public donor search (proposed path, U-01)
│   │   ├── funding/
│   │   │   └── page.tsx             private funding page (proposed path, U-01)
│   │   │
│   │   └── dashboard/
│   │       ├── layout.tsx           sidebar shell (role navigation, no top navbar)
│   │       ├── page.tsx             role-shaped dashboard home (/dashboard)
│   │       ├── profile/
│   │   │   └── page.tsx             own profile, all roles (/dashboard/profile)
│   │       ├── my-donation-requests/
│   │   │   ├── page.tsx             donor's own requests (/dashboard/my-donation-requests)
│   │   │   └── [id]/
│   │   │       └── edit/
│   │   │           └── page.tsx     edit request (proposed path, U-01)
│   │   ├── create-donation-request/
│   │   │   └── page.tsx             create request (/dashboard/create-donation-request)
│   │   ├── all-users/
│   │   │   └── page.tsx             admin user management (/dashboard/all-users)
│   │   └── all-blood-donation-request/
│   │       └── page.tsx             all requests, admin + volunteer (/dashboard/all-blood-donation-request)
│   │
│   ├── components/
│   │   ├── ui/                      shadcn/ui primitives (button, table, modal, …)
│   │   ├── layout/                  Navbar, Footer, DashboardSidebar, mobile navigation
│   │   ├── shared/                  SectionHeading, StatusBadge, loading/empty/error states
│   │   ├── auth/                    LoginForm, RegisterForm (incl. avatar field)
│   │   ├── user/                    ProfileForm, DonorSearchForm, UsersTable + row actions
│   │   ├── donation/                RequestTable, RequestCard, CreateRequestForm,
│   │   │                            EditRequestForm, DonateModal, DeleteConfirmModal, StatusFilter
│   │   ├── fund/                    FundingTable, GiveFundButton
│   │   └── contact/                 ContactForm, ChatbotWidget
│   │
│   ├── lib/
│   │   ├── api.ts                   single API layer for every backend call (§10.8)
│   │   ├── auth.ts                  Better Auth client wrapper (§10.6, per D-01)
│   │   ├── constants.ts             enum mirrors: blood groups, statuses, roles
│   │   ├── geo-data.ts              district/upazila dataset for selectors (delivery: U-17)
│   │   └── utils.ts                 shared client helpers (incl. class-name merging)
│   │
│   ├── hooks/
│   │   └── use-current-user.ts      current user + role + status from session (§10.6)
│   │
│   ├── providers/
│   │   └── app-providers.tsx        session context provider wrapping the app
│   │
│   └── types/
│       └── index.ts                 shared frontend types mirroring API contracts
│
├── .env.local                       local public env values only (never committed)
├── .env.example                     required NEXT_PUBLIC_* names with placeholders
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
└── README.md
```

> The dashboard page paths (`/dashboard`, `/dashboard/profile`, `/dashboard/my-donation-requests`, `/dashboard/create-donation-request`, `/dashboard/all-users`, `/dashboard/all-blood-donation-request`) are named in the PDF. Segment names marked “proposed, U-01” are this architecture's proposal for the paths doc 01 left unresolved; confirm or rename them before implementation (they change nothing on the backend).

### 10.3 Frontend folder/file responsibilities

| Folder / file | Responsibility |
|---|---|
| `public/` | Static assets served as-is (logo, favicon, illustrations). No logic. |
| `src/app/layout.tsx` | Root layout: wraps the app in `providers/app-providers.tsx`, imports `globals.css`, renders the public chrome (navbar + footer from `components/layout/`) around public pages. |
| `src/app/page.tsx` | Home page (`/`): hero with Join-as-Donor / Search-Donors buttons, featured section, contact section, footer content (doc 01 §6.1). |
| `src/app/globals.css` | Tailwind entry point and theme tokens (colours, fonts, spacing) shared by every page — the single place the visual identity is defined. |
| `src/app/loading.tsx` / `error.tsx` / `not-found.tsx` | App-wide loading fallback, error boundary, and 404 page (§10.1). |
| `src/app/login/`, `src/app/register/` | Thin page shells rendering `components/auth/LoginForm` / `RegisterForm` (§10.7); they cross-link to each other. |
| `src/app/donation-requests/` | Public pending-only list page (`RequestCard` grid/table); `[id]/page.tsx` is the **private** details page hosting `DonateModal` — unauthenticated visitors are redirected to login (§10.4). |
| `src/app/search-donors/` | Public search page: `DonorSearchForm`, results rendered only after submission, empty state on no match (E-08). |
| `src/app/funding/` | Private funding page: `FundingTable` + `GiveFundButton` (starts the backend Stripe flow, §9.3). |
| `src/app/dashboard/layout.tsx` | Dashboard shell: `DashboardSidebar` instead of a top navbar, responsive (collapsing on mobile), role-based entries (§10.5). |
| `src/app/dashboard/page.tsx` | The single role-shaped home: donor → welcome + ≤3 recent own requests; volunteer/admin → welcome + statistic cards (doc 01 §6.5–§6.7). |
| `src/app/dashboard/profile/`, `my-donation-requests/`, `create-donation-request/`, `all-users/`, `all-blood-donation-request/` | One thin page per dashboard route in §10.4, each delegating to its feature components under `components/user|donation/`. The edit page (`my-donation-requests/[id]/edit/`) renders `EditRequestForm`. |
| `src/components/ui/` | shadcn/ui primitives. The design-system base every other component composes; feature code does not edit these files directly, it wraps them. |
| `src/components/layout/` | Site-wide chrome: `Navbar` (pre/post-login variants, avatar dropdown), `Footer`, `DashboardSidebar` + mobile navigation. |
| `src/components/shared/` | Cross-feature building blocks: section headings, status badges (donation/account status), and the standard loading-skeleton / empty-state / error-state components used by every data surface. |
| `src/components/auth/` | `LoginForm`, `RegisterForm` (their selectors, password-match check, avatar file field — §10.7). |
| `src/components/user/` | `ProfileForm` (locked by default, Edit → editable → Save, email always read-only), `DonorSearchForm` + results, admin `UsersTable` with block/unblock/promote actions. |
| `src/components/donation/` | `RequestCard`, `RequestTable` (donor/admin/volunteer variants by props from the page), `CreateRequestForm`, `EditRequestForm`, `DonateModal` (read-only donor name/email + Confirm), `DeleteConfirmModal`, `StatusFilter`. The volunteer variant exposes status update only — presentation mirrors backend rules (§7). |
| `src/components/fund/` | `FundingTable` (contributor, amount, date) and `GiveFundButton`, which asks the backend to start Stripe and follows its redirect/return flow — never handling card data or secrets itself (§9.3). |
| `src/components/contact/` | Home-page `ContactForm` and the `ChatbotWidget` (general-info Q&A surface; talks only to the backend contact module endpoint, §9.4). |
| `src/lib/api.ts` | **The only place that calls the backend.** Base URL from env, credential attachment per D-01, JSON handling, and central mapping of failures (§10.8). Pages and components never call `fetch` directly. |
| `src/lib/auth.ts` | Better Auth client instance used by the session layer (§10.6); its exact configuration follows the D-01 verification (§6.4). |
| `src/lib/constants.ts` | Frontend mirrors of the confirmed enums (8 blood groups, 4 donation statuses, 3 roles, 2 account statuses) so selectors/badges never hard-code strings ad hoc. The backend remains authoritative (§5). |
| `src/lib/geo-data.ts` | District/upazila dataset feeding every cascading selector. Its delivery format/source snapshot is U-17 — this file is where that decision lands, and nowhere else. |
| `src/lib/utils.ts` | Small shared client helpers (class-name merging for shadcn/ui, formatting helpers). No secrets, no API calls. |
| `src/hooks/use-current-user.ts` | Reads the session provider: current user, **current** role and account status — drives navbar/sidebar rendering and route guards (§10.6). |
| `src/providers/app-providers.tsx` | Client provider boundary: session context available to every page; keeps Server Components server-side. |
| `src/types/index.ts` | Shared frontend types mirroring API contracts (user, donation request, funding record, contact/chat payloads) — tied to API responses, never to backend internals. |
| Root files | `.env.local` holds only public `NEXT_PUBLIC_*` values (backend base URL etc.) and is git-ignored; `.env.example` lists their names. `next.config.ts`, `package.json`, `tsconfig.json` are the standard Next.js/TypeScript configuration; `README.md` carries the submission contents (doc 01 §6.11). Frontend env never contains a secret — Stripe/Gemini/ImageBB/DB keys exist only on the backend (§11). |

### 10.4 Routing and access

Access classes: **Public** = no login · **Private** = login required · **Role** = login + specific role(s). Frontend guards are UX only; the backend re-enforces every rule (§7, AC-20).

| Route | Access | Renders |
|---|---|---|
| `/` | Public | Home page |
| `/login`, `/register` | Public | `LoginForm` / `RegisterForm` (proposed paths, U-01) |
| `/donation-requests` | Public | Pending-only request list |
| `/donation-requests/[id]` | **Private** | Request details + Donate modal; guests → login (proposed path, U-01) |
| `/search-donors` | Public | Donor search (proposed path, U-01) |
| `/funding` | **Private** | Funding table + Give Fund (proposed path, U-01) |
| `/dashboard` | Private, role-shaped | Donor/volunteer/admin home by current role |
| `/dashboard/profile` | Private, all roles | Own profile |
| `/dashboard/donor/my-donation-requests` | Private — donor | Own requests, status filter |
| `/dashboard/donor/create-donation-request` | Private — donor (active) | Create-request form |
| `/dashboard/my-donation-requests/[id]/edit` | Private — owner donor / admin | Edit request form (proposed path, U-01) |
| `/dashboard/admin/all-users` | Private — admin | User management |
| `/dashboard/admin/all-blood-donation-request` | `/dashboard/volunteer/all-blood-donation-request` | Private — admin, volunteer | All requests; volunteer = status-only |

### 10.5 Layouts, navigation, components, and states

- **Two chrome shapes.** Public pages use the root layout (navbar + footer); everything under `dashboard/` uses the sidebar layout with **no top navbar**, fully responsive (sidebar collapses to a mobile menu), per doc 01 §11.2.
- **Role-based navigation.** The home navbar switches links pre/post login (donation requests, login ↔ funding + avatar dropdown with Dashboard/Logout). The dashboard sidebar renders, from the user's **current** role: donor → home, my requests, create request, profile; admin → home, all users, all requests, profile; volunteer → home, all requests, profile. Blocked users see no protected navigation — and any protected call they attempt is rejected by the backend regardless (§6.5).
- **Design system.** `components/ui/` (shadcn/ui) + Tailwind tokens in `globals.css` define one button style, consistent heading style, balanced spacing, and equal-size cards (doc 01 §6.10). Motion (in `shared/` and feature components) animates page/modal transitions purposefully and respects accessible interaction. Colour contrast follows doc 01 §6.10.
- **States everywhere.** Loading skeletons (`loading.tsx` / `shared/`), empty states (zero-requests donor home hides the recent section entirely; no-match search shows an empty state, E-06/E-08), and error states from the API layer's mapped failures (§10.8) cover every data surface.

### 10.6 Session handling

`lib/auth.ts` holds the Better Auth client (configuration per D-01, §6.4); `providers/app-providers.tsx` exposes the session to the whole app, and `hooks/use-current-user.ts` is the one read path pages use for the current user, role, and status. The session is restored on load and on direct URL entry, so reloading or deep-linking any private route keeps the user logged in without a login redirect (AC-03, E-12). On expiry/logout, private content unmounts and the user is sent to login (E-13). Sidebar/navbar rendering derives from this current session state; enforcement never relies on it (§7).

### 10.7 Forms and validation (frontend)

Each feature form (`LoginForm`, `RegisterForm`, `ProfileForm`, `CreateRequestForm`, `EditRequestForm`, `ContactForm`, search/filter forms) defines its Zod schema **in its own component file** — mirroring the backend's colocated rule (§5) — for immediate feedback (password-match, required fields, blood-group/district/upazila selectors with cascading geo data from `lib/geo-data.ts`). Server-owned values render read-only and are never submitted as truth: requester name/email on create, donor name/email in the Donate modal, email on the profile, and there is no status input on the create form (the backend forces `pending`, BR-01). The avatar is picked as a file in the auth/user forms and sent through `lib/api.ts` to the backend, where `auth.service.ts`/`user.service.ts` host it on ImageBB (§9.2) — the browser holds no ImageBB key. Backend validation errors return through the API layer and render as form-level messages (§10.8); the backend copy of every schema is authoritative (§5).

### 10.8 API layer and request flow (frontend → backend)

`src/lib/api.ts` is the single caller of the backend: it owns the base URL (public env), attaches the §6.3 credential to protected calls (transport per D-01), sends/receives JSON, and maps every failure centrally — unauthenticated → login, forbidden → access message, validation → form errors, **409 on claim → the Donate modal reports “already claimed” without blind retry**, other → the page's error state. Server Components may call it for initial page data; Client Components call it on interaction; after a mutation the page refetches through the same layer (no query-cache library is added, §10.1). Pages never call MongoDB, Stripe, Gemini, or ImageBB directly; the only browser→provider paths are the Express API and the Better Auth handler mounted on the backend (§3.2, §9).

Every backend call follows the same flow:

1. A page/component calls `lib/api.ts` — never `fetch` scattered through pages.
2. The request reaches `routes/index.ts` → the owning module's `*.route.ts` → `auth.middleware.ts` → `role.middleware.ts` → `validateRequest.ts` → controller → service → model → MongoDB (§4.2).
3. Success returns through `utils/sendResponse.ts`; any failure returns through `globalErrorHandler.ts` in the API's standard error shape.
4. `lib/api.ts` maps the outcome (§10.8 above) and the page renders data, or its loading/empty/error state.

```mermaid
sequenceDiagram
    participant Page as Next.js page / component
    participant API as lib/api.ts (frontend API layer)
    participant BE as Express (routes/index → module route)
    participant MW as auth + role + validateRequest
    participant Svc as Service → Model → MongoDB
    participant Resp as sendResponse / globalErrorHandler

    Page->>API: data request (credential attached if protected)
    API->>BE: HTTP request
    BE->>MW: authenticate → role → validate Zod schema
    MW->>Svc: only if every check passes
    Svc-->>Resp: result, or thrown AppError (e.g. 409 claim conflict)
    Resp-->>API: standard success or error response
    API-->>Page: data, or mapped outcome (login / form error / empty / error state)
```

---

## 11. Security and deployment

**Environment variables.** All secrets arrive via environment and are validated once by `config/env.ts` at startup: MongoDB URI, Better Auth/JWT configuration (secret or public key per D-01), Stripe secret (+ webhook secret if used), Gemini API key, ImageBB key, backend port, and the frontend origin(s) for CORS. `.env` is local-only and git-ignored; `.env.example` documents names with placeholders; the server refuses to start misconfigured. No credential is ever committed, logged, or returned in an API response (AC-29).

**CORS.** Explicit allow-list of known frontend origin(s), configured in `app.ts` from `config/env.ts` — never a wildcard combined with credentials. The credential-transport choice (D-01) determines whether credentialed CORS is needed at all.

**API authentication & authorization.** JWT verification in `auth.middleware.ts` (§6.3–§6.4), current-role allow-lists in `role.middleware.ts`, blocked-account rejection and ownership checks against the current user record (§6.5). Passwords are hashed and verified solely by Better Auth; user payloads returned by the API exclude credential material.

**Input validation.** Zod at every route boundary through `validateRequest.ts` (§5); queries reach MongoDB only through typed model functions (no string-built queries); server-owned fields (status, requester identity, assigned donor, amounts, timestamps) are set server-side.

**Payments.** Stripe is touched only by `fund.service.ts`; success is recorded only on backend verification; confirmation is idempotent per payment; webhook signatures are verified against the raw body (§9.3). Keys server-side only.

**Database protection.** Credentials only in server env; production connections use the provider's TLS-protected URI; the database is never exposed to the browser. Least-privilege database users and network exposure are deployment-configuration duties of the chosen host (the hosting platform itself is a follow-up decision — not specified in the sources).

**Deployment shape.** Client and server deploy as separate units (their repositories/commits are tracked separately, doc 01 §6.11) with per-environment env configuration. Production must show no CORS/404/504 failures and the live link must land cleanly (AC-27). Next.js owns frontend routing, so direct reloads/deep-links of frontend pages are framework-handled; unknown **API** paths fall through to the backend's error handling rather than being confused with page routes.

**Reload & persistent login.** Reloading or directly entering any private route while logged in must render normally without redirect to login (AC-03, E-12) — guaranteed jointly by D-01's confirmed session/token mechanics (verified against the pinned Better Auth version, §6.4) and the frontend's session restoration on load (§10.6). This behaviour is an acceptance test, not an assumption.

**Deliberately not specified here:** HTTP response envelope shapes and non-409 status-code conventions (A-07), literal endpoint paths, logging/monitoring tooling, and container/host choices — follow-up design documents own these, within the contracts above.

---

## 12. Traceability to requirements

| Doc 01 area | Architecture home |
|---|---|
| §3–§4 roles & permissions | §6.5, §7 |
| §5 authentication & accounts | §6, §9.5 |
| §6 features / dashboards / UI | §4.3 (modules), §8, §10 |
| §7 lifecycle, §8 business rules (BR-01…BR-10) | §8 |
| §9 funding (FR-01…FR-04) | §9.3 |
| §10 chatbot (AI-01…AI-04) | §9.4 |
| §11 routes & navigation | §10 |
| §13.2 / §6.11 quality & submission constraints | §11 |

---

## 13. Open decisions register

Nothing below is assumed anywhere in this document. `D-xx` items are architecture decisions to close before the dependent implementation; `U-xx` items are inherited unresolved items from doc 01 §13.4, listed by their architectural impact. Integration *ownership* is already fixed by this document — Stripe in `fund.service.ts`, Gemini in `contact.service.ts`, ImageBB in `auth.service.ts`/`user.service.ts`, Better Auth in the auth module — so the remaining items are mechanism/product details, not placement questions.

| ID | Decision needed | Blocks / impact |
|---|---|---|
| **D-01** | Better Auth JWT integration: pinned-version JWT capability, signing/key material and how Express verifies, token lifetime/refresh/logout behaviour, credential transport (header vs cookie) and browser storage, cross-origin implications. Verification gate in §6.4. If infeasible on the pinned version, escalate (version change vs requirements change) — do not invent a parallel auth system. | Auth module, `middlewares/auth.middleware.ts`, frontend session layer, CORS |
| **D-03** | Application user data vs Better Auth user record: extended adapter fields vs separate linked record; resulting collection ownership/names (adapter-determined, not invented here). | `auth.model.ts` / `user.model.ts` boundary, schema design |
| **D-05** | Stripe mechanics within FR-01…FR-04: Checkout Session vs PaymentIntent, webhook vs return-URL verification; with the remaining U-13 details (currency, amount entry/minimum, contributor-name source, funding-date definition). | `fund` module |
| U-01 | Literal paths for login, registration, public requests, details, edit, search, funding — proposed in §10.4; confirm or rename before implementation (backend unaffected) | Routing/navigation design |
| U-02 | Volunteer status-transition set (from→to pairs) | `donation.service.ts` authorization |
| U-03 | Admin claim/create rights; whether admin status updates obey T-3/T-4 actor rules | `donation.service.ts` |
| U-04 | Volunteer details-page and Donate/claim rights | `donation.service.ts` |
| U-05 | Requester claiming own request | Claim preconditions (§8.2) |
| U-06 | Edit/delete eligibility by status (donor/admin) | `donation.service.ts` |
| U-07 | Search semantics: criteria required/partial, role/status eligibility of results | `user.service.ts` |
| U-08 | Avatar: required or optional at registration; formats/size limits; upload-failure behaviour | `auth.service.ts` |
| U-09, U-10, U-11 | Password policy; district↔upazila pairing validation; donation date/time validation | Zod schemas (§5) |
| U-12 | Statistic definitions (“total donors”, “total funding”) | `user.service.ts` statistics |
| U-14 | Contact form fields and delivery (stored vs emailed) + displayed contact details | `contact` module |
| U-15 | Chatbot access (public/authenticated), placement, persistence, language, limits | `contact` module + chat UI |
| U-16 | Pagination page size where pagination is implemented | Dashboard tables |
| U-17 | District/upazila data delivery format/source snapshot (PDF links an external repo; no local file exists) | All geo selectors |
| U-18 | Effect of blocking a currently-assigned donor; assigned-donor display at terminal states | Admin user mgmt, lifecycle display |
| U-19 | Exact editable field set on the profile page (incl. avatar replacement) | `user` module |

*End of architecture specification. Structure (§4), layering (§4.2/§5), authorization order (§6.5), atomic claim (§8.2), and the payment/chatbot secrecy contracts (§9.3–§9.4) are fixed; everything in §13 requires an explicit decision before the dependent code is written.*
