# Local marketplace admin

This development-only Next.js workspace is separate from the deployed Vendor Portal. It consumes the shared Vellure local backend contract and does not seed or invent vendor or transaction data.

## Run

From this web project's directory: `npm run dev -- --hostname 127.0.0.1` (port 3001). Reuse the running development process if it already binds loopback. Start the shared local pilot API on port 4100 before opening [the local admin route](http://127.0.0.1:3001/local-marketplace). Click **Open admin workspace** to get an ephemeral test-persona session. The same link is found on the local sign-in page. This route is not available in production builds or for non-loopback hostnames.

## Modules and reuse

- `src/app/local-marketplace/`: server-side development/host guard and locally scoped styles. Existing portal pages are unchanged apart from the development navigation link on the sign-in screen.
- `src/features/local-marketplace/client.ts`: shared type-only models and validated API envelopes. Uses INR paise for calculations/displays, restricts photos to the local API and holds the API token in workspace component memory.
- `workspace.tsx`: typed navigation, request refresh, review dialog, catalogue filters and admin roadmap. Reuses the existing `src/components/portal/ui.tsx` button, card, loading, status, and dialog primitives.
- `views.tsx`: reusable gallery, listing review, recursive category view, and request/offer/payment inspection cards. All statuses are displayed from actual local backend records.
- `workspace.css`: scoped ivory, burgundy and gold design treatment, responsive grids, keyboard focus inherited from the portal, and reduced-motion support.

Approving/rejecting applies the server-protected listing mutation, then refreshes the snapshot. Monitoring requests is read-only. Booking and payment are never triggered by the admin screen and there is no payment provider connected.

## Verification

Run `npm run typecheck` and a web smoke test. For cross-app validation, submit a listing from vendor mobile, approve it here, and observe publication via customer mobile. Confirm the customer request, accepted/declined state and simulated receipt appear in the admin request panel.

 
Acceptance verified against the running local API: browser approval and rejection change catalogue visibility as expected, the five-photo gallery renders, navigation works, and narrow viewports do not overflow. Run the isolated test with `node node_modules/@playwright/test/cli.js test --config playwright.local-marketplace.config.ts`. This writes two labeled fictional listings into the local pilot database; do not run against production.

## Multi-vendor wedding pilot

The approvals view combines status with the vendor and wedding-function filters. Vendor filtering uses the backend vendor ID rather than display name (older records fall back to the display name). Listing and request cards display backend service and function labels. Requests sharing a wedding ID appear together and are split by function; older requests without a wedding ID stay in Standalone requests. Booking counts are based on persisted request status. All actions remain on the loopback test backend.

## Premium workflow refresh

The operations shell uses a sticky desktop navigation rail and a horizontally scrollable phone navigation. Vendor approvals pair status, vendor and function filters with a visible result count and pending-first ordering. Review cards surface the artwork, price and details in a two-column desktop grid and a single-column mobile stack. Each photo opens independently. The desktop request groups use the same responsive grid without changing the persisted wedding associations.

The expanded local browser suite checks the 1440 and 390 pixel views, all navigation destinations and overview shortcuts, four status filters, combined vendor/function filters, reset, refresh, five photo links, dialog cancel and Escape, publication and rejection, and the 18-record simulated wedding. The suite creates three labeled fictional records. It sends no real payments or external notifications.
