# Platform Layer Reference (`src/platform/` & `src/platform/api/`)

Verified reference of every type, interface, Zod schema, enum, constant, variable, and function across all 21 files in `src/platform/`.

---

## 1. `src/platform/market.ts`
- **`MARKET_CONFIG`** (`as const`):
  - `country`: `{ name: "India", code: "IN", iso3: "IND", callingCode: "+91" }`
  - `currency`: `{ code: "INR", symbol: "₹", locale: "en-IN" }`
  - `localization`: `{ defaultLocale: "en-IN", defaultLanguage: "en", secondaryLanguage: "hi", languages: ["en", "hi"] }`
  - `timezone`: `"Asia/Kolkata"`, `utcOffset`: `"+05:30"`
  - `address`: `{ postalCodeLabel: "PIN Code", postalCodeLength: 6, placeholder: "110001" }`
  - `phone`: `{ placeholder: "98765 43210", nationalLength: 10 }`
  - `map`: `{ countryRestriction: "IN", center: { latitude: 22.5937, longitude: 78.9629 } }`
- **Types**: `Language` (`"en" | "hi"`), `LanguageDefinition` (`{ label: string; locale: string; direction: "ltr" | "rtl" }`).
- **`LANGUAGES`**: `{ en: { label: "English", locale: "en-IN", direction: "ltr" }, hi: { label: "हिन्दी", locale: "hi-IN", direction: "ltr" } }`.
- **`FUTURE_LANGUAGES`**: `["pa", "ta", "te", "mr", "bn", "gu", "kn", "ml"] as const`.
- **`BUSINESS_TYPES`**: `["Individual / Proprietor", "Sole Proprietorship", "Partnership", "LLP", "Private Limited Company", "Public Limited Company", "Other"] as const`.
- **`PAYMENT_METHOD_LABELS`**: `{ UPI: "UPI", CREDIT_CARD: "Credit Card", DEBIT_CARD: "Debit Card", NET_BANKING: "Net Banking", WALLET: "Wallet", COD: "Cash on Delivery" } as const`.
- **Interfaces**: `BankAccountInput`, `BusinessIdentityInput`.
- **Functions**: `normalizeMobile(value)`, `isMobile(value)`, `maskAccountNumber(value)`.

## 2. `src/platform/india-locations.ts`
- **`INDIA_SUBDIVISIONS`**: Array of 36 objects `{ code: string, name: string, type: "STATE" | "UNION_TERRITORY" }` (28 states + 8 union territories).
- **`DEMO_CITIES`**: 20 sample Indian cities (`"Delhi"`, `"Mumbai"`, `"Bengaluru"`, `"Hyderabad"`, `"Chennai"`, `"Kolkata"`, `"Pune"`, `"Ahmedabad"`, `"Jaipur"`, `"Chandigarh"`, `"Ludhiana"`, `"Jalandhar"`, `"Amritsar"`, `"Gurugram"`, `"Noida"`, `"Lucknow"`, `"Indore"`, `"Surat"`, `"Kochi"`, `"Dehradun"`).

## 3. `src/platform/domain.ts`
- **Core Types**:
  - `Workspace = "vendor" | "admin"`
  - `Locale = Language`
  - `LocalizedText = { en: string; hi: string }`
  - `Money = { amount: number; currency: "INR" }` (integer paise)
- **Status Unions & Consts**:
  - `appointmentStatuses`: `["PENDING", "CONFIRMED", "CHECKED_IN", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NO_SHOW", "REFUNDED"] as const` -> `AppointmentStatus`
  - `OrderStatus`: `"NEW" | "ACCEPTED" | "PREPARING" | "READY" | "DISPATCHED" | "DELIVERED" | "CANCELLED" | "REFUNDED"`
  - `VendorStatus`: `"DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "CHANGES_REQUESTED" | "APPROVED" | "REJECTED" | "SUSPENDED" | "BLOCKED"`
  - `PayoutStatus`: `"PENDING" | "PROCESSING" | "PAID" | "FAILED" | "HELD" | "CANCELLED"`
  - `AdminRole`: `"SUPER_ADMIN" | "OPERATIONS_ADMIN" | "FINANCE_ADMIN" | "SUPPORT_AGENT" | "CONTENT_MANAGER" | "MODERATOR"`
  - `Permission`: union of 47 permission keys (`vendor.*`, `branch.*`, `staff.*`, `service.*`, `product.*`, `inventory.manage`, `appointment.*`, `order.*`, `refund.*`, `payout.*`, `commission.manage`, `review.*`, `content.*`, `rbac.manage`, `audit.view`, `support.manage`, `dashboard.view`, `customer.*`, `finance.view`, `promotion.*`, `admin.manage`, `catalog.edit`).
