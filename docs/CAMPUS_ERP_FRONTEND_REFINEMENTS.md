# Campus ERP Frontend Refinements

This update refines the Campus ERP workspace inside the NorthBridge Admin shell.

## Changes

- Saving the Institution Profile now broadcasts an in-app update. The Admin sidebar institution brand and Admin footer read the saved institution name from the Campus ERP browser state and refresh immediately.
- Campus ERP theme tokens now use the same blue, slate and white visual language as the Admin panel.
- Shared form controls were standardized: inputs and dropdown triggers use consistent sizing, borders, focus rings and spacing.
- Course creation and editing now expand as an animated inline form above the course table. Course lists include pagination.
- Batch creation and editing now expand as an animated inline form above the batch table. Batch lists include search and pagination.
- Batch capacity and room seating capacity use labeled seat-count dropdown options rather than free-form numeric entry.
- Timetable instructor selection is populated from active faculty members in the Employee Directory.
- Campus Facilities now includes Buildings, Blocks, Rooms and Other Services. Building and block relationships are maintained in the Campus ERP demo store; block records show linked room counts, and services can be created, edited and removed.
- Existing stored Campus ERP data is migrated with default building, block and service collections when those collections are missing.

## Frontend-only limitations

All changes remain browser-local demo behavior. There is no backend persistence, server-side validation, real payment processing, or multi-user synchronization. Full `npm run build` verification requires installing the project's dependencies; this environment does not contain `node_modules`.
