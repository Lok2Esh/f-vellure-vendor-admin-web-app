# Vendor web and admin web
- src/app/vendor: authenticated vendor workspace for vendors' own past-event images, venue and listing details. Verify actual editor/upload capability before claiming it is live.
- src/app/admin and src/app/local-marketplace: management and local simulation; moderation, publication, and roadmap access stay behind admin roles.
- src/app/login, register, session, api: existing auth/session and request boundaries; redesign does not widen access.
Use IBM Plex, persistent accessibility text size, light/dark tokens and reused components. Keep charts honest and reduced-motion friendly. No customer web checkout. See ../DESIGN_SYSTEM.md.

Verified source: vendor/layout.tsx requires vendor and admin/layout.tsx requires admin. The current /vendor/portfolio page delegates to the profile ModuleState; portfolio upload and publishing have not been verified here.

---

## Component & Feature Index

Detailed props, defaults, hooks, providers, contracts, and permission gates are documented in:
- **[src/components/COMPONENTS.md](src/components/COMPONENTS.md)** → **[src/components/portal/PORTAL.md](src/components/portal/PORTAL.md)** — Shared portal UI primitives, layout shell, auth forms, data table, chart, market fields, and context providers.
- **[src/features/FEATURES.md](src/features/FEATURES.md)** — Feature modules (`content`, `dashboard`, `local-marketplace`, `onboarding`).

### Quick Lookup Map

| File | Exported Symbols | Purpose |
| --- | --- | --- |
| `src/components/portal/ui.tsx` | `Stack`, `Row`, `Grid`, `Text`, `Heading`, `Button`, `NavLink`, `Badge`, `Avatar`, `Card`, `CardHeader`, `Field`, `Select`, `TextArea`, `Checkbox`, `PageHeader`, `Metric`, `EmptyState`, `Skeleton`, `Dialog`, `DetailList`, `SegmentedControl`, `Notice`, `Form`, `Box`, `Inline`, `Strong` | Semantic UI primitives (`v-*` classes) |
| `src/components/portal/providers.tsx` | `PortalProvider`, `usePortal` | React Query client (`staleTime: 60000`), locale state + `vellure_locale` cookie, toast banner, `.v-portal` root |
| `src/components/portal/service-provider.tsx` | `VendorServiceProvider`, `useVendorService` | Dependency-injection root for `VendorService` |
| `src/components/portal/shell.tsx` | `Shell` | Authenticated sidebar + topbar + `⌘K` search dialog + account modal + locale toggle |
| `src/components/portal/permission.tsx` | `PermissionGate` | Renders `children` only when `can(session, permission)` is true |
| `src/components/portal/module-state.tsx` | `ModuleState` | Phase placeholder screen for unimplemented routes |
| `src/components/portal/data-table.tsx` | `DataTable`, `Column<T>` | Searchable, sortable, paginated table with column picker and formula-safe CSV export |
| `src/components/portal/revenue-chart.tsx` | `RevenueChart` | Dual-series SVG line chart (`services` & `products`) with keyboard-accessible points & `<details>` data table |
| `src/components/portal/auth-layout.tsx` | `AuthLayout` | Split two-column auth frame (`v-auth-story` + `v-auth-panel`) |
| `src/components/portal/login-form.tsx` | `LoginForm` | Credential login (`POST /api/auth/login`) + optional demo workspace shortcuts |
| `src/components/portal/register-form.tsx` | `RegisterForm` | Vendor owner signup (`POST /api/auth/register`) with `registerSchema` validation |
| `src/components/portal/market-fields.tsx` | `BusinessIdentityFields`, `MobileField`, `IndiaAddressFields` | India registration/PAN/GSTIN, `+91` mobile, and 36-subdivision address/PIN inputs |
| `src/features/dashboard/dashboard.tsx` | `default` (`Dashboard`) | Vendor overview dashboard (`period`, `branchId`, `status` filter, appointment drawer, quick menu) |
| `src/features/dashboard/widgets.tsx` | `RevenuePanel`, `DaySummary`, `PayoutPanel`, `ActionOrdersPanel`, `LowInventoryPanel`, `ReviewsPanel` | Independent dashboard cards |
| `src/features/onboarding/onboarding.tsx` | `default` (`Onboarding`) | 4-step partner onboarding wizard with draft saving and one-time submission |
| `src/features/content/feature-manager.tsx` | `FeatureManager` | Admin & vendor app-feature CRUD, toggle, reorder, and customer preview |
| `src/features/content/feature-editor.tsx` | `FeatureEditor` | Create/edit feature form with IST datetime conversion and JSON metadata parsing |
| `src/features/local-marketplace/workspace.tsx` | `LocalMarketplace` | Dev-only loopback pilot admin console (`http://127.0.0.1:4100/api`) |
| `src/features/local-marketplace/views.tsx` | `CategoryTree`, `ListingCard`, `RequestCard`, `RequestGroups` | Pilot category tree, listing moderation cards, and wedding-grouped request views |

### Design System Alignment Note
- `../DESIGN_SYSTEM.md` and the top of this file specify IBM Plex Serif / IBM Plex Sans, persistent accessibility text scaling, light/dark tokens, and `VellureButton`/`VellureTextInput` naming conventions.
- As currently implemented in `src/components/portal/ui.tsx` and `src/app/portal.css`, components are named `Button`, `Field`, `TextArea`, `Select`, etc., styled with `.v-*` light-mode tokens (`#f8f9fb`, `#74344d`, `#b59459`) and `"Segoe UI", Arial, sans-serif` / `Georgia` fonts. See [THEMES_AND_FORMATS.md](THEMES_AND_FORMATS.md) for exact current CSS vs target tokens.

