# 01 — Project Requirements Specification

**Project:** Blood Donation Application
**Document status:** Draft for review — requirements baseline before application code
**Date:** 18 December 2026
**Companion documents:** Architecture, API, database, UI, and deployment decisions are specified in later documents (02–09). This document does not decide internal implementation details beyond what the sources state.

## How to read this document — source labels

Every material requirement is tagged so a reviewer can trace it:

| Label | Meaning |
|---|---|
| `[PDF]` | Explicitly stated in the assignment PDF (`resources/Assignment-10_CAT_0002.pdf`). |
| `[Confirmed]` | Confirmed decision given in the commissioning prompt. Where it conflicts with the PDF, the confirmed decision wins and the conflict is logged in §1.5. |
| `[Constraint]` | Implementation constraint or working assumption needed to make a requirement testable. Not a new business rule invented silently — each is listed in §13.3. |
| `[Unresolved]` | Ambiguous, missing, or conflicting in the sources. Recorded in the register in §13.4 with an ID (U-01…). No behaviour is assumed until decided. |

**Precedence rule `[Confirmed]`:** PDF first as the original source of truth; confirmed decisions override the PDF on conflict; nothing else silently overrides either.

> **File-name note:** The prompt named the source `resources/Assignment-10.pdf`. The actual file in the workspace is `resources/Assignment-10_CAT_0002.pdf`, which is the file analysed for this document. Logged as conflict C-02.

---

## 1. Project Overview

### 1.1 Purpose `[PDF]`

Build a user-friendly platform that facilitates blood donation activities by connecting donors with people who need blood, promoting a seamless and efficient donation process. The platform includes user (donor) registration, blood donation requests, donor management, and role-based access control. `[PDF]` also mentions content management in general terms; no concrete content-management feature is specified anywhere in the PDF, so none is carried into the MVP (see §12).

### 1.2 Confirmed technology stack `[Confirmed]`

| Layer | Technology | Source |
|---|---|---|
| Frontend framework | Next.js (App Router) | `[PDF]` + `[Confirmed]` |
| Frontend language | TypeScript | `[Confirmed]` (PDF allowed TypeScript or JavaScript) |
| Styling / UI | Tailwind CSS, shadcn/ui | `[Confirmed]` (PDF listed Hero UI / Daisy UI / shadcn/ui as options) |
| Animation | Motion | `[Confirmed]` (PDF listed animation only as an optional task) |
| Form validation | Zod | `[Confirmed]` |
| Authentication | Better Auth with MongoDB adapter; JWT-based API authentication; role-based authorization | `[PDF]` + `[Confirmed]` |
| Backend | Express.js, TypeScript, modular project structure | `[PDF]` + `[Confirmed]` |
| Database | MongoDB via the official MongoDB Node.js driver | `[Confirmed]` (PDF stated MongoDB without naming the driver) |
| Avatar hosting | ImageBB | `[PDF]` + `[Confirmed]` |
| Payments | Stripe | `[Confirmed]` (PDF allowed Stripe or SSLCommerz) |
| AI chatbot | Gemini API, credentials held on the backend | `[Confirmed]` |

### 1.3 Scope in one paragraph `[Confirmed]`

Donor registration and management, blood donation requests with a single-donor assignment lifecycle, public pending-request listing and donor search, three role-based dashboards (donor, volunteer, admin), Stripe funding, and a Gemini-powered informational chatbot — delivered as a responsive full-stack web application.

### 1.4 What this document is not

This specification does not define API endpoints, database schemas, component structure, or deployment topology. Those belong to the follow-up design documents. Where a requirement forces a minimal technical behaviour (e.g. the atomic claim in §8), it is stated as a business/technical constraint, not a full design.

### 1.5 Conflict log `[PDF]` vs `[Confirmed]`

| ID | Conflict / discrepancy | Resolution applied in this document |
|---|---|---|
| C-01 | PDF §2.1 says a Volunteer "can create and manage donation requests", but PDF §4.3 (detailed) restricts volunteers to viewing/filtering all requests and updating donation status only, with all other management actions restricted. | Detailed §4.3 rule wins, per `[Confirmed]`. Volunteers cannot create, edit, or delete requests. |
| C-02 | Prompt names `resources/Assignment-10.pdf`; workspace file is `resources/Assignment-10_CAT_0002.pdf`. | Actual workspace file used as source of truth. |
| C-03 | PDF §3.1: new user's default role is "`donor` or `user`". | `[Confirmed]`: exact role value is `donor`. |
| C-04 | PDF allows Stripe **or** SSLCommerz (§8, Tech Stack). | `[Confirmed]`: Stripe only. |
| C-05 | PDF allows Hero UI / Daisy UI / shadcn/ui and TypeScript or JavaScript. | `[Confirmed]`: shadcn/ui + Tailwind CSS, TypeScript throughout. |
| C-06 | PDF lists animation (Framer Motion/AOS) only as Optional Task 1. | `[Confirmed]`: Motion is in the stack and purposeful animation is required (§6.10). |
| C-07 | PDF Dashboard UI Requirements ask for "charts and graphs", while Optional Task 3 makes a daily/weekly/monthly chart optional. | Statistic cards are core `[PDF]`; the time-series chart remains optional/out of MVP scope (§12) until confirmed. |
| C-08 | PDF §4.2 statistic is "total user (Donors)" — ambiguous whether it counts all users or only `donor`-role users. | Definition not assumed. Logged as unresolved U-12. |
| C-09 | PDF contains template copy errors: final paragraph refers to a "Polling and Survey application" and Guidelines refer to a "survey application". | Treated as copy errors, not requirements. Logged so the omission is explicit, not silent. |
| C-10 | Prompt §14 says to use district/upazila data "from the assignment's provided resource"; the PDF instead links an external GitHub repository and no data file exists in the workspace. | External source noted `[PDF]`; delivery format unresolved U-17. |
| C-11 | PDF §2.1 donor description ("respond to them") is vaguer than the detailed lifecycle in §4.1/§7. | The detailed lifecycle (§7 of this document) governs. |

---

## 2. Project Objectives

