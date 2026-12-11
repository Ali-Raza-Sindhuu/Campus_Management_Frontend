# Unified Admin Sidebar Behavior Report

Audit date: 2026-12-11

## Active layout

The active admin shell uses one unified sidebar.

- The separate app rail is not rendered.
- The separate module-switching secondary sidebar is not rendered.
- All permission-filtered modules come from `sidebarCatalog`.
- Module navigation items are flattened to one navigation level.
- The sidebar is always expanded.
- The topbar sidebar arrow is not rendered.

## Navigation structure

The unified sidebar renders:

1. A module header.
2. Direct navigation items beneath that module.
3. A section label where an existing nested catalog group supplied a label.

Existing nested catalog groups are flattened. Their navigation destinations remain unchanged.

Examples:

- Academic -> Academic Dashboard, Academic Structure items, Curriculum items, Calendar items, etc.
- Admission -> Admission Dashboard, Admission Setup items, Applications items, Tests and Interviews items, etc.
- HRMS -> Overview, Employees, and flattened HRMS section items.
- SIS -> SIS Dashboard and flattened SIS section items.

## Conditions

| Condition | Behavior |
|---|---|
| Desktop page load | One 260px unified sidebar is visible |
| Academic, Admission, or SIS route | Same unified sidebar; no special second sidebar |
| `/admin`, profile, or settings | Unified sidebar remains visible |
| Sidebar collapse action | No collapse control exists |
| Sidebar width change | Sidebar remains expanded |
| Direct URL navigation | Active link is highlighted from the current pathname |
| Page refresh | Active link is restored from the current URL |
| Module navigation item click | Existing route destination is used |
| Permission filtering | Hidden items remain hidden through `filterAdminNav()` |
| Sidebar search | Filters module labels, section labels, and item labels |
| Mobile width below 1024px | Sidebar becomes an off-screen drawer |
| Mobile menu button | Opens the unified drawer |
| Mobile close button | Closes the unified drawer |
| Desktop | No app rail, no flyout, no collapsed mode |
| Dark mode | Unified sidebar uses dark-mode compatible colors |

## Active files

- `src/admin/layouts/AdminPortalShell.tsx`
  - Re-exports the active unified shell.
- `src/admin/layouts/AdminPortalShellUnified.tsx`
  - Builds the unified module list from `sidebarCatalog`.
  - Flattens nested groups to one navigation level.
  - Renders the always-expanded sidebar and mobile drawer.
- `src/admin/layouts/Topbar.tsx`
  - Supports optional legacy topbar props for the preserved legacy component.
  - Active unified topbar does not render a sidebar arrow.
- `src/admin/styles/admin-shell.css`
  - Defines unified sidebar width, spacing, active state, responsive drawer, and dark-mode styling.
- `src/admin/layouts/AdminPortalShellLegacy.tsx`
  - Preserves the previous two-sidebar implementation.
  - Is not imported by the active layout.

## Preserved functionality

- Existing `sidebarCatalog` navigation data.
- Existing permission filtering.
- Existing route paths and destinations.
- Existing authentication and authorization.
- Existing page content and business logic.
- Existing topbar global search.
- Existing academic session selector.
- Existing theme toggle.
- Existing notifications.
- Existing profile dropdown and logout.
- Existing mobile drawer behavior.

## Validation

Executed:

- `npx tsc --noEmit` — passed.
- `npx vitest run src/admin/layouts/Topbar.test.tsx src/admin/layouts/AdminPortalShell.test.tsx src/admin/layouts/AdminPortalShellFooter.test.tsx` — 6 tests passed.
- `npm run build` — passed.
- `npm run lint` — passed.

The build emitted only the existing large-chunk warning.
