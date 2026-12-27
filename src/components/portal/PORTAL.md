# Portal Components Reference (`src/components/portal/`)

Verified documentation for every file, component, hook, provider, and props interface in `src/components/portal/`.

---

## 1. `src/components/portal/ui.tsx` (`"use client"`)

Semantic HTML primitives styled via `.v-*` classes in `src/app/portal.css`.

| Component | Props Interface & Defaults | Rendered Output / Behavior |
| --- | --- | --- |
| `Stack` | `ComponentProps<"div">` (`className = ""`) | `<div className="v-stack ...">` |
| `Row` | `ComponentProps<"div">` (`className = ""`) | `<div className="v-row ...">` |
| `Grid` | `ComponentProps<"div">` (`className = ""`) | `<div className="v-grid ...">` |
| `Text` | `ComponentProps<"p"> & { muted?: boolean }` (`muted = false`, `className = ""`) | `<p className={clsx(muted && "v-muted", className)}>` |
| `Heading` | `{ children: ReactNode; level?: 1 \| 2 \| 3; className?: string }` (`level = 2`, `className = ""`) | `<h1>`, `<h2>`, or `<h3>` |
| `Button` | `ComponentProps<"button"> & { variant?: "primary" \| "secondary" \| "ghost" }` (`variant = "secondary"`, `className = ""`) | `<button type="button" className="v-button {variant} {className}">` (note: pass `type="submit"` explicitly for form submits) |
| `NavLink` | `ComponentProps<typeof Link>` (`className = ""`) | Next.js `<Link className="v-link {className}">` |
| `Badge` | `{ children: ReactNode; status?: string }` (`status = "neutral"`) | `<span className="v-badge {status.toLowerCase()}">` |
| `Avatar` | `{ name: string; className?: string }` (`className = ""`) | `<span className="v-avatar {className}">{name}</span>` |
| `Card` | `ComponentProps<"section">` (`className = ""`) | `<section className="v-card {className}">` |
| `CardHeader` | `{ title: string; subtitle?: string; action?: ReactNode }` | `<Row className="v-card-header between">` with `<Heading>` + optional muted subtitle + right action |
| `Field` | `ComponentProps<"input"> & { label: string; error?: string }` | `<label className="v-field"><span>{label}</span><input aria-invalid={!!error} />{error && <small role="alert">{error}</small>}</label>` |
| `Select` | `ComponentProps<"select"> & { label: string; options: { value: string; label: string }[] }` (`className = ""`) | `<label className="v-select ..."><span className="sr-only">{label}</span><select aria-label={label}>...</select></label>` |
| `TextArea` | `ComponentProps<"textarea"> & { label: string; error?: string }` | `<label className="v-field"><span>{label}</span><textarea aria-invalid={!!error} />{error && <small role="alert">{error}</small>}</label>` |
| `Checkbox` | `ComponentProps<"input"> & { label: ReactNode }` | `<label className="v-check"><input type="checkbox" /><span>{label}</span></label>` |
| `PageHeader` | `{ eyebrow?: string; title: string; description: string; actions?: ReactNode }` | `<Row className="v-page-header between">` with optional `.v-eyebrow`, `<Heading level={1}>`, muted description, and `.page-actions` |
| `Metric` | `{ label: string; value: string; change: string; detail: string; icon: ReactNode }` | `<Card className="v-metric">` with `.v-metric-icon`, `.v-metric-value`, positive `<Badge>` + `ArrowUpRight` + `detail` |
| `EmptyState` | `{ title: string; description: string; action?: ReactNode }` | `<Stack className="v-empty">` with `Inbox` icon, `<Heading>`, muted text, and optional action |
| `Skeleton` | `()` | `<Grid className="v-skeleton" aria-label="Loading content" aria-busy="true">` with 4 `<Card />` shimmer blocks |
| `Dialog` | `{ open: boolean; onClose: () => void; title: string; children: ReactNode; drawer?: boolean }` (`drawer = false`) | Native `<dialog>` controlled via `showModal()`/`close()`; `.v-dialog` (or `.v-dialog.drawer`), closes on Escape (`onCancel`) or backdrop click (`e.target === e.currentTarget`) |
| `DetailList` | `{ items: { label: string; value: ReactNode }[] }` | `<dl className="v-details">` key/value rows |
| `SegmentedControl` | `{ value: string; values: string[]; onChange: (value: string) => void }` | `<Row className="v-segments">` of ghost `<Button>`s with `aria-pressed={value === item}` and `.active` class |
| `Notice` | `{ children: ReactNode; tone?: string }` (`tone = "info"`) | `<div className="v-notice {tone}" role={tone === "error" ? "alert" : "status"}>` |
| `Form` | `ComponentProps<"form">` | `<form className="v-form" {...props} />` |
| `Box` | `ComponentProps<"div">` | `<div {...props} />` |
| `Inline` | `ComponentProps<"span">` | `<span {...props} />` |
| `Strong` | `{ children: ReactNode }` | `<strong>{children}</strong>` |

