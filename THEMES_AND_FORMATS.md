# Themes, Styles, Typography & Market Formats

Verified specification of all CSS stylesheets, tokens, typography, accessibility behaviors, and India market formats in `f-vellure-vendor-admin-web-app`.

---

## 1. Stylesheet Architecture

| File | Loaded By | Scope & Purpose |
| --- | --- | --- |
| `src/app/globals.css` | `src/app/layout.tsx` | Tailwind CSS v4 import (`@import "tailwindcss";`), document `:root` light color-scheme (`#f8f9fb` bg, `#28282e` ink), box-sizing reset, global `:focus-visible` (`2px solid #74344d`, `outline-offset: 3px`), and global `@media (prefers-reduced-motion: reduce)` rule. |
| `src/app/portal.css` | `src/app/layout.tsx` | Complete scoped design system under `.v-portal` and `.v-login`: tokens, typography, layout (`v-workspace`, `v-sidebar`, `v-topbar`, `v-main`), cards, metrics, charts, data tables, dialogs/drawers, badges, onboarding wizard, auth split-panel (`v-auth`), RTL support (`[dir="rtl"]`), and responsive breakpoints (`>=1600px`, `<=1250px`, `<=900px`, `<=650px`). |
| `src/app/local-marketplace/workspace.css` | `src/app/local-marketplace/page.tsx` | Scoped overrides under `.v-portal.lm-workspace` for the dev-only local marketplace studio (warm ivory/burgundy/gold palette, sticky 230px sidebar, 4-photo mosaic gallery, wedding plan grouping, breakpoints `<=1000px` and `<=760px`, reduced motion). |

---

## 2. CSS Custom Properties (Tokens)

### Portal Scope (`.v-portal, .v-login` in `src/app/portal.css`)

| Token | Value | Usage |
| --- | --- | --- |
| `--v-bg` | `#f8f9fb` | Page/workspace background |
| `--v-surface` | `#fff` | Card, sidebar, topbar, dialog surface |
| `--v-ink` | `#28282e` | Primary text & headings |
| `--v-muted` | `#8b8b95` (overridden to `#6f707b` at line 1421 for contrast) | Secondary/muted text |
| `--v-border` | `#eaebef` | Hairline borders & dividers |
| `--v-plum` | `#74344d` | Primary brand accent, primary button, active links, focus ring |
| `--v-plum-light` | `#f5edf0` | Active nav item fill |
| `--v-success` | `#388469` | Positive semantic accent |
| `--v-gold` | `#b59459` | Secondary brand/product accent |
| `--v-radius` | `12px` | Card border radius |

### Local Marketplace Scope (`.v-portal.lm-workspace` in `src/app/local-marketplace/workspace.css`)

| Token | Value | Usage |
| --- | --- | --- |
| `--v-bg` | `#fbf7f2` | Warm ivory canvas |
| `--v-surface` | `#fffdfa` | Warm card surface |
| `--v-ink` | `#34282c` | Deep warm ink |
| `--v-muted` | `#6d5c60` | Muted plum-grey text |
| `--v-border` | `#e9ded5` | Warm stone border |
| `--v-plum` | `#5b263e` | Deep burgundy primary |
| `--v-plum-light` | `#f3e7ed` | Active filter pill fill |
| `--v-gold` | `#986c37` | Warm bronze-gold accent |
| `--v-success` | `#27684c` | Positive badge accent |
| `--lm-deep` | `#3a1727` | Headings and stat figures |
| `--lm-sidebar` | `#321724` | Dark burgundy sidebar |

### Status Badge Classes (`.v-badge.<status>`)
- `positive`, `paid`, `completed`, `approved`: `#ecf6f0` bg / `#3f8869` text
- `pending`, `new`, `draft`: `#fff6e7` bg / `#b38636` text
- `confirmed`, `accepted`, `submitted`: `#edf2ff` bg / `#617db7` text
- `checked_in`, `ready`: `#f2ecf8` bg / `#9270b1` text
- `cancelled`, `failed`: `#fff0f0` bg / `#b95a5a` text
- Default (`neutral`): `#f3f3f6` bg / `#777780` text

---

## 3. Typography & Design-System Alignment