- **Session & RBAC**:
  - `sessionSchema`: `{ id, name, workspace, vendorId?, vendorIds?, roles?, businessName?, businessLocation?, permissions: string[], demo: boolean (default false) }` -> `Session`
  - `can(session: Session, permission: Permission): boolean`
- **DTO Interfaces**: `PageResult<T>`, `ListQuery`, `Appointment`, `Dashboard`, `VendorApplication`, `Service`, `Branch`, `InventoryTransaction`, `LedgerEntry`, `CommissionSnapshot`, `AuditEvent`.
- **Onboarding Schemas**:
  - `onboardingSchema`: strict submit validation (`businessName` 2..120, `registrationType` default `"Individual / Proprietor"`, `legalName` max 120 default `""`, `pan` max 10 default `""`, `gstin` max 15 default `""`, `secondaryName` max 120, `category` `"Salon"|"Spa"|"Barber"|"Wellness"`, `ownerName` min 2, `email`, `phone` (`isMobile`), `city` 2..120, `address` min 8, `addressLine2`, `landmark`, `district` 2..120, `state` (must exist in `INDIA_SUBDIVISIONS`), `postalCode` (`/^[1-9]\d{5}$/`), `country: "IN"`, `terms: true`).
  - `onboardingDraftSchema`: relaxed draft validation (`terms: boolean`, `state` max 2, `postalCode` max 6, `city` min 2..120) -> `OnboardingInput`.

## 4. `src/platform/entities.ts`
Integration data model (types only, no runtime exports):
- Base: `Entity` (`id`, `createdAt`, `updatedAt`, `version`), `VendorEntity` (`extends Entity { vendorId }`).
- Entities: `User`, `Address`, `Vendor`, `VendorDocument`, `VendorBankAccount`, `BranchHours`, `Staff`, `StaffSchedule`, `StaffService`, `Category`, `Brand`, `ServiceVariant`, `Product`, `ProductVariant`, `Inventory`, `AppointmentItem`, `StatusHistory<S>`, `AppointmentStatusHistory`, `OrderStatusHistory`, `VendorStatusHistory`, `Order`, `OrderItem`, `Payment`, `Refund`, `CommissionRule`, `Commission`, `Payout`, `PayoutReconciliation`, `Promotion`, `Coupon`, `PromotionRule`, `Review`, `ReviewReply`, `ReviewReport`, `NotificationChannel`, `NotificationEvent`, `Notification`, `NotificationPreference`, `NotificationTemplate`, `SupportTicket`, `Dispute`, `CmsSection`, `Banner`, `AdminUser`, `Role`, `PermissionEntity`, `RolePermission`.
- Registry type: `EntityMap` mapping 43 snake_case table/collection keys to entity interfaces.

## 5. `src/platform/response-schemas.ts`
- `dashboardSchema`: Zod schema validating `Dashboard` (`Money` integer non-negative `amount` + `"INR"`, `trend` min 2 points, ISO datetimes, `occupancyPercent` 0..100, `rating` 0..5, `reviews` rating 1..5, `actionOrders` statuses).
- `applicationSchema`: Zod schema validating `VendorApplication` (`id`, `status` (`VendorStatus`), `data` (`onboardingDraftSchema`), `updatedAt` ISO datetime).

