# Functions Reference

Complete verified reference of every exported (and key internal) function across `src/platform/`, `src/platform/api/`, `src/features/`, and `src/components/portal/` (see [src/components/portal/PORTAL.md](src/components/portal/PORTAL.md) for UI components/hooks and [src/platform/PLATFORM.md](src/platform/PLATFORM.md) for schemas/types).

---

## 1. Formatters (`src/platform/format.ts` & `src/features/local-marketplace/client.ts`)

| Function | Signature | Behavior & Exact Details |
| --- | --- | --- |
| `address` | `(value: Pick<OnboardingInput, "address" \| "addressLine2" \| "landmark" \| "city" \| "district" \| "state" \| "postalCode">) => string` | Joins non-empty parts with `", "`: `[address, addressLine2, landmark, city, district !== city ? district : "", "${subdivisionName ?? state} ${postalCode}".trim(), "India"]`. Looks up `INDIA_SUBDIVISIONS` by `code`. |
| `number` | `(value: number) => string` | Formats integer/decimal with `new Intl.NumberFormat("en-IN")` (Indian numbering system, e.g. `1250000` -> `"12,50,000"`). |
| `money` | `(value: Money, locale: Locale = "en") => string` | Formats `value.amount / 100` using `new Intl.NumberFormat(LANGUAGES[locale].locale, { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 })`. Example: `{ amount: 12500000, currency: "INR" }` -> `"₹1,25,000"`; `{ amount: 129950, currency: "INR" }` -> `"₹1,299.5"`. |
| `date` | `(value: string, locale: Locale = "en", options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) => string` | Formats ISO timestamp in `Asia/Kolkata` timezone (`LANGUAGES[locale].locale`). Example: `"2026-09-06T20:00:00Z"` -> `"7 September 2026"`. |
| `time` | `(value: string, locale: Locale = "en") => string` | Calls `date(value, locale, { hour: "2-digit", minute: "2-digit", hour12: true })` in `Asia/Kolkata`. |
| `formatPaise` | `(paise: number) => string` (`src/features/local-marketplace/client.ts`) | Formats integer paise via `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 })` on `paise / 100`. |

---

## 2. India Market & Monetary Wire Helpers

### `src/platform/market.ts`
| Function | Signature | Behavior |
| --- | --- | --- |
| `normalizeMobile` | `(value: string) => string` | Strips `[\s()-]` from `value`; if result starts with `"+91"`, returns as-is, else prepends `"+91"`. |
| `isMobile` | `(value: string) => boolean` | Calls `normalizeMobile(value).slice(3)` (length of `"+91"`) and tests `/^[6-9]\d{9}$/`. Accepts `"9876543210"`, `"+91 98765 43210"`, `"6987654321"`; rejects `"1234567890"`, `"+1 9876543210"`, 9- or 11-digit strings. |
| `maskAccountNumber` | `(value: string) => string` | Returns `` `•••• •••• ${value.slice(-4)}` ``. |

### `src/platform/api/contracts.ts`
| Function | Signature | Behavior |
| --- | --- | --- |
| `fromApiAmount` | `(value: string, currency: string) => Money` | Enforces `currency === "INR"` (else throws `ApiError(502, "UNSUPPORTED_CURRENCY", ...)`). Enforces `/^\d+\.\d{2}$/` (else throws `ApiError(502, "INVALID_AMOUNT", ...)`). Uses `BigInt` math (`BigInt(whole) * 100n + BigInt(fraction)`) to avoid floating-point errors, bounds-checks `<= BigInt(Number.MAX_SAFE_INTEGER)`, returns `{ amount: Number(paisa), currency: "INR" }`. |
| `toApiAmount` | `(value: Money) => string` | Validates `Number.isSafeInteger(value.amount) && value.amount >= 0` (else throws `Error("Invalid paisa amount")`). Returns `` `${Math.floor(value.amount / 100)}.${String(value.amount % 100).padStart(2, "0")}` ``. |

---

## 3. RBAC, Session & Access Policy Functions

### `src/platform/domain.ts`
- `can(session: Session, permission: Permission): boolean`
  - Returns `true` if `permission === "dashboard.view"` OR `session.roles?.includes("SUPER_ADMIN")` OR `session.permissions.includes("*")` OR `session.permissions.includes(permission)`.