### Currently Implemented in CSS
- `globals.css`: `:root { font-family: Arial, Helvetica, sans-serif; }`
- `portal.css`: base sets `Arial, Helvetica, sans-serif; font-size: 13px; line-height: 1.5;`, later overridden at line 1421–1422 to `font-family: "Segoe UI", Arial, sans-serif;` for `.v-portal, .v-login` and headings (`h1`, `h2`, `h3`).
- Brand marks (`.v-brand`, `.v-login-brand`, `.v-business .v-avatar`) and `.lm-workspace` display headings (`.lm-brand span`, `.lm-topbar h1`, `.lm-panel h2`, `.lm-stat strong`, `.lm-function h3`) use `Georgia, serif`.
- `.lm-id` uses `ui-monospace, monospace`.

### Target Design-System Rules (`COMPONENTS.md` & `../DESIGN_SYSTEM.md`)
> [!NOTE]
> `COMPONENTS.md` and `../DESIGN_SYSTEM.md` define target design-system requirements that are **not yet wired in `layout.tsx` / `portal.css`**:
> - **IBM Plex fonts**: `IBM Plex Serif` for hierarchy and `IBM Plex Sans` for body text and button labels (not currently loaded via `next/font/google` or `@font-face` in `src/app/`).
> - **Persistent accessibility text scaling**: user-adjustable persistent text size control (not yet implemented in `PortalProvider` or `Shell`).
> - **Light/dark tokens**: `globals.css` / `portal.css` currently define only `color-scheme: light` tokens; no dark-mode token set exists yet.
> - **Honest charts & reduced motion**: **Implemented** — `RevenueChart` renders a `<details>` accessible data table with exact INR values and `revenueGeometry` scales honestly from `0` to `max * 1.18` (`min 100`); `globals.css`, `portal.css`, and `workspace.css` all include `@media (prefers-reduced-motion: reduce)`.

---

## 4. Accessibility & Responsive Rules

- **Skip link**: `.v-skip` hidden off-screen (`top: -70px; left: 250px`), visible on `:focus` (`top: 0`), targets `#main-content`.
- **Keyboard focus**: `2px solid #74344d` (`outline-offset: 3px`) in `globals.css` and `portal.css`; `2px solid #a8753e` (`outline-offset: 2px`) in `workspace.css`.
- **Native `<dialog>`**: `.v-dialog` uses `showModal()` / `close()`, backdrop click-to-dismiss, `onCancel` Escape handling, and `.v-dialog.drawer` side-sheet variant (`width: min(460px, 100vw)`).
- **Logical CSS & RTL readiness**: Uses `inset-inline-start`, `inset-inline-end`, `padding-inline`, `margin-inline-start`, `[dir="rtl"]` table/input overrides. Hindi (`hi`) explicitly keeps `direction: "ltr"`.
- **Responsive breakpoints (`portal.css`)**:
  - `>= 1600px`: `.v-main` padding-inline `45px`, `.v-main-grid` 3rd column `330px`, chart height `210px`.
  - `<= 1250px`: sidebar `210px`, `.v-main-grid` collapses to 2 columns.
  - `<= 900px`: sidebar `190px`, KPIs `2` columns, onboarding stacks vertically, auth hides `.v-auth-story`.
  - `<= 650px`: sidebar becomes slide-over drawer (`inset-inline-start: -250px` / `.open`), `.v-main-grid` 1 column, `.hide-small` hidden.

---

## 5. India Market Formats & Validation Rules

Configured centrally in `src/platform/market.ts` (`MARKET_CONFIG`) and `src/platform/india-locations.ts`:

