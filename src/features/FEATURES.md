# Features Reference (`src/features/`)

Verified documentation of every file in `src/features/content/`, `src/features/dashboard/`, `src/features/local-marketplace/`, and `src/features/onboarding/`. All shared primitives, shell, table, chart, and providers are documented in [src/components/portal/PORTAL.md](../components/portal/PORTAL.md) (via [src/components/COMPONENTS.md](../components/COMPONENTS.md)).

---

## 1. App Content / Features (`src/features/content/`)

### `src/features/content/contracts.ts`
- **Enums / Const Tuples**:
  - `featureTypes`: `["BANNER", "HIGHLIGHT", "QUICK_ACTION", "AMENITY", "SPOTLIGHT_SERVICE", "SPOTLIGHT_VENDOR", "COLLECTION"]`
  - `placements`: `["HOME_HERO", "HOME_QUICK_ACTIONS", "HOME_FEED", "HOME_BANNER", "CATEGORY_SCREEN", "VENDOR_DETAIL", "EXPLORE_PAGE"]`
  - `targets`: `["CATEGORY", "SERVICE", "VENDOR", "PRODUCT", "PROMOTION", "DEEP_LINK", "EXTERNAL_URL", "NONE"]`
- **Zod Schemas & Types**:
  - `featureInputSchema`: validates `title` (1..100), `titleHindi?` (<=100), `subtitle?` (<=200), `subtitleHindi?` (<=200), `description?`, `descriptionHindi?`, `badge?` (<=30), `iconUrl?` (`http`/`https`), `imageUrl?` (`http`/`https`), `type`, `placement`, `targetType`, `targetId?`, `targetUrl?` (`http`/`https`/`vellure:`), `sortOrder` (int >= 0), `isActive` (boolean), `startsAt?` (`z.iso.datetime({ offset: true })`), `endsAt?` (`z.iso.datetime({ offset: true })`), `metadata?` (`Record<string, unknown>`), `vendorId?`. Refines `endsAt > startsAt` when both present.
  - `featureSchema`: `featureInputSchema.safeExtend({ id, displayTitle?, displaySubtitle?, vendorName?, createdAt, updatedAt })`.
  - `featurePageSchema`: `{ data: Feature[], meta: { page, limit, total, totalPages } }`.
  - Types: `Feature`, `FeatureInput`, `FeaturePage`, `FeatureQuery`, `FeatureService`.
- **`FeatureService` interface**:
  - `list(query, signal?) => Promise<FeaturePage>`
  - `details(id, signal?) => Promise<Feature>`
  - `create(input) => Promise<Feature>`
  - `update(id, input) => Promise<Feature>`
  - `toggle(id) => Promise<Feature>`
  - `remove(id) => Promise<void>`
  - `reorder(items: { id: string; sortOrder: number }[]) => Promise<void>`
  - `preview(query, signal?) => Promise<Feature[]>`

### `src/features/content/service.ts`
- **`featureService: FeatureService`**:
  - Calls `/api/features`, `/api/features/:id`, `/api/features/:id/toggle`, `/api/features/reorder`, `/api/features/preview` via `apiRequest` / `requestEnvelope` (`@/platform/api/client`).

### `src/features/content/feature-editor.tsx` (`"use client"`)
- **`FeatureEditor({ feature, vendor, pending, onSave })`**:
  - Props: `{ feature?: Feature; vendor: boolean; pending: boolean; onSave: (value: FeatureInput) => void }`.
  - When `vendor === true`, `placement` is locked to `"VENDOR_DETAIL"` and `vendorId` input is omitted.
  - Converts `startsAt`/`endsAt` between UTC ISO and `Asia/Kolkata` `datetime-local` values (`localDate()` helper using `+05:30` offset on submit).
  - Parses `metadata` textarea via `JSON.parse`, validates payload with `featureInputSchema`, displays error `<Notice tone="error">` on failure.

### `src/features/content/feature-manager.tsx` (`"use client"`)
- **`FeatureManager({ service = featureService, initialPlacement = "" })`**:
  - Props: `{ service?: FeatureService; initialPlacement?: string }`.
  - `admin` flag: `session.workspace === "admin" && !!session.roles?.includes("SUPER_ADMIN")`.
  - React Query keys: `["features", session.id, session.vendorId, query]` (list), `[...key, "detail", selected]`, `[...key, "preview", placement, type, locale]`.
  - Capabilities:
    - Filter by `placement`, `type`, `isActive`, plus server-paginated/searched `DataTable` (`default limit = 20`).
    - Toggle visibility (`Enable`/`Hide`), view detail drawer, create/edit drawer (`FeatureEditor`), customer app preview modal (`service.preview`).
    - Admin-only (`admin === true`): `Reorder` modal (`service.reorder`), `Delete feature` confirmation modal (`service.remove`).

