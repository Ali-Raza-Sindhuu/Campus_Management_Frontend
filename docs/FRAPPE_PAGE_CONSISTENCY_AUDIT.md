# NorthBridge Frappe-Inspired Page Consistency Pass

## Scope updated
- Shared Admin design tokens now use Inter Variable, NorthBridge emerald, neutral page surfaces, consistent borders, and shared control dimensions.
- Admin shell spacing, sidebar text wrapping, nested navigation overflow, topbar and content rhythm are normalized.
- Reusable PageHeader now uses a compact title hierarchy, consistent description typography, and a bottom divider.
- Admin pages receive shared typography, table headers/rows, form focus states, card radii, and restrained shadows.
- Campus ERP embedded workspace now inherits the same typography, color, form, table, and radius tokens.
- Standalone Student and Teacher portals use the same font family and token palette while retaining their own user-facing navigation.
- Existing Student Portal & LMS and Teacher Portal & LMS administrative dashboards and module-detail views remain under `/admin/student-lms` and `/admin/teacher-lms`.

## Page inventory
- Campus ERP: 20 registered screens, including dashboard, institution, organization, academic setup, admissions, student lifecycle, HR, finance, library/clearance, and facilities.
- HRMS: existing module/page registry and source files retained.
- Student Portal: 8 user-facing portal modules retained; 8 corresponding administrative module views are available under the Admin workspace.
- Teacher Portal: 12 user-facing portal modules retained; 12 corresponding administrative module views are available under the Admin workspace.
- Main Admin: dashboard, reports, access control, HRMS dashboard/module routes, Campus ERP, and portal administration dashboards.

## Preservation
- No module was intentionally removed.
- No API workflow, Redux store, or role mapping was intentionally rewritten as part of this visual consistency pass.
- Student and Teacher login routes remain separate and are not used as Admin sidebar destinations.
- Public website routes and page content remain outside the visual refactor scope.

## Verification
- TypeScript/TSX syntax transpilation: 351 files, zero syntax diagnostics.
- Local relative and alias import scan: zero unresolved imports.
- ZIP archive integrity: passed.
- Full `tsc --noEmit` and `vite build`: not run because `node_modules` is not present in this workspace.
- Runtime visual QA in browser: not run; responsive styles were checked statically only.
