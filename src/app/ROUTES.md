# Application Routes, Middleware & BFF API Handlers (`src/app/` & `src/proxy.ts`)

Verified documentation of `src/proxy.ts`, every Next.js App Router layout/page, and every `/api/**` Route Handler. See [src/components/portal/PORTAL.md](../components/portal/PORTAL.md) for `Shell`, `PortalProvider`, `ModuleState`, `LoginForm`, and `RegisterForm`, and [src/features/FEATURES.md](../features/FEATURES.md) for feature pages.

---

## 1. Edge Proxy (`src/proxy.ts`)

- **Exports**: `proxy(request: NextRequest)`, `config = { matcher: ["/vendor/:path*", "/admin/:path*"] }`.
- **Behavior (optimistic routing only; NOT a security boundary)**:
  1. If `process.env.VELLURE_DEMO_MODE === "true"`, passes through (`NextResponse.next()`).
  2. If `!cookies.has("vellure_session") && cookies.has("vellure_refresh")`, redirects (`307`) to `/session/renew?next=<pathname+search>`.
  3. If `!cookies.has("vellure_session")`, redirects (`307`) to `/login`.
  4. Otherwise passes through; real auth/RBAC verification happens in `vendor/layout.tsx`, `admin/layout.tsx`, and API routes.

---

## 2. Root & Auth Pages

