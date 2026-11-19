# Phase 4: Institution Profile, Faculties & Departments Review

## Scope
Reviewed and updated the Institution Profile, Faculty Management, and Department Management features from the Phase 3 archive. The work focuses on validation, duplicate prevention, organization links, and safe persistence behavior.

## Changes made

### Institution Profile
- Normalized the institution name, short name, code, email, and website before saving.
- Institution code is stored in uppercase.
- Email validation now checks the trimmed value.
- A supplied website must begin with `http://` or `https://`.
- The save handler now independently refuses to save when the current role is read-only or validation fails. This prevents bypassing the disabled button through an alternate event path.
- Existing browser-local Redux persistence and the institution-profile update event are retained.

### Faculties
- Faculty code and name duplicate checks now trim existing values before comparing case-insensitively.
- The organization reducer independently rejects blank faculty code/name/short name and duplicate faculty codes or names.
- Faculty department assignment remains managed from the Faculty form. The reducer only assigns active departments that are unassigned or already belong to that faculty.
- Existing departments linked to programs remain protected in the UI from being removed from a faculty.
- Faculty delete confirmation reports when degree programs prevent deletion. If a faculty has departments but no linked programs, deletion releases those departments rather than deleting them.

### Departments
- Department name duplicate checks now trim existing values before comparing case-insensitively.
- The organization reducer independently rejects blank department code/name/short name and duplicate department codes or names.
- Department codes remain immutable while editing.
- Department deletion is blocked in the UI while degree programs reference the department.
- Department-to-faculty assignment remains managed from the Faculty form, avoiding competing ownership controls.

## Existing behavior retained
- Faculty and department records remain in the existing `org` Redux slice.
- Existing localStorage persistence key and state shape are unchanged.
- Staff selectors continue to use HR staff records for Dean/HOD references.
- Search, newest-first sorting, pagination, detail dialogs, status toggles, and read-only role controls remain in place.
- No routes or public website files were changed.

## Validation performed
- TypeScript syntax transpilation: 350 `.ts`/`.tsx` files checked, zero syntax diagnostics, zero transpilation crashes.
- Archive integrity: verified after packaging.
- Source-level review of the four changed files and organization reducer completed.

## Not performed / remaining risks
- Full `tsc --noEmit` type-check and production Vite build were not run. This is not a substitute for a real dependency-installed build.
- No browser interaction test, live API test, or end-to-end test was run.
- Institution, faculty, and department data still use browser localStorage through the existing Redux store; this phase does not connect them to a backend API.
- UI-level delete checks consult the program master list. The organization reducer is a separate Redux slice and cannot independently inspect cross-slice program references; backend authorization and referential-integrity constraints are still required for production.
- Staff eligibility is currently based on the existing HR person `kind` field. A formal Dean/HOD appointment policy is not represented in the current data model.
- The Institution Profile is explicitly labeled demo configuration in the UI; do not treat its sample values as verified institutional data.

## Recommended next phase
Review Campus Buildings, Blocks, Rooms, and Campus Services. Focus on preventing deletion of buildings/blocks that contain rooms, validating unique room numbers and building/block references, and checking whether room assignments are used by timetable or examination records.
