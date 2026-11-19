# Phase 5: Campus Buildings, Blocks, Rooms & Services Review

## Scope
Reviewed the existing Campus Facilities workspace, including its Buildings & Blocks, Rooms, and Campus Services tabs, plus the organization Redux reducers that persist those records.

## Important discovery
The active Campus Facilities page is `src/apps/campus-erp/modules/facilities/FacilitiesManagementPage.tsx`; room management is mounted from `src/apps/campus-erp/modules/rooms/RoomsPage.tsx`. There is also an older `modules/org/RoomsTab.tsx` implementation that is not the active page mounted by the Facilities workspace. This phase changed the active implementation and shared store reducers, not the unused legacy tab.

## Changes made

### Buildings
- Building code and name must be present.
- Duplicate building codes and names are checked case-insensitively after trimming.
- Reducer-level validation repeats the required-field and duplicate checks rather than relying only on disabled UI buttons.
- A building cannot be deleted while it still has blocks.

### Blocks
- Parent building must exist.
- Block code and name must be present; floor count must be a positive whole number.
- Block codes are unique within a building; block names are unique across campus because room records refer to blocks by their name.
- A block cannot be deleted while rooms still reference its name.
- Renaming a block updates existing room `block` references so those rooms do not become orphaned.

### Rooms
- Room number and room code duplicate checks are now case-insensitive and whitespace-normalized.
- Capacity and area validation now explicitly rejects non-finite numeric values.
- Save and delete handlers independently enforce the existing read-only role check.
- Existing room numbers remain immutable during edit.
- Legacy room records continue to use the existing fallback display behavior.

### Campus Services
- Service name, category, and location remain required.
- Duplicate service names are checked case-insensitively in both the page and reducer.
- Existing service categories, availability states, and local persistence are retained.

### Cross-cutting reducer correction
- Fixed an undefined `linkedProgramDepartments` reference in `saveFacultyWithDepts` that was introduced during the previous phase. It would have caused a compile-time failure in a full type-check. The reducer now safely releases unselected departments from that faculty; the existing UI still prevents removal of departments with linked degree programs.

## Validation performed
- TypeScript syntax transpilation: 350 `.ts` / `.tsx` files checked, zero syntax diagnostics, zero transpilation crashes.
- Local relative and `@/` import scan: zero unresolved imports.
- Source-level review of active Facilities page, active Rooms page, and organization reducer completed.
- Archive integrity checked after packaging.

## Not performed / remaining risks
- Full `tsc --noEmit` and production Vite build were not run because project `node_modules` are not installed in the extracted archive.
- No browser interaction, live API, or end-to-end testing was run.
- Facilities and room data continue to use the existing browser localStorage-backed Redux store, not a backend API.
- Room-to-block links are stored as block names, not stable block IDs. This phase keeps those links consistent when a block is renamed and prevents deleting a referenced block, but a future schema migration to `blockId` would be safer.
- Timetable and examination consumers were not fully traced or integration-tested. Room deletion currently has no verified cross-module booking guard; production should enforce referential integrity on the backend.
- Campus building/block relationship is represented by `buildingId`, while rooms refer to `block` by its display name. Keep block names globally unique until room records are migrated to stable IDs.

## Recommended next phase
Review the Student Information System (SIS) core: student records, enrollment, status transitions, linked academic programs/sessions/batches/sections, duplicate student identifiers, and role-based access. Validate whether the records are real API-backed data or local demo state before changing workflows.
