<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Vellure Vendor Portal & Administration Console — Certified AI Memory

Next.js 16.3 (`next@^16.3.4`), React 19 (`react@^19.2.4`), Tailwind CSS v4 (`tailwindcss@^4`, `@tailwindcss/postcss@^4`), TanStack React Query v5 (`@tanstack/react-query@^5.102.8`), Zod v4 (`zod@^4.5.4`), Lucide icons (`lucide-react@^1.7.0`), `clsx@^2.1.1`, TypeScript 5 (`strict: true`, path alias `@/* -> ./src/*`). Runs on **port `3001`** (`next dev -p 3001`, `next start -p 3001`).

## Memory Map (Read These Instead of Scanning Source)

| Document | Scope |
| --- | --- |
| [COMPONENTS.md](COMPONENTS.md) | Component guidance, reuse boundaries, and high-level UI index |
| [FUNCTIONS.md](FUNCTIONS.md) | Complete index of formatters, validators, RBAC, API transport, chart & India helpers |
| [THEMES_AND_FORMATS.md](THEMES_AND_FORMATS.md) | CSS tokens (`globals.css`, `portal.css`, `workspace.css`), fonts, accessibility, INR/paise, GST/PAN/IFSC/PIN/phone |
| [src/app/ROUTES.md](src/app/ROUTES.md) | `src/proxy.ts`, page routes (`/login`, `/register`, `/session/renew`, `/admin/*`, `/vendor/*`, `/local-marketplace`), all `/api/**` BFF handlers |
| [src/components/COMPONENTS.md](src/components/COMPONENTS.md) | Components directory index pointing to [src/components/portal/PORTAL.md](src/components/portal/PORTAL.md) |
| [src/components/portal/PORTAL.md](src/components/portal/PORTAL.md) | Every component, hook, provider, props interface, default, and permission gate in `src/components/portal/` |
| [src/features/FEATURES.md](src/features/FEATURES.md) | Every file in `src/features/content/`, `dashboard/`, `local-marketplace/`, `onboarding/` |
| [src/platform/PLATFORM.md](src/platform/PLATFORM.md) | Every type, interface, Zod schema, enum, constant, and function in `src/platform/` and `src/platform/api/` |
| [scripts/SCRIPTS.md](scripts/SCRIPTS.md) | Operational, audit, codegen, and backend-hardening scripts in `scripts/` |
| [tests/TESTS.md](tests/TESTS.md) | Playwright E2E/security/market/pilot test suites and HTTP fixtures in `tests/` |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Delivery boundaries, SOLID design, modular monolith invariants, launch gates |
| [docs/DATA_MODEL.md](docs/DATA_MODEL.md) | Entity relationships, indexes, immutable status/ledger/inventory rules |
| [docs/INDIA_MIGRATION.md](docs/INDIA_MIGRATION.md) | India market localization decisions and backend alignment notes |
| [docs/LOCAL_MARKETPLACE.md](docs/LOCAL_MARKETPLACE.md) | Dev-only `/local-marketplace` loopback pilot console notes |

## Commands & Scripts (`package.json`)

- `npm run dev` — `next dev -p 3001` (use `-- --hostname 127.0.0.1` for `/local-marketplace` loopback pilot)
- `npm run build` — `next build` (required before running `tests/security.spec.ts` or `playwright.config.ts`)
- `npm run start` — `next start -p 3001`
- `npm run lint` — `eslint` (`eslint-config-next@^16.3.4`)
- `npm run typecheck` — `tsc --noEmit`
- `npm run test:e2e` — `playwright test` (uses `playwright.config.ts` on port `3103` with `VELLURE_DEMO_MODE=true` and `tests/security.spec.ts` spawning port `3101` + mock identity server on `3102`)
- `npm run format` — `prettier --write src tests docs`
- `npm run imports` — `node scripts/organize-imports.mjs`
- `node scripts/audit-market.mjs` — verifies no legacy non-India market strings appear in `src/`, `public/`, or `tests/`
- `node scripts/generate-api-registry.mjs` — regenerates `src/platform/api/endpoints.ts` from `docs/api/vellure_api_reference.md`

## Environment Variables (`.env.example`)

- `VELLURE_DEMO_MODE`: `"true"` enables isolated sample sessions/data; anything else (or omitted) runs in live mode against `VELLURE_API_URL`. Failed live auth **never** falls back to demo mode.
- `VELLURE_API_URL`: Upstream backend base URL (default fallback in `src/platform/api/backend.ts`: `http://localhost:3000/api/v1`).
- `VELLURE_ADMIN_EMAIL`: Sole authorized administrator email in live mode. Must match `user.email` (case-insensitive) AND `user.roles` must include `"SUPER_ADMIN"`.

## Demo Mode vs Live API Architecture

1. **Optimistic Edge Proxy (`src/proxy.ts`)**: Matches `["/vendor/:path*", "/admin/:path*"]`. Skips in demo mode (`VELLURE_DEMO_MODE === "true"`). In live mode, checks only cookie presence: missing `vellure_session` + present `vellure_refresh` -> redirects to `/session/renew?next=...`; missing `vellure_session` -> redirects to `/login`. **Not** a security boundary.
2. **Server Layout & API Verification**:
   - `src/app/vendor/layout.tsx` calls `requireSession("vendor")`; `src/app/admin/layout.tsx` calls `requireSession("admin")`.
   - In demo mode (`demoEnabled()`), `getSession(workspace)` returns a synthetic `demo-owner` (`"Neha Kapoor"`, `"Glow & Grace Salon"`, `demo: true`) with `VENDOR_OWNER` or `SUPER_ADMIN` roles and a fixed permission list.
   - In live mode, `readUser()` (`src/platform/api/auth-server.ts`, wrapped in React `cache()`) reads `vellure_session` cookie, calls `GET ${VELLURE_API_URL}/auth/me`, validates against `userSchema`, and runs `assertPortalIdentity(user)` (`src/platform/api/access-policy.ts`).
   - `sessionFromUser(user, workspace, vendorId)` enforces `user.status === "ACTIVE"`, workspace role membership (`adminRoles` vs `vendorRoles`), and `vendorId` membership in `user.vendorIds`.
