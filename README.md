# NorthBridge University Frontend

This repository is a frontend-only university management application containing the public website, Admin Panel, Student Portal and Teacher Portal.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Static demo mode

The application is intentionally locked to local demo mode. It does not require a backend server and does not send HTTP requests to an API.

- Public website pages retain their existing layout, content structure, styles and navigation.
- Public programmes, departments and scholarships are loaded from local files in `src/data`.
- The Admin Panel is consolidated under `src/admin` and uses a refreshed responsive light-blue shell.
- The superseded duplicate Admin Panel under `src/pages/admin` and its inactive route/layout files have been removed.
- Existing service functions use a local browser-data facade in `src/services/localDataClient.ts`. It reads and writes local fixtures and browser storage directly; it does not use HTTP, Axios or a backend server. This preserves existing page contracts while the UI is in frontend-only development.
- Demo CRUD changes are stored in browser `localStorage`.
- The NorthBridge local service adapter uses `northbridge-static-demo-api-v1`; the standalone Campus ERP workspace uses `northbridge-campus-erp-standalone-v1`.

## Demo administrator login

- Email: `admin@northbridge-university.edu`
- Password: `AdminDemo2026!`

Other demo credentials are defined in `src/services/providers/demo/demoState.ts`.

## Reset demo data

Clear the site's local storage in browser developer tools to restore the seeded data. The service adapter also exports `resetStaticDemoData()` from `src/services/localDataClient.ts` for a future in-app reset action.

## Important limitations

This is a frontend demo. Changes are local to the current browser and are not shared between users or devices. Payments, document uploads, email delivery, notifications and authentication are simulations. No official student, employee, finance or academic records are created.

## Public website preservation

Public page components, public layouts, public navigation and public styles were not redesigned. Only their data-access services were switched to local static sources so the existing website no longer depends on a backend API.


## Four application workspaces

The Admin Panel application launcher provides links to the four university applications:

- Campus ERP: `/admin/campus-erp` (standalone Campus ERP Phase 2 source)
- HRMS: `/admin/hrms` (preserved integrated HRMS)
- Student Portal & LMS: `/student/login` then `/student/*` (standalone Student Portal source)
- Teacher Portal & LMS: `/teacher/login` then `/teacher/*` (standalone Teacher Portal source)

The Public Website remains at `/` and its public page UI has not been redesigned. Applicant admission routes remain separate from the authenticated Student Portal workspace.

HRMS includes Employee Management, Recruitment & Selection, Faculty Management, Attendance & Leave, Payroll & Compensation, Contracts & Service, Performance Management, and HRMS Reports & Settings. Its pages use local mock data and are routed under `/admin/hrms`.

## Admin page access control and reporting

- Open `/admin/access-control` to configure role-based page permissions.
- Available roles: Super Administrator, Administrator, Admissions Officer, Academic Officer, Finance Officer, HR Manager, Faculty Member, Librarian, Student Services Officer, and Auditor.
- Permissions: view, create, edit, delete and export. View access is enforced globally; report exports honor export access. Existing CRUD controls still need per-button enforcement for create/edit/delete.
- Open `/admin/reports` to browse 104 registered Admin report entries covering Campus ERP internal screens and HRMS dashboard/module screens.
- The Admin header provides a Page report shortcut for the current route.
- Report catalogs and page report examples export as CSV.

All access-control rules and report rows are local frontend demo behavior. Production authorization must be enforced by a backend. See `docs/ADMIN_ACCESS_CONTROL_AND_REPORTING.md` and `docs/UNIVERSITY_APPLICATIONS_INTEGRATION.md`.


## Standalone application integration

The current frontend uses four independent application workspaces:

- Campus ERP: the standalone Campus ERP Phase 2 application, mounted at `/admin/campus-erp`.
- HRMS: the integrated HRMS module tree, mounted under `/admin/hrms`.
- Student Portal & LMS: the standalone Student Portal application, mounted under `/student/*`.
- Teacher Portal & LMS: the standalone Teacher Portal application, mounted under `/teacher/*`.

Student and Teacher portal internal navigation is URL-backed so direct routes, refresh, and browser history remain usable. Campus ERP pages are rendered inside the shared NorthBridge Admin layout. Each Campus ERP screen has an Admin URL and is navigated from the Admin sidebar; the standalone Campus ERP sidebar and header are not shown in the integrated route. Applicant admission routes remain separate from the authenticated Student Portal workspace. The Public Website routes are unchanged.

All standalone application data is still demo/local frontend data; no backend integration or shared identity/data service is introduced by this integration.


## SIS backend foundation

A separate Node.js/Express/Prisma/PostgreSQL API is available in `backend/`. See `backend/README.md` and `docs/PHASE_12_SIS_BACKEND_FOUNDATION.md` for setup, environment variables and endpoints. The existing SIS UI remains in demo/localStorage mode; the API helper is prepared, but page-by-page API migration is a separate integration phase.

### Frontend demo operations update

Phase 13 adds interactive demo record management to Student Portal and Teacher Portal module detail screens. Records can be created, edited, searched, filtered, deleted, and exported to CSV. Changes persist in browser localStorage only. See `docs/PHASE_13_PORTAL_FRONTEND_DEMO_OPERATIONS.md` for scope and manual QA steps.
