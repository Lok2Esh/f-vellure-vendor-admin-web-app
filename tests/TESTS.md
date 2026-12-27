# Test Suites & Fixtures Reference (`tests/`)

Verified documentation of Playwright configurations, test fixtures, and all 6 test files in `tests/`.

---

## 1. Playwright Configurations

| Config | Target & Server | Command |
| --- | --- | --- |
| `playwright.config.ts` | `testDir: "./tests"`, `baseURL: "http://localhost:3103"`, Chrome headless (`1440x1100`). Spawns `node node_modules/next/dist/bin/next start -p 3103` with `VELLURE_DEMO_MODE=true`. **Requires `npm run build` beforehand.** | `npm run test:e2e` |
| `playwright.local-marketplace.config.ts` | `testMatch: "local-marketplace.pilot.ts"`, `baseURL: "http://127.0.0.1:3001"`, Chrome headless, `reducedMotion: "reduce"`. Expects dev server on `127.0.0.1:3001` and local pilot API on `127.0.0.1:4100`. | `node node_modules/@playwright/test/cli.js test --config playwright.local-marketplace.config.ts` |

---

## 2. Test Files & Coverage

| File | Scope & Verified Assertions |
| --- | --- |
| `tests/chart.spec.ts` | Unit-tests `revenueGeometry()` (`src/platform/chart.ts`) on empty `[]`, zero `[{ label: "Today", services: 0, products: 0 }]`, and mixed-magnitude single-point data, asserting finite coordinates and non-negative values. |
| `tests/market.spec.ts` | Unit-tests India market helpers: `money()` (`₹1,25,000`, `₹1,299.5`), `number()` (`12,50,000`), `date()` IST midnight rollover (`2026-09-06T20:00:00Z` -> `7 September 2026`), `LANGUAGES.hi.direction === "ltr"`, `isMobile()` & `normalizeMobile()`, `INDIA_SUBDIVISIONS` (28 states + 8 UTs = 36 unique codes), `maskAccountNumber()`, `onboardingSchema` PIN validation, and `fromApiAmount()` (`"INR"` ok, `"USD"` throws). |
| `tests/portal.spec.ts` | E2E tests against demo Next server (`localhost:3103`): <br>1. Dashboard branch select (`indiranagar`), period toggle (`30 days` -> `₹4,42,800`), appointment search (`Priya`), detail drawer (`APT-1042` + Escape), CSV export (`vellure-appointments.csv`), mobile (`390x844`) zero horizontal overflow, mobile nav toggle, Hindi LTR persistence across reload (`स्वागत है, Neha`), screenshots (`test-results/dashboard-desktop.png`, `test-results/dashboard-mobile-hindi.png`). <br>2. Onboarding 4-step validation, India address/PIN/state (`CH`, `160017`), draft save & reload persistence, one-time submission (`Submitted for review`), screenshot (`test-results/onboarding-review.png`). <br>3. Portal API validation (`400`), cross-origin `POST` rejection (`403`), invalid dashboard filter (`400`). <br>4. All `vendorRoutes`, `adminRoutes`, `vendorChildren`, `adminChildren` return `200`; `/vendor/nonexistent` renders `"This page could not be found"`. |
| `tests/feature-fixture.ts` | Exported `featureFixture(req, res)` HTTP mock handler for `/features*` endpoints (`GET /features/admin/list`, `GET /features`, `POST /features`, `PUT /features/reorder`, `PATCH /features/:id/toggle`, `PATCH /features/:id`, `DELETE /features/:id`). Seeds 2 UUID features (`tenant-test` and global `null`). |
| `tests/security.spec.ts` | Spawns isolated production server (`next start -p 3101`, `VELLURE_DEMO_MODE=false`, `VELLURE_ADMIN_EMAIL=admin@example.com`, `VELLURE_API_URL=http://localhost:3102`) + in-process Node HTTP identity/feature fixture on port `3102`: <br>1. Full `/admin/content` CRUD UI flow (create English+Hindi feature, toggle enable, detail drawer, edit, reorder, customer preview modal, mobile `390x844` overflow check, delete; screenshot `test-results/features-desktop.png`). <br>2. `/api/features` vendor scoping (`tenant-test` only, `403` on foreign feature, `403` on `DELETE` and `PUT /reorder`). <br>3. `POST /api/auth/register` rejects `role: "SUPER_ADMIN"` / `"CUSTOMER"` (`422`), sets `HttpOnly` cookies on `201`, redirects to `/vendor/onboarding`. <br>4. Only configured `VELLURE_ADMIN_EMAIL` can open all `adminRoutes` + `adminChildren`; other admin token gets `307`; vendor calling `/api/platform/getAdminMetrics` gets `403`. <br>5. Mobile `390x844` `/register` (password toggle, screenshot `test-results/register-mobile.png`) & `/login` -> `/admin/dashboard`. <br>6. Live mode denies missing/forged sessions (`307 /login`, `401` API, `401` bad login without demo fallback). <br>7. Server RBAC checks: vendor without `catalog.edit` sees `"permission to access"` on `/vendor/services`; vendor on `/admin/dashboard` gets `307 /login`; vendor without `vendor.edit` gets `403` on `POST /api/portal/application`. |
| `tests/local-marketplace.pilot.ts` | Pilot E2E tests against `127.0.0.1:3001` & `127.0.0.1:4100/api`: <br>1. Creates labeled vendor listings via `/api/vendor/listings`, opens `/local-marketplace` at `390x844`, verifies 5-image gallery, `₹12,000`, approves/rejects listings, verifies public `/api/listings` visibility changes, visits `Event categories`, `Requests & bookings`, `What We Can Do Next`. <br>2. Conditional wedding test (requires `VELLURE_ADMIN_WEDDING_ID`): verifies 18-request wedding isolation, combined vendor + wedding function filtering, and 4-function grouping. <br>3. Desktop (`1440x960`) & mobile (`390x844`) control audit (status filters, clear filters, refresh, photo popups, dialog cancel/Escape/close, overview shortcuts, screenshots under `../.vellure-local/verification/`). |


- `tests/catalogue-admin.pilot.ts`: read-only live local admin catalogue smoke test (all data fetched from pilot), gallery images, unsaved edit cancellation, search/filter, service draft warning, mobile width and unauthenticated production BFF denial. Run `node node_modules/@playwright/test/cli.js test --config playwright.catalogue-admin.config.ts` with pilot and admin dev servers running. Does not mutate catalogue data.

- Second catalogue test intercepts browser-local catalogue requests with isolated fixture data to confirm create/edit/deactivate/reactivate method and payload flow; no real catalogue writes.

- Catalogue third fixture test checks independent per-image headline/detail mutations, displayed card headline and metadata-only PATCH omitting unchanged images.

- Theme association coverage: live active celebration source and displayed associations, unchecked create selector; isolated fixture tests active association change, preservation of previous inactive associations, and no association rewrite on metadata-only PATCH.

- Category icon checks: actual Havan, Ramayan Path and Griha Pravesh icon keys, selector preview and isolated create/edit icon payloads, rejection of empty new icon selection and neutral fallback for legacy unknown values.

- Optional celebration traditions: live Havan Hindu metadata, controlled tradition checkboxes and canonical payload in isolated editor tests, universal empty list, and unchanged legacy metadata omitted from PATCH.

- Live category regression also checks active Sikh Kirtan (At Home), retained inactive Gurpurab with its icon, and the original Haldi paste-bowl SVG.