| # | Objective | Source |
|---|---|---|
| O-1 | Connect blood donors with people who need blood through a single platform. | `[PDF]` |
| O-2 | Let donors register, maintain a profile, and be searchable by blood group, district, and upazila. | `[PDF]` |
| O-3 | Let any (active) donor publish a donation request and let exactly one other donor claim it, end-to-end, with a clear status lifecycle. | `[PDF]` + `[Confirmed]` |
| O-4 | Give volunteers a safe, limited operational view: see all requests, filter by status, update status — nothing more. | `[PDF]` §4.3 + `[Confirmed]` |
| O-5 | Give admins full user and request management plus organisation-wide statistics (donors, funding, requests). | `[PDF]` |
| O-6 | Accept voluntary funding contributions via a secure online payment flow whose success is verified server-side. | `[PDF]` + `[Confirmed]` |
| O-7 | Provide general, easy-to-understand information about blood donation via an AI chatbot, without giving personal medical advice. | `[PDF]` §11 + `[Confirmed]` |
| O-8 | Present a unique, professional, responsive design that does not copy module/conceptual-session projects. | `[PDF]` |

No quantitative KPIs (match rates, response times, user counts) are stated in either source, so none are specified here.

---

## 3. User Roles and Permissions

Exactly three primary roles exist `[Confirmed]`: `donor`, `volunteer`, `admin`. A user holds exactly one role at a time `[Constraint]` (role changes replace the previous value; see admin promotion in §3.3).

### 3.1 Donor `[PDF]` + `[Confirmed]`

- Register and log in; every new account starts as `donor` with status `active`.
- View and update own profile (email immutable, §5.6).
- Create donation requests (active accounts only).
- View, edit, and delete own donation requests; filter own list by status.
- View the public list of pending requests and open a request's details page (login required).
- Confirm (claim) a pending request via the Donate confirmation modal.
- As the assigned donor, mark an `inprogress` request `done` or `canceled`.
- Search donors by blood group, district, and upazila.
- Contribute funds via Stripe and view funding records.
- Access the donor dashboard at `/dashboard`.

### 3.2 Volunteer `[PDF]` §4.3 + `[Confirmed]`

Volunteers can:

- Access the volunteer dashboard at `/dashboard` (welcome + statistics, same home as admin `[PDF]`).
- View **all** donation requests at `/dashboard/all-blood-donation-request`.
- Filter requests by donation status.
- Update donation status only.

Volunteers **cannot** `[PDF]` §4.3, `[Confirmed]`):

- Create donation requests.
- Edit donation request information.
- Delete donation requests.
- Manage users, block/unblock users, or change user roles.
- Access the all-users page.

> The broader one-line description in PDF §2.1 ("can create and manage donation requests") is superseded — see conflict C-01.

Which status transitions a volunteer may perform is **not specified** and is unresolved (U-02). No transition beyond "update the status" is assumed in this document.

### 3.3 Admin `[PDF]` + `[Confirmed]`

- Access all administrative features; manage all users and all donation requests.
- View dashboard statistics: total donors, total funding, total donation requests (§6.6; definitions U-12).
- View all users; filter by `active` / `blocked`.
- Block and unblock users.
- Promote a donor to volunteer; promote a donor or volunteer to admin.
- View all donation requests, filter by status, and manage them with the same capabilities a donor has over their own requests, but across all users' requests `[PDF]` §4.2. The exact edges of "same privilege" (creating own requests, claiming via Donate, editing terminal-status requests) are unresolved (U-03, U-06).
- Access funding information and statistics.
- **Initial admin bootstrap `[PDF]` + `[Confirmed]`:** there is no admin-registration flow. The first admin is created by manually editing a user's role directly in MongoDB.

### 3.4 Guest (unauthenticated) `[PDF]`

- View the home page, the public pending-requests page, and the public donor search page.
- Must log in or register to do anything else; opening a private donation-request details page redirects to login.

---

## 4. Role-Permission Matrix

Legend: ✓ allowed · — not allowed · ⚠ allowed with conditions stated in Notes · ❓ unresolved in sources (decision required, §13.4)

| Capability | Guest | Donor | Volunteer | Admin | Notes / source |
|---|---|---|---|---|---|
| Register / log in | ✓ | — | — | — | `[PDF]` §3 |
| View public pending requests | ✓ | ✓ | ✓ | ✓ | `[PDF]` §6 |
| Open donation request details | — (redirect to login) | ✓ | ❓ | ❓ | Details page is private `[PDF]` §7; volunteer/admin Donate rights U-03/U-04 |
| Claim a pending request (Donate modal) | — | ⚠ active only, sole claimant | ❓ U-04 | ❓ U-03 | `[Confirmed]` §6–7; atomic single assignment §8 |
| Mark assigned `inprogress` → `done` / `canceled` | — | ⚠ assigned donor only | ❓ (status-only right, U-02) | ❓ U-03 | `[PDF]` §4.1, `[Confirmed]` §7 |
| Create donation request | — | ⚠ active only | — | ❓ U-03 | `[PDF]` §4.1/§4.3; blocked users excluded §5.5 |
| View own requests (dashboard) | — | ✓ | — | ✓ (via all-requests) | `[PDF]` §4.1 |
| View **all** requests (dashboard) | — | — | ✓ | ✓ | `[PDF]` §4.2/§4.3 |
| Filter requests by status | — | ⚠ own list only | ✓ | ✓ | `[PDF]` §4 |
| Edit a donation request | — | ⚠ own only | — | ⚠ any user's | `[PDF]` §4.1/§4.2; status restrictions U-06 |
| Delete a donation request | — | ⚠ own only, confirmation modal | — | ⚠ any user's, confirmation modal | `[PDF]` §4.1, `[Confirmed]` §7 |
| Update donation status (volunteer scope) | — | ⚠ only via assigned-donor transitions | ✓ (transitions U-02) | ✓ | `[PDF]` §4.3 |
| Search donors | ✓ | ✓ | ✓ | ✓ | Public `[PDF]` §9 |
| View funding records | — | ✓ | ✓ | ✓ | Private page `[PDF]` §8 |
| Give fund (Stripe) | — | ✓ | ✓ | ✓ | Blocked users funding: U-13 |
| View/update own profile | — | ✓ | ✓ | ✓ | Email never editable `[PDF]` §4 |
| View dashboard statistics | — | — | ✓ | ✓ | Donor home shows welcome + recent requests instead `[PDF]` §4.1 |
| Manage users (block/unblock, promote) | — | — | — | ✓ | `[PDF]` §4.2 |
| Use AI chatbot | ❓ U-15 | ❓ U-15 | ❓ U-15 | ❓ U-15 | Access/placement unspecified `[PDF]` §11 |

