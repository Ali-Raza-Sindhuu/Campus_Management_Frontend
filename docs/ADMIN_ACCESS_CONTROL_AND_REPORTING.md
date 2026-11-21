# Admin Panel — Page-level Access Control and Reporting

## Access-control roles

The frontend demo defines:

- Super Administrator
- Administrator
- Admissions Officer
- Academic Officer
- Finance Officer
- HR Manager
- Faculty Member
- Librarian
- Student Services Officer
- Auditor

## Permission actions

Each registered Admin Panel page has five independently configurable actions:

- View
- Create
- Edit
- Delete
- Export

The Access Control page is available at `/admin/access-control`. It provides a role selector, page search, permission matrix and local save action. Permission settings are stored in browser localStorage under `northbridge-admin-access-matrix-v1`.

The Admin shell includes a demonstration role-preview selector. Changing the preview role filters the Admin navigation and causes the page guard to block routes without view permission. Report exports check the selected role's export permission.

## Reports coverage

The Reports & Insights page is available at `/admin/reports`. The current registry contains 104 Admin-level report entries:

- 20 Campus ERP internal screens from the standalone Campus ERP app, linked through its hash navigation
- HRMS dashboard and 79 HRMS module screens
- Application Workspace, Campus ERP, HRMS, Reports and Access Control entry pages

The catalog provides:

- One report entry for each registered Admin page
- Search and module filtering
- Page-level report detail
- Current-role view and export access indicators
- CSV export of page report samples
- CSV export of the report catalog
- A Page report action in the Admin header for routes inside the Admin shell

The Student and Teacher portals are separate user-facing workspaces and are not included in the Admin page report registry.

Report rows are illustrative demo records. They validate report navigation, access checks and CSV export behavior; they are not operational records from the Campus ERP or HRMS datasets.

## Security limitation

This is frontend-only access control. Page visibility is enforced by the route guard and navigation filter. The report catalog and CSV export honor view/export permissions. Create, edit and delete permissions are stored in the role matrix but are not yet universally wired to every CRUD control. This is not a security boundary. Production authorization must be enforced by the backend on every API request, including record ownership and field-level rules.

## Backend access-control API mode

Set `VITE_ACCESS_CONTROL_API_ENABLED=true` and `VITE_SIS_API_BASE_URL=http://localhost:8000/api` in the frontend `.env` to use the backend-backed Admin login, staff account list/create/activate/suspend/password reset, role permission matrix, and access audit log. The frontend `.env` is local-only; use `.env.example` for development templates and `.env.production` for deployment placeholders.

The backend exposes the access-control endpoints under `/api/v1/admin/access-control`. Requests require an authenticated `ADMIN` or `SUPER_ADMIN` session. Staff passwords are hashed by the server, account actions revoke sessions when needed, and successful changes are recorded in `audit_logs`.

The registered-page catalog remains frontend metadata. The saved page/action matrix is persisted in backend permission tables and can drive frontend navigation, but existing business API routers still need explicit page-permission middleware before those matrix entries enforce CRUD/export rights server-side. Do not treat frontend checks as authorization.
