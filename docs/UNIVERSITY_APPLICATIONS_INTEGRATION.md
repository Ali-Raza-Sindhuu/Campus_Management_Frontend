# NorthBridge University — Four Standalone Application Workspaces

## Application boundaries

The NorthBridge frontend now exposes four application workspaces while preserving the Public Website:

| Application | Frontend entry point | Active source |
|---|---|---|
| Public Website | `/` | Existing NorthBridge public pages and layouts |
| Campus ERP | `/admin/campus-erp` | `src/apps/campus-erp`, integrated from the standalone Campus ERP Phase 2 source |
| HRMS | `/admin/hrms` | Existing integrated HRMS implementation in `src/admin/hrms` |
| Student Portal & LMS | `/student/*` | `src/apps/student-portal`, integrated from the standalone Student Portal source |
| Teacher Portal & LMS | `/teacher/*` | `src/apps/teacher-portal`, integrated from the standalone Teacher Portal source |

The Public Website route tree and public page components remain unchanged. The Admin Application Workspace page links to the four applications. Reports and Access Control remain available in the Admin shell.

## Campus ERP

Campus ERP keeps its own Redux store, components and module screens, but every screen is mounted inside the shared NorthBridge Admin layout. Its navigation is provided by the Admin sidebar, with URL-backed routes such as `/admin/campus-erp/setup-institution`; the standalone Campus ERP sidebar and header are not rendered in the integrated Admin route. The embedded store uses the separate `northbridge-campus-erp-standalone-v1` browser storage key so it does not hydrate records from the previous Campus ERP prototype.

Its standalone source includes the dashboard, institutional setup, academic setup, admissions workflow, student lifecycle, finance, HR/LMS, library and clearance, and facilities/rooms screens.

## HRMS

The existing integrated HRMS is preserved under `src/admin/hrms`. It includes:

- Employee Management
- Recruitment & Selection
- Faculty Management
- Attendance & Leave
- Payroll & Compensation
- Contracts & Service
- Performance Management
- HRMS Reports & Settings

HRMS pages remain routed through `/admin/hrms/:module/:page`, with record detail routes supported through `/admin/hrms/:module/:page/:id`.

## Student Portal & LMS

The standalone Student Portal is mounted under `/student/*`. Its internal navigation is mapped to React Router paths, so direct URLs, page refresh, and browser back/forward navigation update the selected page. The applicant admission workflow and its login/checkout pages remain separate from the authenticated Student Portal workspace.

## Teacher Portal & LMS

The standalone Teacher Portal is mounted under `/teacher/*`. Its internal navigation is mapped to React Router paths, so direct URLs, page refresh, and browser back/forward navigation update the selected page. The existing teacher login page is retained.

## Legacy implementation cleanup

The previous Campus ERP Admin page route tree and sidebar entries are no longer active. The previous Student and Teacher portal page implementations and their shared portal layouts were removed after replacing their route usage with the standalone applications. Applicant admission services and screens were retained because they are still used by the public/applicant admission flow.

## Frontend-only operating model

- The standalone Student and Teacher apps use their supplied demonstration data and local UI state.
- Campus ERP uses its own Redux demo state and a separate localStorage namespace.
- HRMS continues to use its existing local/mock data implementation.
- The applications do not yet synchronize records through a shared backend or identity service.
- File storage, authentication integration, server-side authorization and operational reporting require backend services.

The applications are separate UI and route workspaces inside one Vite frontend, not separate deployments or security domains.