---

## 2. Vendor Dashboard (`src/features/dashboard/`)

### `src/features/dashboard/dashboard.tsx` (`"use client"`)
- **Default export `Dashboard()`**:
  - Uses `useVendorService()` and `usePortal()`.
  - State: `period` (`"7 days"`), `branchId` (`"all"`), `status` (`"all"`), `selected` (`Appointment | null`), `quick` (boolean).
  - Query key: `["vendor", session.vendorId, "dashboard", period, branchId]`.
  - Renders:
    - `PageHeader` (IST weekday/date eyebrow, localized `"A beautiful day for business, <firstName>."` / `"स्वागत है, <firstName>"`, branch `<Select>`, `"Create new"` quick-action dialog trigger).
    - Overview / Analytics tabs + business hours indicator.
    - 4 `Metric` KPIs (`Today’s revenue`, `Appointments today`, `Product orders today`, `Customer rating`).
    - Attention strip (`pendingAppointments`, `pendingOrders`, `lowStock`).
    - `v-main-grid`: `RevenuePanel`, `DaySummary`, Today's appointments `DataTable` (filterable by `PENDING`, `CONFIRMED`, `CHECKED_IN`), `<PermissionGate permission="finance.view"><PayoutPanel /></PermissionGate>`, `ActionOrdersPanel`, `LowInventoryPanel`, `ReviewsPanel`.
    - Quick action links filtered by `can(session, actionPermission(href))` (`catalog.edit`, `promotion.create`, `appointment.edit`).
    - Appointment details drawer (`Dialog drawer`) and `"Create something beautiful"` modal (`quick`).

### `src/features/dashboard/widgets.tsx` (`"use client"`)
- **`RevenuePanel({ data, locale, period, setPeriod })`**: Card with `SegmentedControl` (`["Today", "7 days", "30 days", "12 months"]`), `serviceRevenue` & `productRevenue` totals, period-change badge, and `<RevenueChart data={data.trend} />`.
- **`DaySummary({ data, setSelected })`**: Card showing `upcoming` count, 8-bar schedule progress visual, `occupancyPercent`, `"UP NEXT"` appointment card (first `CONFIRMED` or `PENDING` appointment), and `"Open calendar"` link (`/vendor/calendar`).
- **`PayoutPanel({ data, locale, demo })`**: Card showing `payout.amount`, `payout.expectedAt`, `bankVerified` status, link to `/vendor/finance/payouts`, and ledger attribution note.
- **`ActionOrdersPanel({ data, locale })`**: Card listing `actionOrders` linking to `/vendor/orders/${order.id}` and footer link to `/vendor/orders`.
- **`LowInventoryPanel({ data })`**: Card listing low-stock `inventory` items (`available left`) and footer link to `/vendor/inventory`.
- **`ReviewsPanel({ data })`**: Card displaying customer `reviews` with 5-star icons and link to `/vendor/reviews`.

---

## 3. Vendor Onboarding (`src/features/onboarding/`)

### `src/features/onboarding/onboarding.tsx` (`"use client"`)
- **Default export `Onboarding()`**:
  - Uses `useVendorService()` and `usePortal()`.
  - Query key: `["application", session.id]` -> `vendorService.application(signal)`.
  - Permission check: `can(session, "vendor.edit")` (renders `<Notice>` if false).
  - If `query.data?.status === "SUBMITTED"`, renders read-only confirmation screen (`"Submitted for review"`).
  - Otherwise renders 4-step wizard:
    - **Step 0 (`Your business`)**: `businessName`, `secondaryName` (Hindi), `BusinessIdentityFields` (`registrationType`, `legalName`, `pan`, `gstin`), `category` (`Salon` | `Spa` | `Barber` | `Wellness`).
    - **Step 1 (`Owner & contact`)**: `ownerName`, `email`, `MobileField` (`phone`).
    - **Step 2 (`Your location`)**: `IndiaAddressFields` (`address`, `addressLine2`, `landmark`, `city`, `district`, `state`, `postalCode`, `country`), plus India/INR/IST badge.
    - **Step 3 (`Review & submit`)**: `DetailList` summary (masks PAN/GSTIN to last 4 chars, formats address via `address()`), `terms` checkbox.
  - Supports `"Save draft"` (`submit: false`, uses `onboardingDraftSchema` on server) and `"Submit application"` (`submit: true`, validates full `onboardingSchema` on client and server). Updates query cache on success and triggers toast.

---

