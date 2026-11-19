# Four Standalone Workspaces

## Source-of-truth boundaries

| Workspace | Active implementation | Entry route |
|---|---|---|
| Campus ERP | `src/apps/campus-erp` from Campus ERP Phase 2 standalone source | `/admin/campus-erp` |
| HRMS | Existing integrated HRMS modules | `/admin/hrms` |
| Student Portal & LMS | `src/apps/student-portal` from Student Portal standalone source | `/student/*` |
| Teacher Portal & LMS | `src/apps/teacher-portal` from Teacher Portal standalone source | `/teacher/*` |

The previous Student and Teacher page trees are no longer mounted by the active route configuration. Campus ERP module screens are mounted inside the shared Admin layout and navigated through the Admin sidebar using URL-backed routes. The standalone Campus ERP sidebar/header are not used in the integrated Admin route. Applicant admission pages remain separate and are not the authenticated Student Portal.

## Navigation behavior

Student and Teacher page navigation uses React Router paths, so direct links, refresh, and browser back/forward update the active page. Campus ERP retains the standalone application's hash-based navigation. HRMS retains its module/page routes.

## Reporting and access control

The Admin report registry includes Campus ERP internal screens (represented by hash routes) and all registered HRMS screens. Admin navigation exposes only the application launcher, Campus ERP, HRMS, Reports, and Access Control.

## Demo-mode limitation

The standalone projects remain frontend-only. Their local sample data is not automatically synchronized with HRMS, Campus ERP, Student Portal, or Teacher Portal records. Real SSO, shared records, backend authorization, file storage, and server-side reporting require backend services.
