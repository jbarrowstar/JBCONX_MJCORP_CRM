# JBConX Marketing CRM - Frontend Architecture

## 1. Overview

The CRM frontend is **one responsive, role-aware application**. Every user signs in on the same page and the
signed-in role decides the workspace:

| Workspace | Roles | Routes | Experience |
| --- | --- | --- | --- |
| Management | Super Admin, Marketing Manager, Team Leader | `/admin/*` | Enterprise CRM: dashboards, leads, pipeline, campaigns, staff, teams, tracking, attendance, visits, reports, administration |
| Pilot | Field Agent ("Pilot") | `/agent/*` | Mobile-first field app: home, my leads & follow-ups, GPS attendance, customer visits with photos, profile, consent-based live tracking |

It is a **web application**: the same build is served over HTTPS and used in desktop, tablet and mobile browsers.
There is no native app (no Capacitor/Android project); "mobile" means the responsive layout in mobile browsers.
Browsers that support it may optionally offer "Add to Home Screen" (PWA manifest + service worker), which is never required.
Until Dec 2026 the two workspaces were separate apps (`admin-web`, `agent-mobile`) with their own entry points,
stores, routers, login pages and dev servers; they were consolidated without changing features or the backend contract.

## 2. Directory structure

```
JBCONX_MJCORP_CRM/
├── index.html                 # the single entry document (PWA meta, viewport-fit=cover for phones)
├── package.json               # one package: scripts + all dependencies (web only)
├── vite.config.ts             # one dev server (port 3000) and one production build (dist/)
├── vitest.config.ts           # integration suites (need a test backend)
├── vitest.smoke.config.ts     # smoke suites (mock API, no backend)
├── tailwind.config.js         # uses shared/styles/tailwind.preset.mjs (JBCONX brand tokens)
├── public/                    # favicon, PWA manifest + service worker, icons
├── src/
│   ├── main.tsx / App.tsx     # single entry point: Provider → Router → AuthGate → AppRoutes
│   ├── routes/index.tsx       # the one route table: /login, /admin/*, /agent/*, legacy redirects (code-split pages)
│   ├── device/                # browser APIs: geolocation (navigator.geolocation), photo validation
│   ├── redux/                 # one store (auth, ui, notification, toast) + one RTK Query API
│   │   └── services/          # authApi, crmApi, staffApi, teamApi, fieldApi, dashboardApi
│   ├── components/
│   │   ├── layout/            # AppShell, Sidebar, Header, BottomNav, navigation.ts (role-aware menu model)
│   │   ├── common/            # Modal, Sheet (bottom sheet), ConfirmDialog, Pagination, States, ToastHost, PWA prompt…
│   │   └── charts/            # chart theme
│   ├── features/
│   │   ├── auth/              # LoginPage (all roles), AuthGate, RequireRole, ChangePasswordModal
│   │   ├── dashboard, leads, campaigns, followups, visits, attendance, staff, teams,
│   │   │   tracking, reports, integrations, onboarding, settings     # management workspace
│   │   └── agent/             # Pilot workspace: dashboard, leads, attendance, visits, profile, tracking
│   ├── hooks/                 # useDebounced, useMediaQuery
│   ├── utils/                 # exports
│   └── styles/globals.css
├── shared/                    # framework-agnostic core used across the app
│   ├── api/                   # DTO types, error normalisation, base query
│   ├── auth/                  # auth slice, session restore, roles & workspace helpers, web token storage
│   ├── components/            # JBConXLogo (official artwork), badges, maps, location modal…
│   ├── assets/brand/          # official JBCONX logo files
│   ├── styles/                # tailwind preset (brand blues #00529C / #6096BA) + UI primitives (ui.css)
│   ├── mock/                  # DEVELOPMENT-ONLY mock API (removed from production builds)
│   └── types, constants, utils
├── tests/                     # management integration suites (real backend)
│   ├── agent/                 # Pilot integration suites (real backend)
│   └── smoke/                 # unified-app smoke tests (mock API)
└── docs/
```

## 3. Authentication and roles

- **One login page** (`src/features/auth/LoginPage.tsx`) calls `POST /auth/login` for every role. Unknown roles are
  refused (token revoked). Management sessions are tab-only unless "Keep me signed in" is ticked; Pilot sessions are
  always kept in their phone's browser (localStorage), as the former Pilot app did. Token storage:
  `shared/auth/tokenStorage.ts` (sessionStorage / localStorage, key `jbconx.crm.token`).
- **One AuthGate** restores a stored token with `GET /auth/me` on start-up.
- **Role helpers** live in `shared/auth/roles.ts`: `MANAGEMENT_ROLES`, `isFieldAgentRole`, `homePathFor(role)`
  (`/admin/dashboard` or `/agent/dashboard`), `pathAllowedFor(role, path)`, plus the existing hierarchy helpers.