| Domain | Format / Rule | Source |
| --- | --- | --- |
| **Country** | `"India"`, ISO2 `"IN"`, ISO3 `"IND"`, calling code `"+91"`, map center `{ latitude: 22.5937, longitude: 78.9629 }` | `src/platform/market.ts` |
| **Currency** | `"INR"`, symbol `"₹"`, locale `"en-IN"`. **All internal amounts are integer paise** (`Money.amount`); **wire API amounts are exact 2-decimal strings** (e.g. `"125000.50"`) parsed via `BigInt` in `fromApiAmount()` / serialized in `toApiAmount()`. No floating-point rupee arithmetic. | `src/platform/domain.ts`, `src/platform/format.ts`, `src/platform/api/contracts.ts` |
| **Number grouping** | `Intl.NumberFormat("en-IN")` (e.g. `1250000` -> `"12,50,000"`). | `src/platform/format.ts` |
| **Languages** | `en` (`"English"`, `"en-IN"`, `"ltr"`), `hi` (`"हिन्दी"`, `"hi-IN"`, `"ltr"`). `FUTURE_LANGUAGES`: `["pa", "ta", "te", "mr", "bn", "gu", "kn", "ml"]` (not exposed in UI). Persisted in `vellure_locale` cookie and sent as `Accept-Language`. | `src/platform/market.ts`, `src/platform/server-locale.ts`, `src/components/portal/providers.tsx` |
| **Timezone & Dates** | `"Asia/Kolkata"` (`"+05:30"`). Backend timestamps are UTC ISO 8601; UI formats in IST (`date()`, `time()`). Feature editor converts `datetime-local` inputs using `+05:30`. | `src/platform/market.ts`, `src/platform/format.ts`, `src/features/content/feature-editor.tsx` |
| **Mobile Phone** | National 10-digit Indian mobile starting with `6–9` (`/^[6-9]\d{9}$/`), optional `+91` prefix, normalized to `"+91XXXXXXXXXX"` by `normalizeMobile()`. Placeholder `"98765 43210"`. | `src/platform/market.ts`, `src/platform/domain.ts`, `src/platform/api/contracts.ts` |
| **PIN Code (`postalCode`)** | 6 digits, cannot start with `0`: `/^[1-9]\d{5}$/`. Labeled `"PIN Code"`, placeholder `"110001"`. | `src/platform/market.ts`, `src/platform/domain.ts` |
| **States & UTs** | `INDIA_SUBDIVISIONS`: **28 States** + **8 Union Territories** = **36** 2-letter codes (`AP`, `AR`, `AS`, `BR`, `CG`, `GA`, `GJ`, `HR`, `HP`, `JH`, `KA`, `KL`, `MP`, `MH`, `MN`, `ML`, `MZ`, `NL`, `OD`, `PB`, `RJ`, `SK`, `TN`, `TS`, `TR`, `UP`, `UK`, `WB` + `AN`, `CH`, `DH`, `DL`, `JK`, `LA`, `LD`, `PY`). `DEMO_CITIES` provides 20 sample Indian cities (city input is free text). | `src/platform/india-locations.ts` |
| **Business Registration Types** | `BUSINESS_TYPES`: `"Individual / Proprietor"`, `"Sole Proprietorship"`, `"Partnership"`, `"LLP"`, `"Private Limited Company"`, `"Public Limited Company"`, `"Other"`. | `src/platform/market.ts` |
| **PAN** | Optional in onboarding (`z.string().max(10).default("")`); auto-uppercased in `BusinessIdentityFields`; masked in review step as `••••••${pan.slice(-4)}`. | `src/platform/domain.ts`, `src/components/portal/market-fields.tsx`, `src/features/onboarding/onboarding.tsx` |
| **GSTIN** | Optional in onboarding (`z.string().max(15).default("")`); auto-uppercased in `BusinessIdentityFields`; masked in review step as `•••••••••••${gstin.slice(-4)}`. | `src/platform/domain.ts`, `src/components/portal/market-fields.tsx`, `src/features/onboarding/onboarding.tsx` |
| **Bank Account & IFSC** | `BankAccountInput`: `accountHolderName`, `bankName`, `accountNumber`, `confirmAccountNumber`, `ifscCode`, `branchName`, `upiId?`. `VendorBankAccount`: includes `ibanMasked` (legacy wire field), `accountNumberMasked?`, `ifscCode?`, `branchName?`. Display masking via `maskAccountNumber` -> `•••• •••• XXXX`. | `src/platform/market.ts`, `src/platform/entities.ts` |
| **Payment Method Labels** | `PAYMENT_METHOD_LABELS`: `UPI`, `CREDIT_CARD` ("Credit Card"), `DEBIT_CARD` ("Debit Card"), `NET_BANKING` ("Net Banking"), `WALLET` ("Wallet"), `COD` ("Cash on Delivery"). | `src/platform/market.ts` |