### `src/platform/api/contracts.ts`
- `workspaceFor(user: ApiUser): Workspace | null`
  - Returns `"admin"` if any role in `user.roles` is in `adminRoles`, else `"vendor"` if any role is in `vendorRoles`, else `null`.
- `sessionFromUser(user: ApiUser, workspace: Workspace, vendorId?: string): Session | null`
  - Returns `null` if `user.status !== "ACTIVE"` OR user lacks any role matching `workspace` (`adminRoles` for `"admin"`, `vendorRoles` for `"vendor"`).
  - If `vendorId` is passed and `!user.vendorIds.includes(vendorId)`, returns `null`.
  - Otherwise returns `Session` with `name: "${user.firstName} ${user.lastName}".trim()`, `vendorId: vendorId || user.vendorIds[0]`, `demo: false`.

### `src/platform/api/access-policy.ts` (Server-only)
- `assertPortalIdentity(user: ApiUser): void`
  - Throws `ApiError(403, "ACCOUNT_INACTIVE", ...)` if `user.status !== "ACTIVE"`.
  - If `user.roles` contains any `adminRoles` member: checks `process.env.VELLURE_ADMIN_EMAIL?.trim().toLowerCase()`. Throws `ApiError(403, "ADMIN_ACCESS_DENIED", ...)` unless `administrator` is non-empty, `user.roles.includes("SUPER_ADMIN")`, AND `user.email?.toLowerCase() === administrator`.
  - Else if `user.roles` has no `vendorRoles` member: throws `ApiError(403, "WORKSPACE_ACCESS_DENIED", ...)`.

### `src/platform/server-session.ts` (Server-only)
- `demoEnabled(): boolean` — returns `process.env.VELLURE_DEMO_MODE === "true"`.
- `getSession(workspace: Workspace): Promise<Session | null>`:
  - If `demoEnabled()`, returns synthetic demo `Session` (`id: "demo-owner"`, `name: "Neha Kapoor"`, `businessName: "Glow & Grace Salon"`, `businessLocation: "Chandigarh, India"`, `demo: true`, `roles: ["SUPER_ADMIN"] | ["VENDOR_OWNER"]`, and fixed workspace permissions).
  - Otherwise calls `readUser()`, reads `vellure_vendor` cookie (only when `workspace === "vendor"`), and returns `sessionFromUser(user, workspace, vendorId)`. Swallows `ApiError` with status `401` or `403` (returning `null`); rethrows other errors.
- `requireSession(workspace: Workspace): Promise<Session>`:
  - Calls `getSession(workspace)`. If `null`: if `!jar.has("vellure_session") && jar.has("vellure_refresh")` redirects to `/session/renew?next=/${workspace}/dashboard`; else redirects to `/login`.

### `src/platform/server-locale.ts` (Server-only)
- `getLocale(): Promise<Language>` — reads `vellure_locale` cookie; returns matching language from `["en", "hi"]` or defaults to `"en"`.

---

## 4. Server Auth, Transport & BFF Functions

### `src/platform/api/auth-server.ts`
| Function | Behavior |
| --- | --- |
| `readUser()` | React `cache()`-memoized per request. Reads `cookieContext()`; throws `ApiError(401, "AUTH_UNAUTHORIZED")` if no `token`. Calls `backendData("/auth/me", userSchema, {}, context)`, runs `assertPortalIdentity(user)`, returns `ApiUser`. |
| `saveTokens(pair: TokenPair)` | Runs `assertPortalIdentity(pair.user)`. Sets `vellure_session` (`maxAge: pair.expiresIn`), `vellure_refresh` (`maxAge: 604800`), and `vellure_vendor` (preserves previous cookie if in `pair.user.vendorIds`, else `pair.user.vendorIds[0]`, else deletes cookie). All `httpOnly: true`, `sameSite: "lax"`, `secure: NODE_ENV === "production"`, `path: "/"`. |
| `clearTokens()` | Deletes `vellure_session`, `vellure_refresh`, `vellure_vendor`, `vellure_demo_application`, `vellure_demo_application_in`. |
| `authRedirect(user: ApiUser)` | Uses `workspaceFor(user)`: if `"vendor"` and `user.vendorIds.length === 0` -> `"/vendor/onboarding"`; if workspace exists -> `"/${workspace}/dashboard"`; else `"/login?error=workspace"`. |
| `refreshTokens()` | Deduplicates concurrent calls per `refreshToken` using in-memory `Map<string, Promise<TokenPair>>` (`rotations`). Throws `401` if `vellure_refresh` cookie missing. Posts `{ refreshToken }` to `/auth/refresh`, validates `tokenSchema`, saves tokens via `saveTokens(pair)`. |