- **Route protection** (`RequireRole`): `/admin/*` requires a management role, `/agent/*` requires `field_agent`;
  Integrations and Settings stay limited to Super Admin and Marketing Manager. A signed-in user who opens the other
  workspace is sent to their own home. After sign-in, a user returns to the page they asked for when it belongs to
  their workspace. The backend remains the authority and re-checks every request.
- Sign-out (`src/redux/session.ts`) revokes the token on the server (best effort) and clears local state; a 401 for a
  dead session signs the user out everywhere.

## 4. Application shell and responsive behaviour

`AppShell` is shared by every role. The menu comes from one model (`components/layout/navigation.ts`), filtered by role.

| Screen | Management roles | Pilots |
| --- | --- | --- |
| Desktop (≥ 1024px) | Collapsible sidebar (expanded / icon rail), breadcrumb header with user, change password, sign out | Sidebar with the five Pilot destinations, header with date and employee code |
| Tablet (768–1023px) | Icon rail + menu button opening the full drawer | Full Pilot sidebar |
| Phone (< 768px) | Compact header, bottom bar (Home, Leads, Follow-ups, Visits, **More** → full drawer) | Compact header, bottom bar (Home, Leads, Attendance, Visits, Profile) |

- The bottom bar is part of the shell's flex column, so it never covers content; safe-area insets are respected.
- Data tables marked `table-stack` (leads, follow-ups, visits, staff, attendance, campaigns, tracking sessions,
  webhook logs) turn into labelled cards on phones and stay full tables on tablets and desktops.
- Long filter bars (Lead Management) fold behind a "Filters" button on phones.
- **Overlays** (`Modal`, Pilot `Sheet`, lead/visit drawers, customer-location dialog) share
  `shared/components/Overlay.tsx`: they render into `<body>` through a portal (so no ancestor with
  `transform`/`backdrop-filter` such as the blurred header can clip them), lock background scrolling, move focus in and
  back to the opener, and close the top-most overlay on Escape. Their height is capped to the visible viewport
  (`.overlay-panel`, using `dvh` and safe-area insets; `interactive-widget=resizes-content` makes it shrink with the
  on-screen keyboard in Chromium browsers). Dialog buttons live in a `.modal-actions` row that stays pinned at the bottom while fields scroll.
  Phones get bottom sheets, larger screens centred cards. Form fields use 16px text on touch screens to stop iOS zoom.
- Filter bars on phones use `.filter-grid` (two controls per row, `filter-full` for search / date ranges).
- The Kanban pipeline scrolls horizontally with snap points on phones.
- Pages are code-split per screen, so a Pilot's phone never downloads management screens.
- The PWA install card and the dev-only MOCK MODE pill sit above the bottom bar on phones and in the corner on larger
  screens; it only appears when the browser offers installation, never once installed, and can be dismissed.

## 5. State and data

- One Redux store (`auth`, `ui`, `notification`, `toast`) and **one RTK Query API** (`baseApi`) with endpoint groups
  injected per domain. Endpoints used only by Pilots (`/tracking/sessions/mine`, `accept`, `decline`,
  `POST /tracking/events`, `PATCH /users/me`) and management-only endpoints live side by side; the API contract is
  unchanged.
- Server data is never copied into normal slices.

## 6. Device features in the browser

The CRM uses standard browser APIs only (Capacitor and its plugins were removed in Dec 2026).

| Feature | Browser API | Requirements and fallbacks |
| --- | --- | --- |
| GPS for attendance check-in/out, visits, customer location, live Pilot tracking | `navigator.geolocation` (`src/device/geolocation.ts`) | Secure origin only (`https://`, or `http://localhost` in development) and the user's permission. Each failure has its own message: insecure page, unsupported browser, permission denied, position unavailable, timeout. Coordinates are never invented. If the organisation allows it, attendance can continue without location. |
| Live tracking pings | `navigator.geolocation` on a timer while the Pilot's page is open | Browsers pause timers in background tabs and when the phone is locked, so pings are only sent while the CRM is open and visible. This is a web limitation. |
| Visit photos | `<input type="file">`: **Take photo** (`capture="environment"`, opens the camera on mobile browsers) and **Choose photos** (gallery / file chooser, several at once) | JPEG/PNG/WebP, max 5 MB each, max 5 per visit; the server checks again. Desktop browsers show a file chooser for both. |
| Session | `sessionStorage` / `localStorage` | Storage can be unavailable (private mode / blocked); the app then behaves as signed out after reload. |
| Install (optional) | Web App Manifest + service worker (`public/manifest.json`, `public/sw.js`, production only) | Only an "Add to Home Screen" shortcut to the same web app; nothing depends on it. |

## 7. Development workflow

```bash
npm install
npm run dev          # http://localhost:3000 (real backend at VITE_API_BASE_URL)
npm run dev:mock     # http://localhost:3000 with the development-only mock API
npm run typecheck
npm run build        # dist/
npm run test:smoke   # unified-app smoke tests (no backend)
npm test             # integration suites (need a test backend, see docs/FRONTEND_TESTING.md)
```
