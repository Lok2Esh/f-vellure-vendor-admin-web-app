# Scripts Reference (`scripts/`)

Verified documentation for all 7 utility, audit, codegen, and operator scripts in `scripts/`.

---

| Script | Runtime / Invoked By | Purpose & Exact Behavior |
| --- | --- | --- |
| `scripts/audit-market.mjs` | Node ESM (`node scripts/audit-market.mjs`) | Scans `src`, `public`, `tests` (plus legacy directory names if present) in `.ts`, `.tsx`, `.js`, `.jsx`, `.json`, `.html`, `.svg`, `.css`, `.md`, `.txt`, `.csv` files for forbidden legacy market strings (`/Pakistan(?:i)?\|\bPKR\b\|+92\|Karachi\|Lahore\|Islamabad\|Rawalpindi\|Faisalabad\|Multan\|Peshawar\|Quetta\|Urdu\|\bprovince\b\|postal code\|JazzCash\|CNIC\|\.pk\b\|\bRs\./i`). Exits `1` on match. |
| `scripts/generate-api-registry.mjs` | Node ESM (`node scripts/generate-api-registry.mjs`) | Parses section `## 3. Full Platform API Blueprint` of `docs/api/vellure_api_reference.md`, maps HTTP method + path + access column to `EndpointDefinition` (`audience`, `availability: "blueprint"`), and overwrites `src/platform/api/endpoints.ts`. |
| `scripts/organize-imports.mjs` | Node ESM (`npm run imports`) | Uses TypeScript Language Service (`tsconfig.json`) to run `organizeImports` on all files under `src/` and `tests/`. |
| `scripts/check-admin.cjs` | Node CommonJS (`node scripts/check-admin.cjs`) | Connects to `../../vellure-backend` Prisma client & `.env`; queries `user` (`email: "lokeshrattan3@gmail.com"`) and `role` (`SUPER_ADMIN`) and prints `{ accountExists, status, roles, superAdminRoleExists }`. |
| `scripts/provision-admin.cjs` | Node CommonJS (`node scripts/provision-admin.cjs +91XXXXXXXXXX`) | Operator bootstrap against `../../vellure-backend` Prisma DB. Validates `+91[6-9]\d{9}` arg; creates or activates `lokeshrattan3@gmail.com` with `SUPER_ADMIN` role and all DB permissions; **revokes all other admin roles & `userSession`s**; writes `SINGLE_ADMIN_PROVISIONED` `auditLog`; saves temporary password (if newly created) to `.local/admin-credentials.txt` (`mode: 0o600`). |
| `scripts/secure-feature-backend.cjs` | Node CommonJS | One-time patcher targeting `../../vellure-backend/src/modules/features/`: creates `feature-scope.guard.ts` (`FeatureScopeGuard` enforcing `ACTIVE` status, `VELLURE_ADMIN_EMAIL` for `SUPER_ADMIN`, `VENDOR_OWNER` + `vendorId` + `VENDOR_DETAIL` scoping, no `DELETE`/`PUT` for vendors) and wires it into `features.controller.ts` and `features.module.ts`. |
| `scripts/test-feature-scope.cjs` | Node CommonJS | Runs 13 `assert` unit checks against `../../vellure-backend/src/modules/features/feature-scope.guard.ts` via `ts-node` (verifying vendor scoping, foreign-feature rejection, `DELETE`/`PUT` denial, blocked status denial, `VENDOR_STAFF` denial, and `VELLURE_ADMIN_EMAIL` check). |