## 4. Local Marketplace Pilot (`src/features/local-marketplace/`)

Development-only admin console talking directly to `http://127.0.0.1:4100/api`.

| File | Exports & Details |
| --- | --- |
| `src/features/local-marketplace/local-host.ts` | `isPilotHost(host: string \| null): boolean` — matches `localhost`, `127.0.0.1`, or `[::1]` with optional port. |
| `src/features/local-marketplace/client.ts` | Types re-exported from `../../../../vellure-backend/local-pilot/models`: `Category`, `Listing`, `ServiceRequest`, plus `Decision` (`"approved" \| "rejected"`), `RoadmapItem`, `Overview`. Zod schemas (`photoPath`, `category`, `serviceType`, `weddingFunction`, `listing`, `request`, `roadmap`). Functions: `openAdminSession()`, `getCategories()`, `getOverview(token)`, `getRoadmap(token)`, `decideListing(token, id, decision)`, `formatPaise(paise)`, `apiPhoto(path)`, `errorMessage(error)`. Uses 6500ms timeout, `cache: "no-store"`, `redirect: "error"`. |
| `src/features/local-marketplace/wedding.ts` | `WeddingRequestGroup` type; `humanLabel(value)`, `vendorKey(listing)`, `filterOptions(listings)` -> `{ vendors, functions }`, `splitRequests(requests)` -> `{ weddings, standalone }`. |
| `src/features/local-marketplace/views.tsx` | `CategoryTree({ categories })` (recursive `CategoryBranch` with cycle-guard `visited` Set), `ListingCard({ listing, categoryName, busy, onDecision })` (renders 5-photo `Gallery`, `formatPaise`, `Approve listing`/`Reject listing` for `pending`), `RequestCard({ request })`, `RequestGroups({ requests })` (groups wedding requests by `weddingId` and `functionId` sorted by `eventDate`, plus `Standalone requests`). |
| `src/features/local-marketplace/workspace.tsx` | `LocalMarketplace()` (`"use client"`). Views: `"overview"`, `"approvals"` (default), `"categories"`, `"requests"`, `"roadmap"`. Holds ephemeral `token` in component state, polls `refresh(token)` every `4500ms` while `document.visibilityState === "visible"`, filters listings by `status`, `vendor`, and `functionId` (pending-first sort), and confirms approve/reject via `<Dialog>`. |


## Admin catalogue management
- Catalogue feature in `src/features/catalogue/` contains Zod contracts, shared API transport, responsive admin-only management screen and scoped CSS. Supports city, celebration, planner service and theme records with search, status filtering, add/edit and reversible deactivate/reactivate. The theme gallery uses existing backend photo references with separate editable photo headlines and details and four to twelve distinct images for new or changed galleries; unchanged legacy galleries remain editable; upload is pending.
- Live administration: /admin/catalog and reused category/service/style/location pages require the existing authenticated SUPER_ADMIN; BFF /api/admin/catalog/[...segments] additionally validates same-origin writes and forwards only the permitted catalogue operations. No live/demo fallback.
- Development preview: /local-marketplace, Open admin workspace → Catalogue management, uses the existing ephemeral local admin Bearer token.
- New planner-unsupported celebration/service records remain inactive until backend support is added. Stable IDs are not editable. Customers see only active records through backend catalogue endpoints. Existing vendor interfaces are unchanged.

- Theme associations: style records contain backend `categoryIds`. Administration selects one or more active celebration options (no free-text IDs), shows associated celebrations in each style card, validates new/changed assignments, and preserves previously linked historical inactive associations unless explicitly removed. Customer style galleries consume the category-filtered backend endpoint.

- Celebration icons: admin-managed `iconKey` uses the supported stable backend enumeration (including Indian standalone wedding ceremonies, milestone and corporate events, and Hindu/Sikh/Muslim/Christian religious gatherings; the full allowed visual key registry is in `celebration-icons.tsx`). The form exposes a labeled icon selector with visual preview, not arbitrary text; tables, service suggestions and theme associations render the same key via the icon registry. Unknown legacy keys render a neutral calendar without an unsafe rewrite.

- Celebration traditions: optional `traditions: [{id,name}]` is admin-editable through the canonical Hindu, Sikh, Muslim and Christian multi-select; empty means universal availability. This is semantic event discovery metadata, never a customer's identity. Unchanged legacy metadata is preserved. Admin table displays assigned traditions; the backend independently validates canonical values.

- Haldi uses original ceremonial paste bowl-and-spoon line art rather than a sun/flower. At-home Sikh Kirtan uses a book/recitation icon; Gurpurab keeps its historical icon for the inactive record.