---

## 2. Providers & Dependency Injection

### `src/components/portal/providers.tsx` (`"use client"`)
- **`PortalProvider`**:
  - Props: `{ session: Session; children: ReactNode; initialLocale?: Locale }` (default `initialLocale = "en"`).
  - Creates a `QueryClient` (`staleTime: 60000`, `retry: 1`, `refetchOnWindowFocus: false`).
  - Provides `{ session, locale, setLocale, toast }`.
  - `setLocale(value)` updates state, sets `document.cookie = "vellure_locale=" + value + "; Path=/; SameSite=Lax"`, and calls `client.invalidateQueries()`.
  - Wraps children in `<div className="v-portal" lang={locale} dir={LANGUAGES[locale].direction}>` + `<VendorServiceProvider>` + `<div className="v-toast" role="status">` when `message` is non-empty.
- **`usePortal()`**:
  - Returns `{ session, locale, setLocale, toast }`. Throws `"PortalProvider is required"` if called outside `PortalProvider`.

### `src/components/portal/service-provider.tsx` (`"use client"`)
- **`VendorServiceProvider`**:
  - Props: `{ service?: VendorService; children: ReactNode }` (default `service = vendorService`).
  - Composition root for SOLID dependency inversion.
- **`useVendorService()`**:
  - Returns the injected `VendorService` from context.

---

## 3. Navigation Shell, Permission Gate & Module Placeholder

### `src/components/portal/shell.tsx` (`"use client"`)
- **`Shell({ children }: { children: ReactNode })`**:
  - Uses `usePortal()` and `usePathname()`.
  - Filters `vendorRoutes` or `adminRoutes` by `can(session, route.permission)`.
  - Sidebar (`v-sidebar`):
    - Brand link `vellure.` (`/{workspace}/dashboard`), workspace label (`"VENDOR PORTAL"` or `"ADMINISTRATION"`), business card (`/{workspace}/profile` or `settings`).
    - Grouped `<nav aria-label="Main navigation">` excluding `profile`, `notifications`, `support`, `settings` (rendered in bottom footer). Translates labels to Hindi via internal `hi` map when `locale === "hi"`. Shows hardcoded badge `"4"` next to `"Appointments"`.
    - Bottom section: `.v-partner-note` link to `/vendor/onboarding`, `Help & support`, `Settings`, and account button.
  - Topbar (`v-topbar`):
    - Responsive toggle (toggles `.open` mobile drawer under `<=650px`, `.sidebar-hidden` desktop class above), breadcrumb (`Workspace`/`Administration` > active route or `"Onboarding"`), `⌘K` / `Ctrl+K` quick-search modal trigger, language toggle (`English` <-> `हिन्दी`), notifications link (`/{workspace}/notifications`), account menu button.
  - Demo banner (`session.demo === true`): `"Demo workspace · Sample data as of 7 September 2026"` + `"INR · Asia/Kolkata"` badge.
  - Modals: `"Find your workspace"` search dialog, `"Your account"` dialog (includes `"Switch demo workspace"` link when `session.demo` is true, and `"Sign out"` button calling `POST /api/auth/logout` then `window.location.href = "/login"`).

### `src/components/portal/permission.tsx` (`"use client"`)
- **`PermissionGate({ permission, children }: { permission: Permission; children: ReactNode })`**:
  - Reads `session` from `usePortal()`; returns `children` if `can(session, permission)`, else `null`. UX helper only — server layouts and API handlers enforce permissions independently.

### `src/components/portal/module-state.tsx`
- **`ModuleState({ route, detail }: { route: ModuleRoute; detail?: string })`**:
  - Server-safe component rendering `<PageHeader eyebrow={"PHASE " + route.phase} title={detail ? route.label + " · " + detail : route.label} ... />` and `<EmptyState title={route.label + " is not connected yet"} ... />` with a `"Back to overview"` link to `/{workspace}/dashboard`.