### `src/platform/api/backend.ts`
| Function | Behavior |
| --- | --- |
| `apiBase()` | Returns `(process.env.VELLURE_API_URL \|\| "http://localhost:3000/api/v1").replace(/\/$/, "")`. |
| `backendFetch(path, init = {}, context = {})` | Sets `Accept: application/json`, `Accept-Language` (`"en"` or `"hi"`), `Content-Type: application/json` (unless `FormData`), `Authorization: Bearer ...`, `X-Vendor-ID`, `X-Correlation-ID: crypto.randomUUID()`. Fetches `base + path` (`context.root ? origin : apiBase()`) with `cache: "no-store"`, `redirect: "error"`, 15s timeout. Throws `ApiError(503, "BACKEND_UNAVAILABLE")` on network/timeout failure. |
| `backendData(path, schema, init, context)` | Calls `backendFetch`, parses JSON, throws `errorFromResponse` if `!ok`, validates `{ data, meta? }` with `envelopeSchema(schema)` (throws `ApiError(502, "INVALID_RESPONSE")` on mismatch), returns `result.data.data`. |
| `apiFailure(error)` | Converts `ApiError` (or unknown -> `500 INTERNAL_ERROR`) to `NextResponse` `{ error: { code, message, details } }` with `Cache-Control: no-store`. |
| `cookieContext()` | Reads `vellure_session`, `vellure_locale` (default `"en"`), `vellure_vendor` from Next.js `cookies()`. |
| `assertOrigin(request)` | Compares `request.headers.get("origin") === new URL(request.url).origin`; throws `ApiError(403, "INVALID_ORIGIN")` on mismatch. |

### `src/platform/api/endpoint-server.ts`
- `forwardEndpoint(request: NextRequest, key: string): Promise<NextResponse>`:
  - Allowlist-proxies `/api/platform/[operation]` to upstream using `endpoints[key]`. Checks: operation exists (`404`), HTTP method matches (`405`), not `"webhook"` (`403`), `assertOrigin` for non-GET (`403`), auth & audience check (`admin`, `vendor-owner`, `vendor`, `customer`, `admin-vendor`, `customer-vendor`, `public`), vendor membership (`403`) except `/vendors/register`, path `:param` validation (`/^[\p{L}\p{N}_-]+$/u`, no `.`/`..`, `400`), `idempotency-key` max 128 chars (`400`), payload limits (10 MB multipart only for `/vendors/me/documents`, 1 MB JSON), and `{ data }` envelope check (`502`).

### `src/platform/api-server.ts` (Used by `/api/portal/*`)
- `authorize(permission: Permission)` — calls `getSession("vendor")` (`401` if null) and `can(session, permission)` (`403` if false). Returns `{ session }` or `{ error: NextResponse }`.
- `sameOrigin(request: NextRequest): boolean` — `request.headers.get("origin") === request.nextUrl.origin`.
- `upstream(path: string, init?: RequestInit)` — forwards `Bearer` token from `vellure_session` and `Accept-Language` to `${VELLURE_API_URL}${path}` with `15000ms` timeout, `cache: "no-store"`. Returns raw JSON with `Cache-Control: private, no-store` or `503`/`response.status` error.

---

## 5. Client Transport & Service Functions

### `src/platform/api/client.ts`
- `refreshSession(): Promise<void>` — single-flight client refresh calling `POST /api/auth/refresh`, serialized across browser tabs with `navigator.locks.request("vellure-session-refresh", run)` when available.
- `apiRequest(path, init = {}, retry = true): Promise<Response>` — sets `Content-Type: application/json` (except `FormData`), executes `fetch`. On `401` with `retry === true`, awaits `refreshSession()` and retries once (`retry = false`). Throws `errorFromResponse` on non-OK.
- `requestEnvelope<T>(path, schema, init?): Promise<ApiEnvelope<T>>` — calls `apiRequest`, handles `204` (`{ data: null }`), validates JSON against `envelopeSchema(schema)` (throws `502 INVALID_RESPONSE` on failure).

