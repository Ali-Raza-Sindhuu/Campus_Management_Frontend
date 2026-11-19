# NorthBridge Page-by-Page Audit — Phase 1

## Phase 1 completed: shared page consistency and first-pass audit

### Global standards applied
- Inter Variable typography for Admin, Campus ERP, and both standalone portals.
- NorthBridge emerald primary color and matching soft accent.
- Neutral page canvas, surface, and border colors.
- Consistent page title scale and table typography.
- Consistent form control radius, focus ring, and input font sizing.
- Consistent card radius and restrained shadows.
- Shared responsive spacing for narrow screens.
- Normalized legacy page utility classes inside Admin and Campus ERP so old page-level blue/sky/violet/rose accents do not compete with the shared emerald identity.
- Sidebar content is constrained to its available width; horizontal overflow is hidden.

### Areas included in the first pass
- Campus ERP embedded workspace and its registered page components.
- HRMS dashboard and all HRMS page components under the shared Admin shell.
- Student Portal & LMS administrative dashboard and module details.
- Teacher Portal & LMS administrative dashboard and module details.
- Main Admin dashboard and shared page header.

### Initial source inventory observations
- Campus ERP has a broad collection of independent page components covering institution, organization, academic setup, courses, degrees, sessions, batches, sections, timetable, admissions, HR, facilities, fees, LMS, and clearance.
- HRMS uses many separate page components and shared module helpers. A global design pass helps consistency, but page-by-page functional verification is still needed.
- The Student and Teacher admin dashboards currently include illustrative demo metrics and sample records. They are not live API-backed metrics.
- Existing module pages include a mixture of tables, forms, dialogs, and custom page headings. The global pass normalizes common styling but does not replace every modal or rebuild every page's interaction pattern.

### Phase 2 audit queue
1. Campus ERP: verify every route, list, create/edit form, filters, empty states, validation, and save feedback.
2. HRMS: verify each module's page registry, route rendering, table actions, forms, and cross-module navigation.
3. Student Portal administration: replace demo metrics with API-backed values and verify all eight module views.
4. Teacher Portal administration: replace demo metrics with API-backed values and verify all twelve module views.
5. Main Admin: role visibility, reports, access control, mobile navigation, and regression.
6. Public website and separate student/teacher sign-in experiences: regression only; do not merge them into Admin.

### Verification performed
- TypeScript/TSX syntax transpilation: 351 files, zero syntax diagnostics.
- Local relative and `@/` alias import scan: zero unresolved imports.
- ZIP integrity check: passed.
- Full `tsc --noEmit` / `vite build`: not run because `node_modules` is absent.
- Browser visual QA, live API checks, CRUD, authorization, and persistence: not run in this pass.