---

## 4. Data Display & Visualization

### `src/components/portal/data-table.tsx` (`"use client"`)
- **`Column<T>`**:
  ```ts
  export interface Column<T> {
    id: string;
    label: string;
    render: (row: T) => ReactNode;
    sortValue?: (row: T) => string | number;
    exportValue?: (row: T) => string;
  }
  ```
- **`DataTable<T extends { id: string }>`**:
  - Props:
    - `rows: T[]`
    - `columns: Column<T>[]`
    - `searchText: (row: T) => string`
    - `onSelect?: (row: T) => void` (adds row action button `aria-label="View " + row.id`)
    - `filter?: ReactNode`
    - `caption?: string` (default `"Records"`)
    - `resourceName?: string` (default `"appointments"`)
    - `server?: { page: number; limit: number; total: number; search: string; onPage: (value: number) => void; onLimit: (value: number) => void; onSearch: (value: string) => void }`
  - Features:
    - Client mode (default page size `5`) or `server` pagination/search mode.
    - Column sorting (`aria-sort` ascending/descending), column visibility picker (prevents hiding the last visible column).
    - Formula-injection-safe CSV export (`vellure-${resourceName}.csv` with UTF-8 BOM `\uFEFF`; prefixes values matching `/^[=+@\-]/` with `'`).

### `src/components/portal/revenue-chart.tsx` (`"use client"`)
- **`RevenueChart({ data }: { data: Dashboard["trend"] })`**:
  - Uses `revenueGeometry(data, 740, 190)` from `@/platform/chart`.
  - Empty state when `!data.length`.
  - Renders SVG `<polygon>` + `<polyline>` for `services` (`#793b52`) and `<polyline>` for `products` (`#c2a36b`), Y-axis in thousands of rupees (`max * v / 100000` + `"k"`, since `max` is paise), keyboard-focusable `<g tabIndex={0} role="button">` hit targets (`Enter`/`Space` selects, `Escape` clears), hover tooltip (`v-chart-tooltip`), and `<details className="v-chart-data">` accessible HTML table with exact `money()` INR values.

---

## 5. Auth Forms & India Market Fields

### `src/components/portal/auth-layout.tsx`
- **`AuthLayout({ title, description, children }: { title: string; description: string; children: ReactNode })`**:
  - Two-column `.v-login.v-auth` layout: left `.v-auth-story` brand/benefits card, right `.v-auth-panel` form card.

### `src/components/portal/login-form.tsx` (`"use client"`)
- **`LoginForm({ demo }: { demo: boolean })`**:
  - Submits `{ identifier, password }` to `POST /api/auth/login` and redirects to `body.data.redirect`.
  - Password `minLength={8}`.
  - When `demo === true`, renders `"Explore Vendor Portal"` (`/vendor/dashboard`) and `"Explore Administration Console"` (`/admin/dashboard`) links.

### `src/components/portal/register-form.tsx` (`"use client"`)
- **`RegisterForm()`**:
  - Validates form via `registerSchema` (`@/platform/api/contracts`) plus `password === confirmPassword` and `consent === "on"`.
  - Locked phone country selector (`India (+91)`), password visibility toggle, posts validated `parsed.data` (which forces `role: "VENDOR_OWNER"`) to `POST /api/auth/register` and navigates via `window.location.assign(body.data.redirect)`.

### `src/components/portal/market-fields.tsx` (`"use client"`)
- **`BusinessIdentityFields({ values, onChange })`**:
  - `values: OnboardingInput`, `onChange: <K extends keyof OnboardingInput>(key: K, value: OnboardingInput[K]) => void`.
  - Renders `registrationType` (`BUSINESS_TYPES` select), optional `legalName` (`maxLength={120}`), optional `pan` (`maxLength={10}`, uppercased), optional `gstin` (`maxLength={15}`, uppercased).
- **`MobileField({ value, onChange, error })`**:
  - Disabled country code select (`India (+91)`) + required tel input (`placeholder="98765 43210"`).
- **`IndiaAddressFields({ values, errors, onChange })`**:
  - Renders `address` (required), `addressLine2`, `landmark`, `city` (required), `district` (required), `state` (`INDIA_SUBDIVISIONS` select with 36 states/UTs), `postalCode` (labeled `"PIN Code"`, `maxLength={6}`, `inputMode="numeric"`, `placeholder="110001"`), and read-only `Country` (`"India"`).
