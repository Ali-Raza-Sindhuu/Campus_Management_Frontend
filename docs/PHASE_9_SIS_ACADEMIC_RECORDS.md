# Phase 9 – SIS Academic Records

## Implemented

- Added a dedicated `sisAcademicRecords` Redux slice and registered it in the shared persisted store.
- Added the SIS Academic Records route at `/admin/sis/academic-records`.
- Added a gradebook sourced from real SIS student records and course registrations.
- Grade entry is restricted to students with a course registration in Registered, Completed or Failed state.
- Final score validation is limited to 0–100.
- Letter grades, grade points and pass/fail result are derived from the existing Campus ERP grading bands.
- Saving a grade for a currently Registered course updates the registration to Completed or Failed based on the grading band's result.
- Existing grade entries can be corrected, with prior values retained in the academic record history and a correction note.
- Added a transcript preview with per-course results, semester GPA, cumulative GPA and completed credit totals.
- GPA is credit-weighted. CGPA uses the existing academic repeat policy (Highest attempt or Latest attempt).
- Added a publish/unpublish flag for each grade record and role-based create/edit checks.

## Source of truth and calculation rules

- Student identity comes from `sisRecords`.
- Course registrations and their credit values come from `sisEnrollment`.
- Grading bands and academic calculation policy come from the Campus ERP `grading` slice.
- Academic results are linked to a unique registration ID; a registration cannot create a second independent grade record through this page.
- Transcript is an administrative preview only, not an official signed or tamper-proof transcript.

## Known limitations

- Records persist in browser `localStorage`; no server database, API, immutable audit service or server-side authorization was added.
- Grade publication is a local status flag; no student portal publication event or notification is triggered.
- Semester GPA currently uses all recorded attempts in that session; repeat-policy selection is applied to CGPA course aggregation.
- Credit completion counts best-attempt credits in the transcript summary; transfer credits, exemptions, withdrawals and incomplete grades are not modeled.
- No teacher gradebook approval, moderation workflow, exam component weighting, attendance eligibility gate or grade appeal workflow is implemented.
- No PDF generation or digitally signed official transcript is included.
- Browser interaction tests and live API tests were not run.

## Verification

- TypeScript/TSX syntax transpilation and local import resolution were checked after implementation.
- ZIP archive integrity was checked after packaging.
- Full `tsc --noEmit`, Vite production build and browser E2E tests require dependency installation and were not run in this environment.