## 6. `src/platform/routes.ts`
- `ModuleRoute`: `{ path: string; label: string; group: string; permission: Permission; phase: number }`.
- `vendorRoutes` (19 routes across groups `"Workspace"`, `"Manage"`, `"Grow"`, `"Business"`, phases `2, 3, 4, 5, 7, 9`).
- `adminRoutes` (30 routes across groups `"Operations"`, `"Finance"`, `"Marketplace"`, phase `6`).
- `vendorChildren` (16 nested patterns), `adminChildren` (5 nested patterns).

## 7. `src/platform/format.ts` & `src/platform/chart.ts`
- `format.ts`: `address`, `number`, `money`, `date`, `time`.
- `chart.ts`: `revenueGeometry(data, width = 740, height = 190)` returning `{ ceiling, x, y }`.

## 8. `src/platform/services.ts` & `src/platform/demo-adapter.ts`
- `services.ts`: Interfaces `VendorService`, `AppointmentService`, `AvailabilityService`, `InventoryService`, `PaymentProvider`, `SmsProvider`, `EmailProvider`, `PushProvider`, `StorageProvider`, `GeocodingProvider`, `SearchProvider`, `AnalyticsProvider`, `ErrorMonitoringProvider`. Concrete `vendorService: VendorService` calling `/api/portal/{dashboard,application}` and parsing with `dashboardSchema` / `applicationSchema`.
- `demo-adapter.ts`: `demoDashboard(period, branchId)` deterministic INR fixture for `"Glow & Grace Salon"`.

## 9. `src/platform/server-locale.ts`, `server-session.ts`, `api-server.ts`
- `server-locale.ts`: `getLocale()` reading `vellure_locale` cookie.
- `server-session.ts`: `demoEnabled()`, `getSession(workspace)`, `requireSession(workspace)`.
- `api-server.ts`: `authorize(permission)` (checks `"vendor"` workspace), `sameOrigin(request)`, `upstream(path, init)` (proxies to `VELLURE_API_URL` with `vellure_session` Bearer token and `Accept-Language`).

---

## 10. `src/platform/api/` Transport & Security Modules

| File | Exported Symbols | Purpose |
| --- | --- | --- |
| `contracts.ts` | `userSchema`, `ApiUser`, `tokenSchema`, `TokenPair`, `loginSchema`, `registerSchema`, `metaSchema`, `ApiMeta`, `ApiEnvelope<T>`, `JsonValue`, `ApiRecord`, `envelopeSchema`, `ApiError`, `errorFromResponse`, `adminRoles`, `vendorRoles`, `workspaceFor`, `sessionFromUser`, `fromApiAmount`, `toApiAmount` | Wire DTO schemas, error model, workspace/role helpers, exact BigInt INR string <-> paisa conversion |
| `access-policy.ts` | `assertPortalIdentity(user)` | Enforces `ACTIVE` status, `VELLURE_ADMIN_EMAIL` + `SUPER_ADMIN` single-admin rule, or `vendorRoles` membership |
| `auth-server.ts` | `readUser`, `saveTokens`, `clearTokens`, `authRedirect`, `refreshTokens` | React-cached `/auth/me`, HttpOnly cookie lifecycle, single-flight token rotation (`rotations` Map) |
| `backend.ts` | `apiBase`, `backendFetch`, `backendData`, `apiFailure`, `cookieContext`, `assertOrigin` | Upstream `fetch` with `X-Correlation-ID`, `X-Vendor-ID`, `Accept-Language`, 15s timeout, `redirect: "error"`, envelope validation |
| `client.ts` | `refreshSession`, `apiRequest`, `requestEnvelope` | Client `fetch` wrapper with Web Locks (`vellure-session-refresh`) + single `401` retry |
| `endpoints.ts` | `EndpointDefinition`, `endpoints`, `EndpointKey` | Auto-generated registry of **79** blueprint endpoints from `docs/api/vellure_api_reference.md` |
| `endpoint-client.ts` | `EndpointOptions<K>`, `callEndpoint`, `platformApi` | Type-safe client caller targeting `/api/platform/${key}` |
| `endpoint-server.ts` | `forwardEndpoint(request, key)` | Allowlisted server proxy enforcing method, audience, origin, vendor scope, path params, payload size, and envelope |