**Enforcement principle `[Confirmed]`:** frontend hiding is never sufficient. Blocked-status and role checks must be enforced by protected backend operations (§5.4). The same principle is applied to all rows above as a `[Constraint]` (A-04).

---

## 5. Authentication and Account Management

### 5.1 Registration `[PDF]` + `[Confirmed]`

Registration form fields:

| Field | Input | Notes |
|---|---|---|
| Name | text | `[PDF]` |
| Email | email | Unique login identity `[Constraint]`; duplicates must be rejected (edge case E-07, §13.1) |
| Avatar | image upload via ImageBB | Required vs optional and limits: unresolved U-08 |
| Blood group | selector: `A+ A- B+ B- AB+ AB- O+ O-` | Exact enum `[PDF]` |
| District | selector | Bangladesh district/upazila data `[PDF]` (delivery U-17) |
| Upazila | selector | Should depend on chosen district `[Constraint]`; pairing validation U-10 |
| Password | password | Policy (length/complexity) unspecified: U-09 |
| Confirm password | password | Must match password; mismatch blocks submission `[Constraint]` |

Business rules `[PDF]` + `[Confirmed]`:

- New user defaults: role `donor`, status `active`.
- No email verification flow.
- No password reset/recovery flow (MVP exclusion, §12).
- No social login.
- Login page links to registration and vice versa `[PDF]` §3.2.

### 5.2 Login `[PDF]`

Registered users log in with email + password. Role routing after login is to the single `/dashboard` route, whose content varies by role (§6.5–6.7) `[PDF]`.

### 5.3 Session persistence and JWT `[PDF]` + `[Confirmed]`

- Authentication uses Better Auth (MongoDB adapter) with JWT-based authentication for API access and role-based authorization. `[PDF]` §10 requires JWT verification to protect private APIs.
- **Reload rule `[PDF]`:** a logged-in user must **not** be redirected to login when reloading any private route. Auth state must persist across reloads and direct URL entry.
- Token/mechanics details (issuance, expiry, storage) are architecture decisions for the follow-up documents, not specified here.

### 5.4 Backend enforcement `[Confirmed]`

- Protected backend operations must verify account **status** (active vs blocked) in addition to authentication and role.
- Frontend restrictions alone are insufficient.
- `[Constraint]` The same backend-enforcement principle applies to every role check in §4 and every ownership check in §8.

### 5.5 Account status `[PDF]` + `[Confirmed]`

Allowed values: `active | blocked`. New users are `active`. Only admins change status (block/unblock, §6.6).

Blocked users:

- Cannot create donation requests `[PDF]` §4.1.
- Cannot confirm (claim) donation requests `[Confirmed]` §6.
- Are rejected by protected backend operations that check status `[Confirmed]`.
- Whether a blocked user's existing `inprogress` assignments survive being blocked is unspecified (U-18); whether blocked users may fund is unspecified (U-13).

### 5.6 Profile page `[PDF]`

Route: `/dashboard/profile` — available to every role.

- Displays name, email, avatar, district, upazila (address), and blood group in a form.
- Initially the form is **not editable**; an Edit button sits on top of the form. Clicking Edit makes fields editable and shows a Save button; saving returns the form to its initial non-editable state with data persisted.
- **Email is never editable**, even in edit mode `[PDF]` + `[Confirmed]`.
- Exact set of editable fields (e.g. avatar replacement) is only implied by the displayed fields — see U-19.

---

## 6. Core MVP Features

### 6.1 Home page — `/` `[PDF]` §5

Sections: navbar; hero/banner with heading and two buttons — **Join as a Donor** (→ registration page) and **Search Donors** (→ search page); a featured section (content left to design, §12/U-20); Contact Us section with contact form and contact number; footer with relevant, useful links.

Navbar `[PDF]`:

| State | Links |
|---|---|
| Before login | Logo, Donation requests, Login |
| After login | Logo, Donation requests, Funding, user avatar with dropdown (Dashboard, Logout) |

Contact form behaviour (storage vs email delivery) and the actual contact number are unspecified — U-14.

### 6.2 Public donation requests `[PDF]` §6