### `src/platform/api/endpoint-client.ts`
- `callEndpoint<K extends EndpointKey, T = unknown>(key, options, schema = z.unknown())` — builds `URLSearchParams` (`query` + `param.<name>`), optional `Idempotency-Key` header, calls `requestEnvelope("/api/platform/${key}?...", schema, ...)`.
- `platformApi` — Proxy-like object keyed by all 79 `EndpointKey`s mapping each key to `(options, schema?) => callEndpoint(key, options, schema)`.

### `src/platform/services.ts`
- `vendorService: VendorService` — `{ dashboard({ period, branchId }, signal), application(signal), saveApplication(data, submit) }` calling `/api/portal/dashboard` and `/api/portal/application` and validating responses with `dashboardSchema` and `applicationSchema`.

### `src/features/content/service.ts`
- `featureService: FeatureService` — `{ list, details, create, update, toggle, remove, reorder, preview }` calling `/api/features/**` via `apiRequest` / `requestEnvelope` and validating with `featurePageSchema` / `featureSchema`.

### `src/features/local-marketplace/client.ts`
- `openAdminSession()` (`POST /session { role: "admin" }`), `getCategories()` (`GET /categories`), `getOverview(token)` (`GET /admin/overview`), `getRoadmap(token)` (`GET /admin/roadmap`), `decideListing(token, id, decision)` (`POST /admin/listings/:id/decision`).
- `apiPhoto(path: string): string | undefined` — validates against `photoPath` (`/api/photos/<filename>.(jpg|jpeg|png|webp)`) and prefixes `http://127.0.0.1:4100`.
- `errorMessage(error: unknown): string` — returns `PilotError.message` or fallback prompt to start local pilot on port `4100`.

---

## 6. Chart, Demo, Dashboard & Local-Marketplace Helpers

| File | Function | Behavior |
| --- | --- | --- |
| `src/platform/chart.ts` | `revenueGeometry(data, width = 740, height = 190)` | Sanitizes non-finite/negative values to `0`; sets `ceiling = Math.max(100, ...services, ...products) * 1.18`; returns `{ ceiling, x: (index) => ..., y: (value) => ... }` with `20px` horizontal and `15px` vertical SVG margins. |
| `src/platform/demo-adapter.ts` | `demoDashboard(period, branchId)` | Generates deterministic INR `Dashboard` fixture for `"Glow & Grace Salon"`, scaling figures by `period` (`Today`: 1, `7 days`: 6, `30 days`: 24, `12 months`: 230) and `branchId` (`all`: 1, `sector17`: 0.65, `indiranagar`: 0.35). |
| `src/platform/api/contracts.ts` | `errorFromResponse(status, body)` | Parses `{ error: { code, message, details? } }` or returns `ENDPOINT_UNAVAILABLE` (404) / `API_ERROR`. |
| `src/features/dashboard/dashboard.tsx` | `actionPermission(href)` (internal) | Maps `"services*"` / `"products*"` -> `"catalog.edit"`, `"promotions*"` -> `"promotion.create"`, else `"appointment.edit"`. |
| `src/features/local-marketplace/local-host.ts` | `isPilotHost(host)` | Tests `/^(localhost\|127\.0\.0\.1\|\[::1\])(?::\d{1,5})?$/i` on `host ?? ""`. |
| `src/features/local-marketplace/wedding.ts` | `humanLabel(value)` | Replaces `[-_]+` with spaces and title-cases words. |
| `src/features/local-marketplace/wedding.ts` | `vendorKey(listing)` | Returns `listing.vendorId \|\| listing.vendorName`. |
| `src/features/local-marketplace/wedding.ts` | `filterOptions(listings)` | Builds sorted `{ value, label }` option arrays for `vendors` and `functions` from `listings`. |
| `src/features/local-marketplace/wedding.ts` | `splitRequests(requests)` | Partitions requests into `{ weddings: WeddingRequestGroup[], standalone: ServiceRequest[] }` grouped by `weddingId`. |
| `src/features/content/feature-editor.tsx` | `localDate(value?)` (internal) | Formats UTC ISO string to `YYYY-MM-DDTHH:mm` in `Asia/Kolkata` (`sv-SE` locale) for `<input type="datetime-local">`. |
