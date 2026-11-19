# Phase 7 – SIS Student Records Foundation

## Scope delivered

- Added a dedicated SIS student-record state slice to the existing shared Redux store.
- Added an operational Student Records page at `/admin/sis/student-records`.
- Added student directory search and status filtering.
- Added create and edit forms for student identity, contact, program, session and shift fields.
- Added a student profile view with status history.
- Added controlled status transitions: Active → On Leave / Suspended / Withdrawn / Graduated; On Leave or Suspended → Active / Withdrawn. Withdrawn and Graduated are terminal in this phase.
- Added admission conversion for applications whose status is `Enrolled`.
- Conversion is idempotency-protected using the source application ID, with duplicate checks for CNIC and email.
- Student number, email and CNIC uniqueness are checked before create/update and guarded again in the reducer.
- SIS dashboard metrics now read the current SIS/admission store rather than displaying fixed illustrative student counts.

## Data and integration behavior

The project currently uses a browser Redux store persisted to `localStorage` under `northbridge-campus-erp-standalone-v1`. This phase follows that existing persistence mechanism so the new page works with the current frontend architecture. It does **not** create a backend API, database table, migration, secure document store, or server-side audit log.

The admission-to-SIS conversion reads the existing admission Redux records. Only `Enrolled` applications are eligible. The resulting student record keeps `sourceApplicationId` for traceability. This is a frontend workflow, not a production transactional integration.

## Important limitations / risks

- `localStorage` is browser/device scoped and can be edited or cleared by the user. It is not suitable as the authoritative production student database.
- Permission checks in this UI are frontend checks. Backend authorization is not present or verified here.
- CNIC and student numbers are personal/official identifiers. Production deployment needs server-side uniqueness constraints, encryption/access controls, retention policy and audit logging.
- Phone/email validation is basic. Guardian information, address, demographic details, secure document uploads, portal-account linking, and stable program/session foreign keys remain future work.
- The generated student number is a frontend convenience, not a guaranteed institution-wide sequence.
- Admission conversion does not mark the source application as converted; it prevents repeat conversion by retaining its application ID in the SIS record. A production API should implement this as an atomic transaction and explicit conversion state.
- Student status transitions are enforced in the Redux reducer, but must also be enforced by the backend.

## Verification

- Static syntax transpilation and import-path checks are run as part of archive validation.
- Full `npm run build`, browser interaction testing, live API testing and end-to-end testing are not claimed unless run in an environment with dependencies and backend services installed.