3. **BFF Cookie & Token Model**:
   - `vellure_session` (HttpOnly, SameSite=Lax, Secure in production, `maxAge: pair.expiresIn`): opaque access token. Never exposed to client JS.
   - `vellure_refresh` (HttpOnly, SameSite=Lax, Secure in production, `maxAge: 7 * 86400`): refresh token, rotated single-flight via `refreshTokens()` on server + `navigator.locks("vellure-session-refresh")` in client `apiRequest()`.
   - `vellure_vendor` (HttpOnly, SameSite=Lax, `maxAge: 7 * 86400`): active selected `vendorId` validated against `user.vendorIds`.
   - `vellure_locale` (client-readable cookie, `SameSite=Lax`): `"en"` or `"hi"` (defaults to `"en"`).
   - `vellure_demo_application_in` (HttpOnly, SameSite=Strict, `maxAge: 86400`, max 3400 bytes): demo-only onboarding draft/submission persistence.
4. **Two BFF Patterns**:
   - **Portal MVP routes** (`/api/portal/dashboard`, `/api/portal/application`) use `authorize()` and `upstream()` in `src/platform/api-server.ts` (note: `/api/portal/application` and `/api/portal/dashboard` return raw JSON without `{ data }` envelope; `authorize()` checks `getSession("vendor")` + `can(session, permission)`).
   - **Platform & Auth routes** (`/api/auth/*`, `/api/features/[[...segments]]`, `/api/platform/[operation]`, `/api/health/[probe]`) use `src/platform/api/*` (`readUser()`, `backendFetch()`, `backendData()`, `assertOrigin()`, `forwardEndpoint()`) with standard `{ data, meta? }` / `{ error: { code, message, details? } }` envelopes.
5. **Local Marketplace Pilot (`/local-marketplace`)**:
   - Strictly gated by `process.env.NODE_ENV === "development"` AND `isPilotHost(host)` (`localhost`, `127.0.0.1`, `[::1]`). Returns `404` otherwise.
   - Communicates directly from browser to `http://127.0.0.1:4100/api` (`src/features/local-marketplace/client.ts`) with ephemeral in-memory token from `POST /session { role: "admin" }`.

## RBAC & Permissions Summary

- **Vendor roles (`vendorRoles`)**: `"VENDOR_OWNER"`, `"VENDOR_MANAGER"`, `"VENDOR_STAFF"`.
- **Admin roles (`adminRoles`)**: `"SUPER_ADMIN"`, `"OPERATIONS_ADMIN"`, `"FINANCE_ADMIN"`, `"SUPPORT_AGENT"`, `"CONTENT_MANAGER"`, `"MODERATOR"`.
- **Single-admin live rule (`assertPortalIdentity`)**: Any user with an `adminRoles` role is rejected with `403 ADMIN_ACCESS_DENIED` unless `VELLURE_ADMIN_EMAIL` is configured, `user.roles.includes("SUPER_ADMIN")`, and `user.email.toLowerCase() === VELLURE_ADMIN_EMAIL.toLowerCase()`.
- **Client/Server helper `can(session, permission)`**: Returns `true` if `permission === "dashboard.view"`, `session.roles?.includes("SUPER_ADMIN")`, `session.permissions.includes("*")`, or `session.permissions.includes(permission)`.
- **Features scope (`/api/features`)**: Only `SUPER_ADMIN` or `VENDOR_OWNER`. Non-admins are forcibly scoped to `vendorId = context.vendorId`, `placement = "VENDOR_DETAIL"`, cannot `DELETE` or `PUT /reorder`, and cannot access features owned by another `vendorId`.
- **Platform allowlist (`/api/platform/[operation]`)**: `forwardEndpoint` enforces `endpoints` (`src/platform/api/endpoints.ts`), audience checks (`public`, `customer`, `vendor`, `vendor-owner`, `admin`, `admin-vendor`, `customer-vendor`, `webhook` -> 403), `assertOrigin` on non-GET, `vendorId` membership, and path parameter validation (`/^[\p{L}\p{N}_-]+$/u`).

## Implemented vs Placeholder Modules

- **Implemented UI flows**:
  - `/login` (`LoginForm`), `/register` (`RegisterForm`), `/session/renew` (`RenewSession`)
  - `/vendor/dashboard` (`Dashboard` + widgets + `DataTable` + `RevenueChart` + appointment drawer + quick-create dialog)
  - `/vendor/onboarding` (`Onboarding` 4-step wizard with draft save & one-time submission)
  - `/admin/content`, `/admin/content/banners`, `/admin/content/featured`, `/vendor/features` (`FeatureManager` + `FeatureEditor`)
  - `/local-marketplace` (`LocalMarketplace` dev-only loopback pilot admin)
- **Placeholder routes**: All other `/vendor/*` and `/admin/*` pages (including `/vendor/portfolio`, which currently delegates to `/vendor/profile`) render `<ModuleState route={route} detail={...} />`.

