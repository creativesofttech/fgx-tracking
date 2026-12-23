# FGX public tracking

Vue tracking page backed by `fgxlogistics-portal`. Displays FGX shipment ID, receiver name, destination, last successful tracking update in IST, delivery progress and newest-first scans. Courier/API identities and raw provider remarks are omitted by the backend.

The live tracking website uses the **main** branch. Its root `index.html` and `assets/` are the committed production build, ready to serve from `public_html` without a Node.js server or copying files. Pull `main` to update the static website. The older `deploy` branch is no longer needed for hosting.

Editable Vue source lives in `source/`. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to the portal's `/api/v1` URL. For local development use the actual portal port, e.g. `http://localhost:8001/api/v1`. Run `npm ci`, then `npm run dev` (port 5174). `npm run build` builds `source/` into `dist/`, then publishes and verifies the production files at the repository root. Commit the resulting `index.html`, `assets/` and `dist/` with the source changes and push `main`. Environment changes require rebuilding. Node.js is only needed on the development/build machine.

On the portal set `PUBLIC_TRACKING_ORIGINS` to the exact tracking site origin (scheme and hostname, no path or trailing slash), then rebuild Laravel configuration cache. Multiple origins are comma-separated; localhost:5174 is enabled by default. No login or API credentials are needed in the browser.

Direct links support `/?trackingid=FGX23000002` and `/?reference=FGX23000002`. Exact FGX/manual references and saved tracking numbers are accepted. Ambiguous matches require the unique FGX reference. Search and Refresh request tracking updates with a shared one-minute cooldown and lock. Failed refreshes preserve saved history and successful-update timestamps. Bookings with no scans remain visible. Unsupported/unassigned connections display cached data with Refresh disabled.