| Route | File | Behavior |
| --- | --- | --- |
| `/` | `src/app/layout.tsx` | Sets `<html lang="en-IN">` (`MARKET_CONFIG.localization.defaultLocale`), `<body suppressHydrationWarning>`, imports `./globals.css` and `./portal.css`. Metadata: `"Vellure · Partner Workspace"`. |
| `/` | `src/app/page.tsx` | Server redirect to `"/vendor/dashboard"`. |
| `/login` | `src/app/login/page.tsx` | `dynamic = "force-dynamic"`. If `NODE_ENV === "development"` and `isPilotHost(headers.get("host"))`, renders a banner link to `/local-marketplace`. Renders `<LoginForm demo={demoEnabled()} />`. |
| `/register` | `src/app/register/page.tsx` | Renders `<RegisterForm />`. |
| `/session/renew` | `src/app/session/renew/page.tsx` | Client component `RenewSession`. Calls `refreshSession()` (`POST /api/auth/refresh`) on mount. Validates `?next` against `/^\/(vendor|admin)(\/|$)/` (without `\`) and redirects via `window.location.replace(target)` (fallback `/vendor/dashboard`). Displays error + `/login` link on failure. |
| `/local-marketplace` | `src/app/local-marketplace/page.tsx` | `robots: { index: false, follow: false }`. Imports `./workspace.css`. Calls `notFound()` unless `NODE_ENV === "development"` AND `isPilotHost(host)`. Renders `<LocalMarketplace />`. |

---

## 3. Vendor Workspace (`src/app/vendor/*`)

- **`src/app/vendor/layout.tsx`**: `dynamic = "force-dynamic"`. Calls `await requireSession("vendor")`, wraps children in `<PortalProvider session={session} initialLocale={await getLocale()}><Shell>{children}</Shell></PortalProvider>`.
- **`src/app/vendor/error.tsx`**: Client boundary rendering `<Card><EmptyState title="Something interrupted your workspace" action={<Button onClick={reset}>Try again</Button>} /></Card>`.
- **`src/app/vendor/loading.tsx`**: Re-exports `Skeleton` from `@/components/portal/ui`.

| Route | File | Target / Permission | Implementation |
| --- | --- | --- | --- |
| `/vendor/dashboard` | `src/app/vendor/dashboard/page.tsx` | `dashboard.view` (layout-gated) | Re-exports `@/features/dashboard/dashboard` |
| `/vendor/onboarding` | `src/app/vendor/onboarding/page.tsx` | `vendor.edit` (checked inside component) | Re-exports `@/features/onboarding/onboarding` |
| `/vendor/features` | `src/app/vendor/features/page.tsx` | `VENDOR_OWNER` or `SUPER_ADMIN` via API | `<FeatureManager initialPlacement="VENDOR_DETAIL" />` |
| `/vendor/calendar` | `src/app/vendor/calendar/page.tsx` | `appointment.view` | `requireSession("vendor")` + `can()` -> `<ModuleState route={/vendor/calendar} />` |
| `/vendor/inquiries` | `src/app/vendor/inquiries/page.tsx` | `appointment.view` | Alias route -> `<ModuleState route={/vendor/appointments} />` |
| `/vendor/portfolio` | `src/app/vendor/portfolio/page.tsx` | `vendor.view` | Alias route -> `<ModuleState route={/vendor/profile} />` (placeholder only; no upload/publishing live here) |
| `/vendor/profile` | `src/app/vendor/profile/page.tsx` | `vendor.view` | `<ModuleState route={/vendor/profile} />` |
| `/vendor/reviews` | `src/app/vendor/reviews/page.tsx` | `review.reply` | `<ModuleState route={/vendor/reviews} />` |
| `/vendor/settings` | `src/app/vendor/settings/page.tsx` | `vendor.view` | `<ModuleState route={/vendor/settings} />` |
| `/vendor/[...slug]` | `src/app/vendor/[...slug]/page.tsx` | Per `vendorRoutes` entry | Matches `vendorRoutes` (`path` or `/vendor/${slug[0]}`) and `vendorChildren` for 2-segment paths (`max 2 segments`, else `notFound()`). Checks `requireSession("vendor")` + `can(session, route.permission)` -> `<ModuleState route={route} detail={slug[1]} />`. |

**Registered `vendorRoutes` (all phase placeholders except `dashboard`, `onboarding`, `features`)**:
- `dashboard` (P2, `dashboard.view`), `appointments` (P3, `appointment.view`), `calendar` (P3, `appointment.view`), `orders` (P4, `order.view`), `services` (P2, `catalog.edit`), `products` (P4, `catalog.edit`), `inventory` (P4, `catalog.edit`), `staff` (P2, `staff.edit`), `branches` (P2, `branch.edit`), `customers` (P7, `customer.view`), `promotions` (P5, `promotion.create`), `reviews` (P5, `review.reply`), `finance` (P5, `finance.view`), `analytics` (P5, `finance.view`), `profile` (P9, `vendor.view`), `notifications` (P9, `vendor.view`), `support` (P9, `vendor.view`), `settings` (P9, `vendor.view`), `features` (P9, `vendor.view`).
- **`vendorChildren`**: `appointments/[id]`, `orders/[id]`, `services/new`, `services/[id]`, `products/new`, `products/[id]`, `staff/new`, `staff/[id]`, `branches/new`, `branches/[id]`, `customers/[id]`, `promotions/new`, `promotions/[id]`, `finance/transactions`, `finance/payouts`, `finance/invoices`.

---

## 4. Admin Console (`src/app/admin/*`)

- **`src/app/admin/layout.tsx`**: `dynamic = "force-dynamic"`. Calls `await requireSession("admin")`, wraps children in `<PortalProvider session={session} initialLocale={await getLocale()}><Shell>{children}</Shell></PortalProvider>`.
- **`src/app/admin/error.tsx`**: Re-exports `@/app/vendor/error`.
- **`src/app/admin/loading.tsx`**: Re-exports `Skeleton` from `@/components/portal/ui`.

| Route | File | Target / Permission | Implementation |
| --- | --- | --- | --- |
| `/admin/content` | `src/app/admin/content/page.tsx` | `SUPER_ADMIN` / `VENDOR_OWNER` via API | `<FeatureManager />` |
| `/admin/content/banners` | `src/app/admin/content/banners/page.tsx` | `SUPER_ADMIN` / `VENDOR_OWNER` via API | `<FeatureManager initialPlacement="HOME_HERO" />` |
| `/admin/content/featured` | `src/app/admin/content/featured/page.tsx` | Same as `/admin/content` | Re-exports `../page` |
| `/admin/dashboard` | `src/app/admin/dashboard/page.tsx` | `dashboard.view` | `<ModuleState route={/admin/dashboard} />` |
| `/admin/vendors` | `src/app/admin/vendors/page.tsx` | `vendor.view` | `<ModuleState route={/admin/vendors} />` |
| `/admin/categories` | `src/app/admin/categories/page.tsx` | `vendor.view` | Alias -> `<ModuleState route={/admin/catalog/categories} />` |
| `/admin/inquiries` | `src/app/admin/inquiries/page.tsx` | `appointment.view` | Alias -> `<ModuleState route={/admin/appointments} />` |
| `/admin/queue` | `src/app/admin/queue/page.tsx` | `vendor.view` | Alias -> `<ModuleState route={/admin/moderation} />` |
| `/admin/[...slug]` | `src/app/admin/[...slug]/page.tsx` | Per `adminRoutes` entry | Matches `adminRoutes` and `adminChildren` (`max 2 segments`, else `notFound()`). Checks `requireSession("admin")` + `can(session, route.permission)` -> `<ModuleState route={route} detail={slug[1]} />`. |

**Registered `adminRoutes` (all Phase 6 placeholders except `content` / `content/banners` / `content/featured`)**:
- `dashboard` (`dashboard.view`), `vendors` (`vendor.view`), `branches` (`vendor.view`), `catalog/categories` (`vendor.view`), `catalog/brands` (`vendor.view`), `catalog/services` (`vendor.view`), `catalog/products` (`vendor.view`), `appointments` (`appointment.view`), `orders` (`order.view`), `customers` (`customer.view`), `reviews` (`vendor.view`), `moderation` (`vendor.view`), `transactions` (`finance.view`), `refunds` (`finance.view`), `commissions` (`finance.view`), `payouts` (`finance.view`), `promotions` (`vendor.view`), `coupons` (`vendor.view`), `content` (`content.edit`), `notifications` (`vendor.view`), `support` (`vendor.view`), `disputes` (`vendor.view`), `locations` (`vendor.view`), `service-areas` (`vendor.view`), `analytics` (`vendor.view`), `users` (`admin.manage`), `roles` (`admin.manage`), `permissions` (`admin.manage`), `audit-logs` (`admin.manage`), `settings` (`admin.manage`).
- **`adminChildren`**: `vendors/applications`, `vendors/[id]`, `customers/[id]`, `content/banners`, `content/featured`.

---

## 5. BFF API Route Handlers (`src/app/api/**`)

### Auth Routes (`src/app/api/auth/*`)

| Endpoint | Methods | Security & Validation | Upstream & Response Contract |
| --- | --- | --- | --- |
| `/api/auth/login` | `POST` | `assertOrigin(request)`; body validated with `loginSchema` (`identifier`, `password`, optional `device`, `platform`) -> `422 VALIDATION_ERROR`. Checks `workspaceFor(pair.user)` -> `403 WORKSPACE_ACCESS_DENIED`; `saveTokens(pair)` runs `assertPortalIdentity`. | `POST /auth/login` (`tokenSchema`). Sets HttpOnly `vellure_session`, `vellure_refresh`, `vellure_vendor`. Returns `{ data: { user, redirect } }` (`Cache-Control: no-store`). |
| `/api/auth/register` | `POST` | `assertOrigin(request)`; body validated with `registerSchema` (`role` locked to `"VENDOR_OWNER"`) -> `422 VALIDATION_ERROR`. Calls `saveTokens(pair)`. | `POST /auth/register` (`tokenSchema`). Returns `201 { data: { user, redirect } }` (`Cache-Control: no-store`). |
| `/api/auth/logout` | `POST` | `assertOrigin(request)`; reads `cookieContext()`. | Calls `POST /auth/logout` with current token (or `refreshTokens()` on 401/missing access token), then calls `clearTokens()`. Returns `{ data: { message: "Signed out." } }`. |
| `/api/auth/me` | `GET` | `readUser()` (requires `vellure_session`, calls `GET /auth/me` + `assertPortalIdentity`). | Returns `{ data: ApiUser }` (`Cache-Control: no-store`). |
| `/api/auth/refresh` | `POST` | `assertOrigin(request)`. First tries `readUser()` (handles multi-tab post-rotation); on `401`, calls single-flight `refreshTokens()`. On `401` failure, calls `clearTokens()`. | `POST /auth/refresh` (`tokenSchema`). Returns `{ data: { user, redirect } }` (`Cache-Control: no-store`). |
| `/api/auth/vendor` | `POST` | `assertOrigin(request)`, `readUser()`. Validates `typeof body.vendorId === "string" && user.vendorIds.includes(body.vendorId)` -> `403 VENDOR_ACCESS_DENIED`. | Sets `vellure_vendor` HttpOnly cookie (`maxAge: 7 * 86400`). Returns `{ data: { vendorId } }`. |

### Features CMS Proxy (`src/app/api/features/[[...segments]]/route.ts`)

- **Methods**: `GET`, `POST`, `PATCH`, `PUT`, `DELETE`.
- **Auth & Tenant Scope**:
  1. `readUser()`; requires `SUPER_ADMIN` or `VENDOR_OWNER` (else `403 FORBIDDEN`).
  2. Non-admin requires `context.vendorId = context.vendorId || user.vendorIds[0]` in `user.vendorIds` (else `403 VENDOR_REQUIRED`).
  3. Validates `segments`: max 2 segments; `segments[0]` must be omitted, `"preview"`, `"reorder"`, or UUID (`404 NOT_FOUND`).
  4. Non-GET requires `assertOrigin(request)`.
  5. Non-admin accessing `/api/features/:id` (`GET`/`PATCH`) pre-fetches `GET /features/admin/:id` and verifies `feature.vendorId === context.vendorId` (`403 FORBIDDEN`).
  6. Non-admin `POST` / `PATCH` overwrites `vendorId: context.vendorId` and `placement: "VENDOR_DETAIL"`.
- **Operation Mapping**:
  - `GET /api/features` -> `GET /features/admin/list?...` (non-admin forces `vendorId`)
  - `GET /api/features/preview` -> `GET /features?...` (non-admin forces `vendorId`)
  - `GET /api/features/:id` -> `GET /features/admin/:id`
  - `POST /api/features` -> `POST /features` (validates `featureInputSchema`)
  - `PATCH /api/features/:id` -> `PATCH /features/:id` (validates `featureInputSchema`)
  - `PATCH /api/features/:id/toggle` -> `PATCH /features/:id/toggle`
  - `PUT /api/features/reorder` -> `PUT /features/reorder` (`SUPER_ADMIN` only; `{ items: [{ id: uuid, sortOrder: int>=0 }] }`, 1..100 items)
  - `DELETE /api/features/:id` -> `DELETE /features/:id` (`SUPER_ADMIN` only)
- **Errors**: `ZodError` mapped to `422 VALIDATION_ERROR`; forwards upstream JSON & status with `Cache-Control: private, no-store`.

### Platform Endpoint Allowlist Proxy (`src/app/api/platform/[operation]/route.ts`)

- **Methods**: `GET`, `POST`, `PATCH`, `PUT`, `DELETE`.
- **Behavior**: Delegates directly to `forwardEndpoint(request, operation)` (`src/platform/api/endpoint-server.ts`), routing any of the 79 allowlisted keys in `src/platform/api/endpoints.ts`.

### Health Probes (`src/app/api/health/[probe]/route.ts`)

- **Method**: `GET`.
- **Behavior**: `probe` must be `"status" | "liveness" | "readiness"` (else `404 NOT_FOUND`). Calls `backendFetch(probe === "status" ? "/health" : "/health/" + probe, {}, { root: true })`. Returns `200` or `503` with `{ data: { available: boolean, status: number } }` (`Cache-Control: no-store`).

### Portal MVP Routes (`src/app/api/portal/*`)

| Endpoint | Methods | Auth & Checks | Demo Mode vs Live Behavior |
| --- | --- | --- | --- |
| `/api/portal/dashboard` | `GET` | `authorize("dashboard.view")` (`401`/`403`). Validates `period` in `["Today", "7 days", "30 days", "12 months"]`; in demo mode validates `branchId` in `["all", "sector17", "indiranagar"]` (`400`). | Demo: returns raw `demoDashboard(period, branchId)` (`Cache-Control: private, no-store`). Live: `upstream("/vendor/dashboard?...")`. |
| `/api/portal/application` | `GET` | `authorize("vendor.view")` (`401`/`403`). | Demo: parses `vellure_demo_application_in` cookie or returns `null`. Live: `upstream("/vendor/application")`. |
| `/api/portal/application` | `POST` | `sameOrigin(request)` (`403`), `authorize("vendor.edit")` (`401`/`403`). Validates `body.submit` boolean and `body.data` against `onboardingDraftSchema` (`submit === false`) or `onboardingSchema` (`submit === true`) -> `400`. | Demo: rejects `409` if already `"SUBMITTED"`, checks serialized JSON `<= 3400` bytes (`400`), sets `vellure_demo_application_in` (`httpOnly`, `sameSite: "strict"`, `maxAge: 86400`), returns `VendorApplication` (`id: "DEMO-APP-001"`). Live: `upstream("/vendor/application", { method: "POST", body })`. |


## Catalogue administration
- /admin/catalog (also /admin/catalog/categories, /admin/catalog/services, /admin/catalog/styles, /admin/locations, /admin/categories) reuses CatalogueManager with appropriate initial tab. Authenticated SUPER_ADMIN only.
- /api/admin/catalog/[...segments]: GET/POST resource, PATCH/DELETE resource/id, GET approved catalogue photo by safe filename. Authenticates via readUser, verifies SUPER_ADMIN, requires same-origin mutations and forwards to Nest backend. DELETE is backend soft-deactivation; no hard delete.
- /local-marketplace (development-only loopback): selected Catalogue management tab uses the same UI, existing local operator session and local backend.
