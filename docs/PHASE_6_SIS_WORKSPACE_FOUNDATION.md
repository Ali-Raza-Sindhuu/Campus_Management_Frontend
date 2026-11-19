# SIS Workspace Foundation

## Product structure
The Student Information System (SIS) is a separate first-class Admin workspace, alongside Campus ERP and HRMS. It is not a sub-page of Campus ERP and does not redirect administrators to the Student Portal.

- SIS dashboard: `/admin/sis`
- SIS module pages: `/admin/sis/:module`
- Student Portal & LMS remains a separate administration workspace.
- Student sign-in remains in the standalone Student Portal.

## SIS navigation modules
1. Student Records
2. Enrollment & Registration
3. Academic Records
4. Student Progression
5. Student Attendance
6. Documents & Verification
7. Discipline & Conduct
8. Graduation & Clearance
9. Reports & Settings

Each module has a dedicated route and an overview describing its responsibilities, planned screens and system dependencies.

## Ownership and integration boundaries
- SIS owns the authoritative student master record, student identifier and student lifecycle.
- Admission owns applicant intake and application decisions. Accepted applicants should be converted into SIS student records through a controlled, idempotent conversion workflow.
- Campus ERP owns institution structure and academic master data such as faculties, departments, programs, sessions, batches and sections.
- HRMS owns employee and faculty employment records. SIS should reference teaching staff/course assignments rather than duplicate employee records.
- Student Portal & LMS consumes approved student identity, enrollment and academic data. It must not create a second student master record.

Integration should use stable IDs and validated APIs. Do not link records by display names or duplicate whole records across workspaces.

## Access control
SIS routes are registered in the central Admin page permission registry and guarded through the existing AdminRouteGuard. Super Admin/Admin retain full access under the existing default policy. Academic Officer and Student Services receive view/create/edit/export access without delete permission by default. Other roles remain denied unless an administrator explicitly configures an override.

## Current implementation status
This phase creates the independent workspace shell, dashboard, navigation, module routes and module overview pages. The dashboard metrics are explicitly illustrative demo values. Operational CRUD screens, database tables, API endpoints, migrations, audit events and integration workflows are not implemented by this phase.

## Backward compatibility
The old Campus ERP Student Lifecycle route is retained so existing bookmarks do not break, but its sidebar shortcut is removed to avoid presenting two competing student-management workspaces. Future student master and lifecycle work should continue in SIS.
