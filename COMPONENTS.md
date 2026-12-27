# Vendor web and admin web
- src/app/vendor: authenticated vendor workspace for vendors' own past-event images, venue and listing details. Verify actual editor/upload capability before claiming it is live.
- src/app/admin and src/app/local-marketplace: management and local simulation; moderation, publication, and roadmap access stay behind admin roles.
- src/app/login, register, session, api: existing auth/session and request boundaries; redesign does not widen access.
Use IBM Plex, persistent accessibility text size, light/dark tokens and reused components. Keep charts honest and reduced-motion friendly. No customer web checkout. See ../DESIGN_SYSTEM.md.

Verified source: vendor/layout.tsx requires vendor and admin/layout.tsx requires admin. The current /vendor/portfolio page delegates to the profile ModuleState; portfolio upload and publishing have not been verified here.
