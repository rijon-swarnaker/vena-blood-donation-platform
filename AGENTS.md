# AGENTS.md — Blood Donation Application

## Sources of truth — corrected paths, read before coding

- Assignment: `resources/Assignment-10_CAT_0002.pdf` (not at root).
- Docs: `docs/` (`01-requirements` → `09-implementation-guide`, plus `API_DESIGN.md`, `COLLECTION_SCHEMAS.md`, `DECISIONS.md`, `DEPLOYMENT.md`). Start with `docs/09-implementation-guide.md` §1.2 (approved stack), §2.1 (which doc governs what), §2.2 (read the governing sections for the feature), §2.3 (conflict protocol).
- Docs 01–08 win over doc 09. On any conflict or undecided item (`U-xx`, `D-01`, ❓): stop, state sources + options, ask the user, then record the decision in the governing doc — never choose silently.
- UI: `docs/05-frontend-design.md` + `design/DESIGN_PROMPTS/*.md`; user-supplied Stitch screenshots, when provided, are the primary visual reference. Do not redesign or create new design docs.
- Do not duplicate these docs here; link to the governing section instead.

## Layout

- No root `package.json`/workspace and root is not an app. Two independent npm projects — run every command inside the app folder:
  - `blood-donation-client/` — Next.js 16.5.3 App Router + React 19 + TypeScript + Tailwind v4 (`@/*` → `src/*`).
  - `blood-donation-server/` — Express 5 + TypeScript (ESM, `Node16`) + official `mongodb` driver, no ORM.
- Treat client and server as separate projects/repos (doc 09 §1.5: builds, history, commit quotas per app). Check git status inside the target app before assuming.
- `docs/`, `resources/`, `design/` are reference-only — never imported by either app's build.
- Client uses **multiple root layouts** (no top-level `app/layout.tsx`, each group layout renders the shared `components/shared/RootShell`): public pages (home, about, donation-requests, search-donors, funding, future public routes) must live under `blood-donation-client/src/app/(public)/` to get navbar/footer; only login/register live under `(auth)/` with a bare layout; dashboard pages live under `(dashboard)/dashboard/<role>/` (donor/volunteer/admin-prefixed URLs like `/dashboard/donor/profile`; bare `/dashboard` server-redirects to the session role's home) with the role-based sidebar shell (`components/dashboard/`, gated by Better Auth `useSession`, roles donor/volunteer/admin). A page created outside all groups has no root layout and will fail the build.

## Commands (exact, from each app's `package.json`)

- Windows/PowerShell on this machine: `npm`/`npx` resolve to blocked `.ps1` shims (execution policy) — use `npm.cmd` / `npx.cmd` instead (verified: server `type-check` and client `lint` pass via `npm.cmd`).

Client (`blood-donation-client/`):
- Dev: `npm run dev` (localhost:3000) · Build: `npm run build` · Lint: `npm run lint` (bare `eslint`). No test or typecheck script — use `npx tsc --noEmit` (tsconfig is `noEmit`).

Server (`blood-donation-server/`):
- Dev: `npm run dev` (`nodemon --watch src --ext ts,json --exec tsx src/server.ts`) · Build: `npm run build` (`tsc` → `dist/`) · Typecheck: `npm run type-check` · Prod: `npm start` (`node dist/server.js`).
- `npm test` intentionally exits 1 (“no test specified”) and there are no test files/tooling installed yet (see `docs/08-testing-and-security.md`). Never report tests passing — verify with typecheck/build of touched apps, plus the doc 08 scenario for the feature. If an API contract changed, verify both apps.

## Client gotchas

- This is Next.js 16, not the Next.js from training data: before client code, read the relevant guide in `blood-donation-client/node_modules/next/dist/docs/` and heed deprecations (see `blood-donation-client/AGENTS.md`, auto-written by `next dev` — keep that block). Notable current usage: `LayoutProps<"/">` in `src/app/layout.tsx`.
- Tailwind v4 is wired via the Turbopack CSS loader in `next.config.ts` (`@tailwindcss/turbopack`); `globals.css` uses `@import "tailwindcss"`. Don't add a PostCSS/Tailwind v3 config.
- Current client is still scaffold: `src/app/page.tsx` is the `create-next-app` starter and only shared components are `NavBer.tsx`/`Footer.tsx` under `src/components/shared/`. Don't treat starter page/classes as approved design.
- Approved target stack (doc 09 §1.2: shadcn/ui, Motion, Zod, Better Auth, …) is **not installed yet** — client deps are only `next`/`react`/`react-dom`. Check `package.json` before importing anything; adding a dependency needs stated reason + user approval.

## Server gotchas

- Entrypoint: `src/server.ts` connects MongoDB first, then `app.listen(5000)` — the port is hard-coded 5000 even though `config/env.ts` parses `PORT`. `src/app.ts` mounts routes at `/api/v1` + `globalErrorHandler` (root `GET /` is a health string).
- ESM + Node16: relative imports in `.ts` sources must end in `.js` (e.g. `import app from "./app.js"`). Omitting the extension breaks `tsx`/`tsc` resolution.
- Module pattern per feature: `src/modules/<name>/<name>.{route,controller,service,model}.ts` — model owns MongoDB access (`db.collection<T>(...)` from the singleton in `config/db.ts`, database `BloodBank_db`); controller adapts HTTP; service owns business rules. No layer reaches past its neighbour.
- Only `donations` and `funds` are mounted in `src/routes/index.ts`. `src/modules/user/*` files exist but are 0-byte and unmounted — there is no auth/user API yet. Don't assume routes/endpoints beyond what's wired.
- Env: `blood-donation-server/.env` (gitignored, no `.env.example` exists) currently defines only `PORT`, `NODE_ENV`, `DATABASE_URL`. `src/config/env.ts` is the single typed read point (`dotenv.config()`); add new vars there, never scatter `process.env`, never hard-code secrets. The client currently has no `.env`/API-base config — don't invent one without checking doc 06/02.

## Hard constraints (doc 09 §§5–9 govern)

- Server is the only trusted component: it alone talks to MongoDB and providers (Stripe, Gemini, ImageBB — backend service files only). Client must never contain a secret, DB call, or provider key.
- Every new/changed endpoint: Zod validation on the server (frontend mirrors for UX only) and server-side auth chain in order — auth → role → blocked → ownership. Never trust role/status/identity/amounts from the client; UI hiding is not authorization.
- Never add a framework/ORM/UI/state library, endpoint, folder, or schema shape beyond docs 01–03/06 without asking first. Search `shared/`/`ui/`/`lib/`/the owning module before creating a component/helper — no duplicates.
- When a decision changes a doc 06 shape, doc 03 field, or permission rule, update that doc in the same task so code and docs don't diverge.
