# JBConX Marketing CRM - Setup & Run Instructions

## Prerequisites

1. **Node.js** (v18 or v20+ recommended) - [Download Node.js](https://nodejs.org/)
2. **npm** (comes bundled with Node.js)

---

## 1. Install dependencies

From the project folder (`JBCONX_MJCORP_CRM`):

```bash
npm install
```

> The project is now a **single application** (no `admin-web` / `agent-mobile` workspaces). If you have an older
> checkout, delete the old `node_modules` folders and run `npm install` again.

---

## 2. Run the CRM

```bash
npm run dev            # real backend
npm run dev:mock       # development-only mock API (no backend needed)
```

Open **http://localhost:3000**. There is one development server for every role.

---

## 3. Sign-in & role-based access

Everyone signs in at **http://localhost:3000/login**. The role decides where you land:

| Role | Lands on | Workspace |
| --- | --- | --- |
| Super Admin (`super_admin`) | `/admin/dashboard` | Management |
| Marketing Manager (`marketing_manager`) | `/admin/dashboard` | Management |
| Team Leader (`team_leader`) | `/admin/dashboard` (team scope) | Management |
| Field Agent / Pilot (`field_agent`) | `/agent/dashboard` | Pilot (mobile-first) |

Pilots cannot open management screens and management users cannot open Pilot screens; the menu, the routes and
the backend all enforce the role. Old Pilot links (`/dashboard`, `/leads`, `/attendance`, `/visits`, `/profile`)
still work and redirect to the right screen.

**With the real backend** (`VITE_API_BASE_URL`, default `http://localhost:5000/api/v1`): sign in with accounts that
exist in the backend database. The first Super Admin is created on the backend with `npm run create:admin`;
create Pilots and other staff from **Staff Management**.

**Without the backend (mock mode):** run `npm run dev:mock` and sign in with any of these (password `password123`):
`admin@jbconx.com`, `manager@jbconx.com`, `leader@jbconx.com`, `agent.miller@jbconx.com` (Pilot).
The login page shows buttons that fill them in. See [`docs/MOCK_MODE.md`](docs/MOCK_MODE.md).

---

## 4. Phones, tablets and desktops

The layout adapts automatically:

* **Phones:** compact header and a bottom navigation bar (Pilots: Home, Leads, Attendance, Visits, Profile;
  management: Home, Leads, Follow-ups, Visits and More for the full menu). Tables become cards.
* **Tablets:** icon-rail navigation for management (menu button opens the full menu), full sidebar for Pilots.
* **Desktops:** full, collapsible sidebar and data tables.

GPS features (attendance, visits, live tracking) need `https://` or `http://localhost` and the user's location permission.
To test on a phone on your network, use an HTTPS URL (deployment or tunnel).

---

## 5. Production build

```bash
npm run build
```

Set `VITE_API_BASE_URL` (your HTTPS API, including `/api/v1`) before building. The bundle is created in `dist/`.
