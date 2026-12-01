# JBConX Marketing CRM

One responsive, role-aware CRM frontend for every JBConX user:

- **Management workspace** (`/admin/*`) for Super Admins, Marketing Managers and Team Leaders: dashboards, leads,
  pipeline, campaigns, follow-ups, customer visits, staff, teams, Pilot tracking, attendance, reports and administration.
- **Pilot workspace** (`/agent/*`) for Field Agents: mobile-first screens with GPS attendance, my leads and
  follow-ups, customer visits with photos, profile and consent-based live tracking.

It is a **web application** (no native app): one build, served over HTTPS, used in desktop, tablet and mobile
browsers. GPS and camera use the browser's own APIs (see `docs/FRONTEND_ARCHITECTURE.md` §6).

Everyone signs in on the same page; the role decides the workspace. Desktop, tablet and phone layouts adapt
automatically (sidebar, icon rail, drawer and bottom navigation).

## Brand & UI
- Official JBCONX logo artwork: `shared/assets/brand/`
- Brand blues (from the logo): `#00529C` (primary) and `#6096BA` (secondary). The full scale is in `shared/styles/tailwind.preset.mjs`.
- Shared UI primitives (buttons, form controls, tables, badges, responsive tables): `shared/styles/ui.css`.

## Development

```bash
npm install
npm run dev            # http://localhost:3000 — real backend (VITE_API_BASE_URL, default http://localhost:5000/api/v1)
npm run dev:mock       # http://localhost:3000 — development-only mock API, no backend needed
```

Mock accounts (password `password123`): `admin@jbconx.com`, `manager@jbconx.com`, `leader@jbconx.com`,
`agent.miller@jbconx.com` (Pilot). See [`docs/MOCK_MODE.md`](docs/MOCK_MODE.md).

Checks and builds:

```bash
npm run typecheck
npm run build          # production bundle in dist/ (set VITE_API_BASE_URL)
npm run test:smoke     # smoke tests of the unified app (mock API)
npm test               # integration suites (need a test backend)
```

## Documentation
- [`docs/FRONTEND_ARCHITECTURE.md`](docs/FRONTEND_ARCHITECTURE.md): structure, roles, routing, responsive shell, browser device features
- [`docs/BACKEND_INTEGRATION.md`](docs/BACKEND_INTEGRATION.md): what the frontend expects from the backend (current)
- [`docs/MOCK_MODE.md`](docs/MOCK_MODE.md): development-only mock mode
- [`RUN_INSTRUCTIONS.md`](RUN_INSTRUCTIONS.md): setup and sign-in
- [`docs/FRONTEND_TESTING.md`](docs/FRONTEND_TESTING.md): test suites