- Lists **pending requests only** (card or tabular view, designer's choice).
- Each item shows: recipient name, location, blood group, donation date, donation time, View button.
- View → private details page (§6.3). Unauthenticated visitors are redirected to login.
- Page route path is unspecified in both sources — U-01.

### 6.3 Donation request details + Donate modal `[PDF]` §7 + `[Confirmed]`

- Shows all information supplied at creation (full field list §8.1).
- A **Donate** button opens a confirmation modal with read-only Donor name and Donor email (the logged-in user) and a Confirm button.
- Confirming assigns the logged-in donor and moves the request `pending → inprogress`, atomically and exclusively (§7, §8 BR-02). Success prevents any other donor from claiming the same request.
- Details-page route path unspecified — U-01.

### 6.4 Donor search — public `[PDF]` §9 + `[Confirmed]`

- Search form: blood group selector, district selector, upazila selector, Search button.
- **No donor results are displayed before search submission** `[PDF]` "by default the search page will not have any donor data"; after submission, matching donors are shown below.
- Which users count as searchable "donors" (role filter, blocked exclusion) and whether all three criteria are mandatory are unresolved (U-07). Empty-result state is still required by §6.10.
- Page route path unspecified — U-01.

### 6.5 Donor dashboard `[PDF]` §4.1 + `[Confirmed]`

**Dashboard home — `/dashboard`**

- Welcome message containing the logged-in donor's name.
- A maximum of **three** most recent donation requests created by this donor, in tabular format. The section is **hidden entirely** if the donor has created none.
- Row data: recipient name; recipient location (district + upazila only, as entered at creation); donation date; donation time; blood group; donation status; assigned-donor information (name, email) while `inprogress`; Edit, Delete (confirmation modal), and View actions per permissions.
- `done`/`canceled` action buttons appear only while status is `inprogress`; they disappear at terminal states `[PDF]`.
- A "View my all requests" button below the table → `/dashboard/my-donation-requests`.

**My donation requests — `/dashboard/my-donation-requests`**

- All requests created by the logged-in donor, tabular, same columns/actions as the recent-requests table.
- Filter by `pending | inprogress | done | canceled`.
- Pagination (challenge requirement) **or** all records in one table if pagination is not implemented `[PDF]`. Page size where pagination exists: U-16.

**Create donation request — `/dashboard/create-donation-request`**

Form fields: requester name (read-only, logged-in user), requester email (read-only), recipient name, recipient district (selector), recipient upazila (selector), hospital name, full address line, blood group (selector, §5.1 enum), donation date, donation time, request message (why blood is needed, in detail). The form has **no status input**; status defaults to `pending` server-side `[PDF]` + `[Confirmed]`. Blocked users cannot submit (§5.5).

By analogy with registration, the recipient district/upazila selectors use the same Bangladesh geo data and cascading behaviour `[Constraint]`; pairing validation U-10, past-date validation U-11.

### 6.6 Admin dashboard `[PDF]` §4.2 + `[Confirmed]`

**Dashboard home — `/dashboard`:** same welcome section as donor home, plus three statistic cards, each with a relevant icon, count, and title: **total donors, total funding, total blood donation requests**. Card definitions ("total donors" = all users or `donor`-role only; "total funding" = sum of amounts or count of records) are unresolved (U-12) and must be fixed before acceptance testing.

**All users — `/dashboard/all-users`:** tabular user list (pagination optional `[PDF]`), filterable by `active | blocked`. Row: avatar, email, name, role, status, and actions — Block (while `active`), Unblock (while `blocked`), Make volunteer (donor → volunteer), Make admin (donor or volunteer → admin). A three-dot dropdown menu for row actions is suggested by the PDF for presentation; it is a design suggestion, not a functional requirement.

**All blood donation requests — `/dashboard/all-blood-donation-request`:** same features/content as the donor's My Donation Requests page (table, status filter, view/edit/delete, status actions), but over **all** users' requests `[PDF]`.

### 6.7 Volunteer dashboard `[PDF]` §4.3 + `[Confirmed]`

- **Home — `/dashboard`:** same as admin home (welcome + the three statistic cards).
- **All blood donation requests — `/dashboard/all-blood-donation-request`:** view all requests with status filtering (same as admin) and **update donation status only**. No create/edit/delete affordances, and the backend must reject those operations (§4).

### 6.8 Funding `[PDF]` §8 + `[Confirmed]`

Private page: tabular funding records (contributor name, amount, funding date), a **Give Fund** button at the top opening the Stripe flow, and the resulting total surfaced on admin/volunteer dashboards. Full payment requirements in §9. Page route path unspecified — U-01.

### 6.9 AI chatbot `[PDF]` §11 + `[Confirmed]`

Summarised here; full requirements in §10.

### 6.10 UI/UX requirements `[PDF]` + `[Confirmed]`

- Unique, professional design; must **not** resemble module/conceptual-session/assignment example projects (similarity risk is an explicit grading condition `[PDF]` §1).
- Responsive for mobile, tablet, and desktop; dashboard fully responsive with a **sidebar** layout (no top navbar inside the dashboard) and consistent colour theme, full-width dashboard `[PDF]` §4 + Dashboard UI Requirements.
- Consistent heading style (font, size, colour) across sections; balanced paragraph spacing; uniform image sizes/spacing; one button style consistent with the home page; equal-height/equal-width cards in grids `[PDF]`.
- Accessible colour contrast (must "please the eye"; proper alignment and spacing, "no gobindo design") `[PDF]` §1. `[Constraint]` Interpret as WCAG-conscious contrast and consistent spacing — specific contrast ratio targets are not stated in sources.
- Appropriate loading, empty, and error states `[Confirmed]` §17.
- Smooth, purposeful Motion animations; accessible interactive elements `[Confirmed]` §17.
- PDF UI list item 9 ("use the new X logo instead of the old Twitter bird") applies only if social links are included in the footer; no social-link requirement is otherwise stated `[Constraint]`.
- Dashboard Requirements also ask for charts/graphs for quick visualisation and a user-profile section `[PDF]` — profile is specified in §5.6; charts are governed by conflict C-07.

### 6.11 Submission and quality requirements `[PDF]` §1 + `[Confirmed]` §19

These are acceptance gates, restated in §14:

- At least **20 meaningful client-side commits** and **12 meaningful server-side commits**, with descriptive messages.
- Professional README: project name, purpose, live URL, key features, npm packages used `[PDF]`.
- Frontend config keys and MongoDB credentials secured via environment variables; credentials never committed `[PDF]` + `[Confirmed]`.
- Production deployment working without CORS, 404, or 504 errors; every route works after browser reload; logged-in users stay logged in on private-route reload `[PDF]`.
- Submission (per PDF "What to Submit"): admin email, admin password, live site link, client repo link, server repo link. (Admin credentials are submission metadata for examiners, consistent with the manual-DB admin bootstrap in §3.3.)

---

## 7. Donation Request Lifecycle

Allowed statuses `[PDF]` + `[Confirmed]`: `pending | inprogress | done | canceled`.

```mermaid
stateDiagram-v2
    [*] --> pending: Donor creates request\n(status forced to pending)
    pending --> inprogress: Eligible donor confirms in Donate modal\n(single atomic claim)
    inprogress --> done: Assigned donor marks done
    inprogress --> canceled: Assigned donor marks canceled
    done --> [*]
    canceled --> [*]
```

| # | Transition | Actor | Preconditions | Effect |
|---|---|---|---|---|
| T-1 | — → `pending` | Donor (`active`) | Valid creation form (§6.5) | Request exists; requester = creator; no assigned donor; no status input accepted from client `[Confirmed]` |
| T-2 | `pending` → `inprogress` | Authenticated donor (active) via Donate modal | Request currently `pending` at commit time | Assigned donor recorded on the request; status changes in the **same atomic update**; all later claim attempts fail with `409 Conflict` `[Confirmed]` |
| T-3 | `inprogress` → `done` | Assigned donor only `[Confirmed]` | Request is `inprogress` and actor is the assigned donor | Terminal state; done/cancel buttons disappear `[PDF]` |
| T-4 | `inprogress` → `canceled` | Assigned donor only `[Confirmed]` | As T-3 | Terminal state |

**Status-only updates by other roles `[PDF]` §4.3:** volunteers (and admins) "update donation status" on the all-requests page. The PDF does not enumerate which transitions they may perform (e.g. may a volunteer move `pending → inprogress` without being the assigned donor? may they override an assignment?). This is **unresolved U-02/U-03**; this specification therefore does **not** extend T-2/T-3/T-4 to any other actor.

**Non-transitions `[Confirmed]` + `[PDF]`:**

- `done` and `canceled` requests can never be confirmed/claimed again.
- No transition returns a request to `pending`, and no re-assignment of the donor is specified anywhere.
- A request that is not `pending` at claim time rejects the claim (HTTP 409 for the claim endpoint `[Confirmed]`).

Deletion is not a status transition: an authorised owner/admin deletes the record entirely after a frontend confirmation modal (§8).

---

## 8. Donation Business Rules

### 8.1 Donation request fields `[PDF]` §4.1 + `[Confirmed]` §7

| Field | Source / notes |
|---|---|
| Requester name | Creator (read-only in form, from logged-in user) |
| Requester email | Creator (read-only in form) |
| Recipient name | Form input |
| Recipient district | Form selector |
| Recipient upazila | Form selector |
| Hospital name | Form input (e.g. "Dhaka Medical College Hospital") |
| Full address | Form input (e.g. "Zahir Raihan Rd, Dhaka") |
| Blood group | Enum `A+ A- B+ B- AB+ AB- O+ O-` |
| Donation date | Form input |
| Donation time | Form input |
| Request message | Free text: why blood is needed, in detail |
| Donation status | System-set: `pending` at creation; lifecycle §7 |
| Assigned donor (name, email + identity) | Set only by the claim transition T-2; displayed while `inprogress` `[PDF]` (retention/display after `done`/`canceled` is unspecified — see §13.1 E-11) |
| Created-at timestamp | `[Constraint]` Server-generated; required to define "recent" (§13.3 A-01). Not a form field. |

*"Recipient location" anywhere in the UI means recipient district + upazila only* `[PDF]` §4.1 — the hospital/full address are shown on the details page, not used as the location label.

### 8.2 Numbered business rules

| ID | Rule | Source |
|---|---|---|
| BR-01 | Creation always yields `pending`; the client cannot choose a status and the creation form exposes no status field. | `[PDF]` + `[Confirmed]` |
| BR-02 | **Single-donor assignment, atomic.** Exactly one donor can ever claim a request. The claim must be a conditional update (match request ID **and** `status: "pending"`), assigning the donor and setting `inprogress` in the same atomic operation. Concurrent/second claimants fail; the API returns **HTTP 409**. | `[Confirmed]` §7 |
| BR-03 | Only the **assigned** donor may move their `inprogress` request to `done` or `canceled`. | `[Confirmed]` §7, `[PDF]` §4.1 |
| BR-04 | Donors manage (view-in-dashboard, edit, delete) **only their own** requests. Admins manage **all** requests. Volunteers have no edit/delete rights at all. | `[PDF]` §4, `[Confirmed]` §7 |
| BR-05 | Blocked users cannot create requests and cannot claim requests; the check happens on the backend, not only in the UI. | `[PDF]` §4.1, `[Confirmed]` §6–7 |
| BR-06 | `done`/`canceled` are terminal for claiming; a terminal request can never become `inprogress` via the Donate flow. | `[PDF]` + `[Confirmed]` |
| BR-07 | Deleting a request requires a frontend confirmation modal before the deletion executes. | `[PDF]` §4.1, `[Confirmed]` §7 |
| BR-08 | Blood-group compatibility, medical eligibility, and donor–recipient matching logic are **not** software-enforced business rules in either source. No compatibility inference is specified; search (U-07) is the only matching mechanism. | `[PDF]` (absence) — recorded explicitly so it is not silently invented |
| BR-09 | Requester identity fields name/email are taken from the authenticated creator, read-only in the form; they are not free-text inputs. | `[PDF]` §4.1 |
| BR-10 | Recent-requests on the donor home = the donor's own requests, most recent first, **max 3**, section hidden when the donor has zero requests. "Most recent" ordering basis: `[Constraint]` A-01. | `[PDF]` §4.1, `[Confirmed]` §8 |

Rules deliberately **not** asserted because the sources do not state them (each logged in §13.4): whether a requester may claim their own request (U-05); which statuses may be edited/deleted by donor/admin (U-06); volunteer/admin transition sets (U-02/U-03); eligibility beyond login + active status for claiming (any authenticated active donor may claim a `pending` request, including — per sources' silence — one whose blood group differs; the UI cannot verify medical suitability, which is why §10's disclaimer exists).

---

## 9. Funding and Payment Requirements

Source: `[PDF]` §8 + `[Confirmed]` §15. Provider: **Stripe** (C-04).

### 9.1 Functional requirements

- Funding page is **private** (login required).
- Table of all funds with: contributor name, funding amount, funding date.
- **Give Fund** button at the top of the page starts a Stripe payment by the logged-in user.
- Total funding is surfaced on admin and volunteer dashboards (§6.6; definition U-12). Showing it there is labelled a "challenging task" in the PDF but is a requirement, not optional.

### 9.2 Payment security requirements `[Confirmed]`

| ID | Rule |
|---|---|
| FR-01 | Never trust a client-submitted amount. The amount charged must be determined/verified by the backend. |
| FR-02 | A funding record may be marked successful **only after backend-verified payment confirmation** from Stripe. |
| FR-03 | Duplicate submissions/callbacks for the same successful payment must not create duplicate funding records (idempotency keyed on the payment, `[Constraint]` A-06). |
| FR-04 | Stripe credentials/secrets live only on the backend / in server environment variables (§6.11). |

### 9.3 Unspecified funding details `[Unresolved]`

Currency, minimum/maximum amount, who supplies the amount (fixed vs user-entered), exact contributor-name source (account name vs payment details), the precise meaning of "funding date" (payment confirmation time is the natural reading `[Constraint]`), editing/deletion of funding records (none specified — records treated as immutable `[Constraint]`), and whether blocked users may fund (U-13). The Stripe checkout mechanics (Checkout Session vs PaymentIntent elements, webhook vs return-url verification) are architecture decisions for follow-up documents, constrained by FR-01…FR-04.

---

## 10. AI Chatbot Requirements

Source: `[PDF]` §11 + `[Confirmed]` §16. Provider: **Gemini API** `[Confirmed]`.

### 10.1 Functional requirements

- Users can ask questions and receive answers about: blood donor **eligibility**, donation **preparation**, the donation **procedure/process**, and **post-donation care/aftercare**.
- Responses must be understandable and relevant to the question (`[PDF]`: "relevant, easy-to-understand responses"; `[Confirmed]`: same).

### 10.2 Safety and confidentiality requirements

| ID | Rule | Source |
|---|---|---|
| AI-01 | The chatbot must **not** provide medical diagnoses. | `[Confirmed]` |
| AI-02 | Responses/surfaces must clearly advise consulting a healthcare professional for personal medical advice. | `[PDF]` §11, `[Confirmed]` |
| AI-03 | Gemini API credentials are held on the backend only; the browser never calls Gemini with a client-exposed key. | `[Confirmed]` |
| AI-04 | Scope is general information only. Personal-eligibility determinations for a specific user are out of scope (§12). | `[PDF]` + `[Constraint]` |

### 10.3 Unspecified chatbot details `[Unresolved]`

Access (public vs authenticated), placement (floating widget vs dedicated page), conversation persistence, language(s), and rate/abuse limits are stated nowhere (U-15). No booking, reminder, or donor-matching behaviour is specified for the chatbot.

---

## 11. Public and Private Route Requirements

### 11.1 Route table

Access classes: **Public** = no login needed · **Private** = login required · **Role** = login + specific role(s).

| Route | Access | Purpose / visible to | Source |
|---|---|---|---|
| `/` | Public | Home page (§6.1): navbar, hero, featured, contact, footer | `[PDF]` §5 |
| `/dashboard` | Private, role-shaped | Donor: welcome + ≤3 recent own requests · Volunteer/Admin: welcome + statistics (§6.5–6.7) | `[PDF]` §4 |
| `/dashboard/profile` | Private (all roles) | Own profile view/edit (§5.6) | `[PDF]` §4 |
| `/dashboard/my-donation-requests` | Private — donor | Own requests, filter, pagination-or-all (§6.5) | `[PDF]` §4.1 |
| `/dashboard/create-donation-request` | Private — donor (active) | Create-request form (§6.5) | `[PDF]` §4.1 |
| `/dashboard/all-users` | Private — admin | User table, status filter, block/promote actions (§6.6) | `[PDF]` §4.2 |
| `/dashboard/all-blood-donation-request` | Private — admin, volunteer | All requests; admin manages, volunteer status-only (§6.6–6.7) | `[PDF]` §4.2/§4.3 |
| Login page | Public | Email/password login; links to registration (§5.2) | `[PDF]` §3.2 |
| Registration page | Public | Registration form (§5.1) | `[PDF]` §3.1 |
| Public pending-requests page | Public | Pending requests only; View → details (§6.2) | `[PDF]` §6 |
| Donation request details page | **Private** | Full request + Donate modal (§6.3); unauthenticated → redirect to login | `[PDF]` §6/§7 |
| Donor search page | Public | Search form; results only after submit (§6.4) | `[PDF]` §9 |
| Funding page | **Private** | Funding table + Give Fund (§9) | `[PDF]` §8 |
| Edit donation request page | Private — owner donor / admin | Reached from Edit buttons; "update donation request" submit `[PDF]` §4.1 | `[PDF]` (route path unspecified) |

**Unresolved route paths (U-01):** neither source gives literal paths for login, registration, the public requests page, the details page, the edit page, search, or funding. Conventions (e.g. `/login`, `/register`) must **not** be assumed in code until decided in the routing/architecture document; this specification records only the paths the sources actually name (all `/dashboard…` paths above and `/`).

### 11.2 Layout and navigation rules

- Dashboard layout has a **sidebar, not a top navbar**, and is fully responsive `[PDF]` §4.
- Home navbar varies by login state (§6.1).
- Dashboard sidebar entries per role follow directly from the dashboard routes each role may access (§11.1) `[Constraint]`: donor → home, my requests, create request, profile; admin → home, all users, all requests, profile; volunteer → home, all requests, profile. Whether Funding also appears in the sidebar is unspecified (it is a navbar link when logged in `[PDF]`).
- Redirect rules: unauthenticated access to a private page (explicitly: request details) → login page `[PDF]`; direct URL entry to a role-restricted dashboard page must not expose that role's data (backend enforcement, §5.4).
- Reload rule: reloading **any** route, including private ones, must work without error and without forced re-login (§5.3, §6.11).

---

## 12. Out of Scope

Excluded from the MVP `[PDF]` + `[Confirmed]`: 

- Email verification (explicitly not enforced so examiners are not inconvenienced `[PDF]`; may be added only after assignment results `[PDF]`).
- Password reset / forgot-password.
- Social login.
- Advanced/personalised medical diagnosis or eligibility determination.
- Content management beyond what §6 specifies (mentioned only in PDF §1/§2.1 generalities; no concrete feature defined).
- Any feature not required by the PDF (no invented extras).

**Optional tasks `[PDF]` — not MVP requirements** unless separately confirmed:

1. Extra animation libraries beyond the confirmed Motion stack (C-06).
2. Downloading search results as PDF from the search page.
3. Daily/weekly/monthly donation-request chart on the admin dashboard home (see C-07).

The featured section (§6.1) is intentionally open ("make it from your own thinking" `[PDF]`) — its content is a design decision, not a functional requirement (U-20).

---

## 13. Edge Cases and Business Constraints

### 13.1 Edge cases

| ID | Scenario | Required behaviour | Source / status |
|---|---|---|---|
| E-01 | Two donors confirm the same `pending` request concurrently | Exactly one succeeds (status → `inprogress`, donor assigned); the other(s) receive **HTTP 409**; request never has two assignees | `[Confirmed]` BR-02 |
| E-02 | Confirm attempted on `inprogress` / `done` / `canceled` request | Rejected; no assignment change (409 for the claim flow) | `[Confirmed]` BR-02/BR-06 |
| E-03 | Blocked (but logged-in) user tries to create a request or claim one | Backend rejects; request not created / not assigned | `[Confirmed]` §5.5/5.4 |
| E-04 | Donor edits/deletes/views-in-dashboard another donor's request by manipulating IDs/URLs | Backend rejects (ownership, BR-04); volunteer likewise rejected for edit/delete/create | `[PDF]` §4 + `[Constraint]` A-04 |
| E-05 | Non-assigned donor tries to mark `inprogress` as done/canceled | Rejected; only assigned donor (BR-03) | `[Confirmed]` |
| E-06 | Donor with zero requests opens `/dashboard` | Recent-requests section hidden entirely (§6.5) | `[PDF]` |
| E-07 | Registration with an already-used email; password ≠ confirm password | Account not created; form-level error. Exact error UX is design territory | `[Constraint]` (uniqueness), `[PDF]` (confirm field) |
| E-08 | Search submitted with no matches | Empty state (§6.10); no donor list shown before any submission (§6.4) | `[PDF]` + `[Confirmed]` §17 |
| E-09 | Payment callback/webhook retries or user double-submits Give Fund | No duplicate funding record for one successful payment (FR-03) | `[Confirmed]` |
| E-10 | Unverified/failed payment appears successful on the client | No funding record marked successful (FR-01/FR-02) | `[Confirmed]` |
| E-11 | Assigned donor removed/blocked mid-flight, or request reaches `done`/`canceled` | Display/retention of assigned-donor info after terminal states, and effect of blocking an assigned donor, unspecified | `[Unresolved]` U-18 |
| E-12 | Reload or deep-link any private route while logged in | Page loads normally; user stays logged in | `[PDF]` §1/§5.3 |
| E-13 | Session expires / user logs out while on a private page | Private content no longer accessible; redirect to login per §11.2 | `[Constraint]` from `[PDF]` §6 rule |
| E-14 | Invalid district–upazila combination selected/submitted | Behaviour unspecified (pairing validation) | `[Unresolved]` U-10 |
| E-15 | Donation date in the past; requester claims own request; editing a `done` request | All unspecified in both sources | `[Unresolved]` U-11, U-05, U-06 |
| E-16 | Avatar upload (ImageBB) fails during registration | Behaviour depends on whether avatar is mandatory | `[Unresolved]` U-08 |

### 13.2 Technical and submission constraints `[PDF]` + `[Confirmed]`

- Secrets (MongoDB credentials, frontend config keys, Stripe secrets, Gemini key) via environment variables; never committed.
- Production must not throw CORS / 404 / 504 errors; live link must work on landing `[PDF]`.
- Commit quotas: ≥20 meaningful client commits, ≥12 server commits (§6.11).
- Original design: similarity to module/conceptual projects risks zero marks `[PDF]`.

### 13.3 Assumptions register `[Constraint]`

| ID | Assumption | Why it is needed |
|---|---|---|
| A-01 | "Recent" requests = most recently **created** first (server `createdAt` descending). | PDF requires "maximum 3 recent" without defining the sort key. |
| A-02 | Timestamps (created-at, funding date) are server-generated at the moment of the event. | Funding date and recency must be trustworthy; client clocks are not. |
| A-03 | Donor search matches the submitted blood group **exactly**; no red-cell compatibility logic. | Keeps faith with BR-08 (no invented matching rules). To be confirmed under U-07. |
| A-04 | Every role/ownership/status rule in §4/§8 is enforced on the backend API, not only by hiding UI. | `[Confirmed]` states this for blocked status; generalised as the only safe reading. |
| A-05 | Assigned donor identity (id + name/email snapshot) is stored on the request at claim time so inprogress rows can display donor name/email `[PDF]`. | Display requirement needs the data; snapshot vs live-join is an architecture choice. |
| A-06 | Funding records are immutable once created (no edit/delete in sources) and keyed idempotently to their Stripe payment. | FR-03 cannot be met without a payment key; no mutation feature is specified. |
| A-07 | HTTP codes other than the confirmed 409 (claim conflict) follow the API design document's conventions (e.g. 401/403/404/422). | Sources name only 409. |

### 13.4 Unresolved decisions register `[Unresolved]`

Each item must be decided before its dependent implementation/acceptance test; none is silently assumed anywhere in this document.

| ID | Decision needed | Blocks |
|---|---|---|
| U-01 | Literal route paths: login, registration, public requests, request details, edit request, search, funding. | Routing, navigation, acceptance tests |
| U-02 | Which donation-status transitions a **volunteer** may perform (from→to pairs), and whether admin status updates are bound by T-3/T-4 actor rules. | Volunteer/admin request management |
| U-03 | Whether **admin** may use Donate/claim flow and create own requests, or is limited to managing existing requests. | Admin dashboard |
| U-04 | Whether **volunteer** may open details and claim via Donate modal. | Volunteer permissions |
| U-05 | Whether a requester may claim **their own** request. | Claim flow (BR-02 preconditions) |
| U-06 | Edit/delete eligibility by status (may `inprogress`/`done`/`canceled` requests be edited or deleted, and by whom; may blood group/date change after assignment?). | Donor/admin request management |
| U-07 | Search semantics: all criteria required or partial; results limited to `donor` role and/or `active` status only; exact-match confirmation (A-03). | Search page |
| U-08 | Avatar: required or optional at registration; accepted formats/size limits; failure behaviour (E-16). | Registration |
| U-09 | Password policy (minimum length/complexity). | Registration/auth |
| U-10 | District↔upazila pairing validation on registration, profile, search, and request creation. | Geo selectors |
| U-11 | Donation date/time validation (past dates allowed? timezone semantics?). | Request creation |
| U-12 | Statistic definitions: "total donors" (all users vs `donor` role only) and "total funding" (sum of amounts vs count of records). | Admin/volunteer dashboards, acceptance |
| U-13 | Funding details: currency, amount entry/minimum, contributor-name source, funding-date definition, blocked users allowed to fund? | Funding page/Stripe |
| U-14 | Contact form: fields, delivery (stored? emailed?), and the contact number/address to display. | Home page |
| U-15 | Chatbot access (public/authenticated) and placement (widget/page); persistence, language, limits. | Chatbot |
| U-16 | Pagination page size (my-requests, all-users) where pagination is implemented. | Dashboard tables |
| U-17 | District/upazila data delivery format and source snapshot (PDF links `nuhil/bangladesh-geocode` on GitHub; no local file provided). | All geo selectors |
| U-18 | Effect of blocking a donor who is currently assigned to an `inprogress` request (assignment retained/released?); donor-info display at terminal states (E-11). | Admin user mgmt, lifecycle |
| U-19 | Exact editable field set on the profile page (incl. avatar replacement, blood-group change effects on search). | Profile |
| U-20 | Featured-section content on the home page (open by design `[PDF]`; recorded for completeness, non-blocking). | Home page design |

---

## 14. Acceptance Criteria

A build passes when every criterion below is demonstrably true. IDs are referenced by later test/design documents.

### 14.1 Authentication and accounts

- [ ] AC-01 A visitor can register with name, email, avatar (ImageBB), blood group (8-value enum), district, upazila, password + confirm password; the account is created with role `donor` and status `active` (§5.1).
- [ ] AC-02 A registered user can log in with email + password; login and registration pages cross-link (§5.2).
- [ ] AC-03 Reloading or deep-linking any private route while logged in keeps the user logged in and renders the page without error (§5.3).
- [ ] AC-04 Unauthenticated access to donation-request details redirects to login (§11.2).
- [ ] AC-05 Profile page shows name, email, avatar, district, upazila, blood group; edit→save round-trip persists changes and re-locks the form; **email cannot be edited** (§5.6).
- [ ] AC-06 No email-verification, password-reset, or social-login flow is present (§12).

### 14.2 Donation requests and lifecycle

- [ ] AC-07 An active donor can create a request with all §8.1 fields; requester name/email are read-only from the session; stored status is `pending` regardless of client input (BR-01).
- [ ] AC-08 A blocked donor cannot create a request, and the rejection comes from the backend (BR-05).
- [ ] AC-09 Two (concurrent) claim attempts on one `pending` request yield exactly one assignment + `inprogress`; the loser receives HTTP 409 (BR-02, E-01).
- [ ] AC-10 Claiming a non-`pending` request is rejected; `done`/`canceled` requests can never be claimed (BR-06).
- [ ] AC-11 Only the assigned donor can mark `inprogress → done` and `inprogress → canceled`; other actors are rejected by the backend (BR-03, E-05).
- [ ] AC-12 Donors see/edit/delete only their own requests; deletion requires the confirmation modal (BR-04, BR-07).
- [ ] AC-13 Public requests page shows pending requests only, each with recipient name, location, blood group, date, time, View button (§6.2).

### 14.3 Dashboards and roles

- [ ] AC-14 Donor `/dashboard` shows a welcome with the donor's name and at most 3 of their most recent requests; the section is hidden with zero requests; "view my all request" navigates to `/dashboard/my-donation-requests` (§6.5).
- [ ] AC-15 My-requests page lists all of the donor's requests with status filter (`pending/inprogress/done/canceled`) and pagination or full single-table listing (§6.5).
- [ ] AC-16 Admin `/dashboard` shows welcome + total donors, total funding, total donation requests cards with icons (definitions per U-12 resolution).
- [ ] AC-17 Admin `/dashboard/all-users` lists users (avatar, email, name, role, status) with `active/blocked` filter; block/unblock and make-volunteer/make-admin actions work and persist.
- [ ] AC-18 Admin can manage any user's requests on `/dashboard/all-blood-donation-request`; volunteer on the same route can view/filter and update status only — the backend rejects volunteer create/edit/delete and all user-management attempts (BR-04, §4).
- [ ] AC-19 The first admin is bootstrap-able by a manual role edit in MongoDB; no admin self-registration exists (§3.3).
- [ ] AC-20 Role-restricted dashboard URLs entered directly by the wrong role expose no data (§11.2).

### 14.4 Search, funding, chatbot

- [ ] AC-21 Search page shows no donors before submission; after submitting blood group/district/upazila it lists matching donors (semantics per U-07 resolution) (§6.4).
- [ ] AC-22 Funding page (login-required) lists contributor name, amount, date; Give Fund completes a Stripe payment; a funding record exists **only** after backend-verified success, exactly once per payment (FR-01…FR-03).
- [ ] AC-23 Admin and volunteer dashboards display total funding consistent with the funding records (U-12 definition).
- [ ] AC-24 Chatbot answers eligibility/preparation/process/aftercare questions understandably, never diagnoses, and directs users to healthcare professionals for personal advice; the Gemini key is server-side only (AI-01…AI-03).

### 14.5 UI, layout, and submission quality

- [ ] AC-25 Home page (`/`): navbar switches correctly pre/post login; hero buttons navigate to registration and search; featured section, contact section (form + number), and themed footer present (§6.1).
- [ ] AC-26 Dashboard is sidebar-based and fully responsive (mobile/tablet/desktop); cards uniform; contrast/spacing consistent; loading/empty/error states exist; Motion animations are purposeful (§6.10).
- [ ] AC-27 Production deployment: no CORS/404/504 errors; every route survives reload (§6.11).
- [ ] AC-28 ≥20 meaningful client commits and ≥12 server commits with descriptive messages; README contains name, purpose, live URL, key features, packages (§6.11).
- [ ] AC-29 All secrets (DB, Stripe, Gemini, frontend keys) come from environment variables; no credentials in the repositories (§6.11).

---

*End of requirements specification. Open items U-01…U-20 (§13.4) require stakeholder decisions before the dependent design/implementation work; conflicts C-01…C-11 (§1.5) record where the PDF and confirmed decisions diverged and which source prevailed.*
