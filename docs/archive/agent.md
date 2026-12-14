# Campus Management Frontend — Day 1 baseline

Admission UI slice progress: pages merged into 13 tabbed items, dashboard removed.

## Purpose

React frontend for the university Campus Management System. All identity, public content, academic records, HR, admissions, and operational records must come from the backend API or appear as an explicit empty/unavailable state.

## Stack

React 18.3.1, TypeScript 5.6.0, Vite 6.0.0, Tailwind CSS 4.0.0, Redux Toolkit 2.2.0, TanStack Query 5.59.0, React Router 6.28.0, React Hook Form 7.53.0, Zod 3.23.8, lucide-react 0.460.0, Recharts 3.10.1.

## Map and operation

`src/pages` public and portal pages; `src/admin` admin shell and modules; `src/apps/campus-erp` ERP workspace and slices; `src/components` reusable UI; `src/services` API clients and domain services; `src/routes` route contracts; `src/store` single Redux store; `src/types` shared types. Run `npm run dev`, `npm run build`, and `npm run preview`.

## Environment

Only `VITE_API_BASE_URL` is required for API access. `VITE_ADMISSION_PORTAL_URL` may remain only if an external admission portal is genuinely used. API flags are removed: the backend is always enabled.

## Conventions

Use TypeScript and React components with PascalCase filenames, service calls through the shared API client, credentials included, API envelopes normalized at the client boundary, loading/error/empty states on every remote list, and no persistence of domain data in browser storage. Authentication is cookie-session based and checked through the role-specific API `me` endpoint. Errors are user-facing and preserve 401, 403, 409, and field-level 422 semantics.

## Role and route map

ADMIN and granular staff roles use `/admin/login` and `/api/v1/admin/me`; TEACHER uses `/teacher/login` and `/api/v1/teacher/me`; STUDENT uses `/student/login` and `/api/v1/student/me`; APPLICANT uses `/admission/login` and `/api/v1/admission/me`. Public pages are under `/`, `/academics`, `/admissions`, `/news-announcements`, `/events`, `/faqs`, and `/careers`.

## No-dummy-data rule

No demo mode, mock rows, static domain records, localStorage domain stores, temporary identities, or fake submissions. Reference-only labels and static institutional copy must be clearly non-record content. Screens without a backend endpoint show an honest unavailable state.

## Module status

| Module | Status |
|---|---|
| Public academic structure and admissions | Public departments, faculties, programmes, and published curriculum outlines use API data; public faculties include backend department counts |
| Public content/news/events/FAQ | Connected to the public content endpoint; browser-checked for live data and honest empty states |
| Admin access and admissions | Access-control users, groups, registered pages, audit log, applicant flows, profile editing, and password change use backend APIs |
| HRMS | Partial API-connected workspace and employee directory/profile/forms; searchable HR reference inputs are connected. Full leave, attendance, payroll, appraisal, and report workflows remain unverified. |
| Teacher portal academics | Not connected |
| Student portal academics | Not connected |
| Finance | Not connected; planned Day 4 |
| Library | Connected (Admin workspace, Course reading lists, Student/Staff self-service, Public catalogue) |
| Hostel and transport | Not connected; planned Day 4 |
| Student and teacher LMS portals | Not connected; planned Days 2 and 5 |
| Reports | Not connected; planned Day 6 |

## Day 2 academic frontend status

Course catalogue, curriculum versions/workflow/compliance, course offerings/sections, grading systems, grade scales, and academic policy versions use TanStack Query and backend endpoints. Course listing/search/pagination and grade-range validation are API-backed. Course and category updates send the API version; 409 conflicts show `changed by someone else, reload` and refetch. Published curriculum versions are read-only. Timetable reads from `/admin/academic/timetable`, validates through `/admin/academic/timetable/validate`, and writes slots through the backend.

The admin profile reads `/api/v1/admin/me` and PATCHes only name, phone, and avatar URL with the current version. Email and role are read-only. Admin, teacher, and student password forms call their role-specific `/me/change-password` endpoints and keep password values only in component memory. Successful password changes rotate the current session cookie and revoke other sessions.

Programme grading assignments use the relational `/api/v1/admin/programmes/:programId/grading-assignments` endpoints. Only `PUBLISHED` versions are selectable; ended assignments and assignment history are shown. Public pages use `/api/v1/public/faculties` and `/api/v1/public/programmes/:id/curriculum-outline`; the latter displays the selected published version, semesters, courses, credits, prerequisites, and corequisites, or an empty state when none is published.

The active institution, faculty, department, degree type, degree, programme, academic year, semester, calendar-window, room, admission-session, cohort, and section screens use TanStack Query against the academic API. Their lists use server-side search, sorting, pagination, and API-reported totals.

New academic CRUD resources use `src/admin/academic/shared/AcademicCrudPage` with a typed resource configuration. Keep endpoint/query differences and payload adaptation in the resource config; retain the generic academic page as read-only until a resource has a dedicated config. Use the shared field-error, lookup, status, loading, empty, error, and confirmation pieces, and gate mutations with the registered page permissions.

## Not yet connected

| Screen | Planned day |
|---|---:|
| Finance | Day 4 |
| Reports | Day 6 |
| Hostel | Day 4 |
| Transport | Day 4 |
| Student LMS portal | Days 2 and 5 |
| Teacher LMS portal | Days 2 and 5 |

These routes remain available and show a clean unavailable state without records. Student academic records, progression, graduation and reports also remain unavailable until their SIS endpoints are wired.

### Backend contract notes and remaining gaps

- `GET /api/v1/admin/me` returns `data.user` (including `version` and `avatarUrl`), `data.profile`, and `data.linkedRecords`. `PATCH /api/v1/admin/me` accepts `{ version, name?, phone?, avatarUrl? }`; email and role are not editable.
- `POST /api/v1/admin/me/change-password`, `/api/v1/teacher/me/change-password`, and `/api/v1/student/me/change-password` accept `{ currentPassword, newPassword }`, return `data: null`, rotate the current session cookie, and revoke other sessions. Password policy: at least 6 characters, one uppercase letter, and one non-whitespace special character.
- Course and course-category responses include `version`; course/category PATCH requests send the expected version.
- `POST /api/v1/admin/programmes/:programId/grading-assignments` accepts `{ gradingSystemVersionId, admissionSessionId? }` and requires a published version. `GET` on the same path accepts `includeEnded=true`. `PATCH /api/v1/admin/grading-assignments/:id/end` accepts `{ version, reason? }`.
- `GET /api/v1/public/faculties` returns a `data` array of `{ id, code, name, shortName, description, departmentsCount }` items. `GET /api/v1/public/programmes/:id/curriculum-outline` returns `{ program, structure, versions, selectedVersion, totals, pathways }`; `selectedVersion` is null when no published curriculum exists.
- There is no facilities endpoint in the backend route table. The screen remains an explicit not-connected state. No other requested profile, password, grading-assignment, course-version, or public-outline endpoint is missing.
- Academic-unit, department, degree-type, degree, programme, admission-session, academic-year, semester, calendar-event, room, programme-cohort, and cohort-section lists accept server-side search/filter/sort/pagination and return pagination metadata. Course-offering sections also support server search and paging.
- Course-category deletion is not supported; edit or deactivate categories instead. Public scholarships use the published-only `/api/v1/public/scholarships` endpoint with pagination metadata; authenticated applicant international application endpoints are available.

## Day 2 verification checklist

1. **Course and curriculum workflow**
   - Sign in as an academic role with create/edit/review/publish permissions.
   - Open Academic Management → Course Catalog and create an active course with a prerequisite selected from the backend course list.
   - Open Curriculum & Academic Calendar, select the target programme, create a curriculum and draft version, then add a semester and the new course.
   - Open the compliance panel and confirm credit totals/rules are returned by the compliance endpoint.
   - Submit, approve, and publish the version; confirm the published banner appears and all curriculum editing controls are disabled.
   - **Not run:** this manual workflow was not exercised in this session.
2. **Grade-scale gap validation**
   - Open Grading Systems, create a grading system and draft version.
   - Add two ranges with a gap (for example 0–49.99 and 50.01–100), then attempt to submit the version.
   - Confirm the form refuses submission and reports that grade ranges cannot leave gaps.
   - **Not run:** this manual workflow was not exercised in this session.
3. **Source cleanup**
   - From the frontend root, run `rg -n "existing JSX continues|localStorage|mockData|demoState|isDemoMode|temporary:" src --glob "!admin/hrms/**"`.
   - Expected: no matches outside `src/admin/hrms/**`.
   - **Result:** passed before the current HRMS form updates; the check intentionally excluded `src/admin/hrms/**` and does not certify that directory.
4. **Admin profile conflict**
   - Sign in as an admin in two tabs and load the profile in both.
   - In tab 1, change the name and save.
   - In tab 2, change the name using the stale version and save.
   - Confirm tab 2 shows `changed by someone else, reload` and fetches the latest profile.
   - **Not run:** requires an authenticated backend session and two tabs.
5. **Password change and session rotation**
   - Submit an incorrect current password and confirm a clear API error appears without clearing the form.
   - Submit the correct current password with a policy-compliant new password.
   - Confirm success and continued login in the current browser; confirm a second browser session is logged out.
   - **Not run:** requires authenticated sessions in two browsers.
6. **Grading assignment history**
   - Open a programme's Assigned grading system panel and select a grading system with a published version.
   - Assign it programme-wide, then assign another published version to an admission session if available.
   - End one assignment with a reason and confirm both active/ended assignments and the history event are displayed.
   - Confirm draft and archived versions do not appear in the version selector.
   - **Not run:** requires seeded grading systems and an authenticated academic role.
7. **Public curriculum empty state**
   - Open `/programs/:id` for an active programme with no published curriculum.
   - Confirm the page shows `No published curriculum is available for this programme yet.` and does not display sample courses.
   - **Not run:** requires a running backend with a programme lacking a published version.
8. **Structure screens**
   - Sign in and open University Profile, Faculties & Departments, Degree Framework, Degree Programmes, Academic Sessions, Rooms, Student Batches, and Class Sections.
   - Confirm reads and mutations use the academic API; create a semester with its academic-year ID, an event with an academic-year ID and ISO datetimes, an admission session with application dates, and a cohort with either an entry semester or a complete start/end date range.
   - Confirm Rooms search and Sections search/pagination affect server results. Confirm unsupported endpoints display the search/pagination limitation notice.
   - **Not run:** requires authenticated academic data and an available backend.
9. Run `npm run build`.
   - **Result:** passed with zero TypeScript/build errors. Vite reports the existing large-chunk advisory.

## Day 3 library frontend status

Admin Library screens under `/admin/library` replace the placeholder under `src/admin/operations` with TanStack Query integration across Dashboard (counts from reports endpoints), Catalogue & Copies (with Zod validation, optimistic concurrency `version`, and copy barcode/shelf management), Categories, Members & Clearance, Circulation Desk (barcode-first issue/return/renew with Enter submit), Reservations & Active Holds, Fines, Policy Settings per member type (with `version`), Reports with CSV export built from API responses, and the Admin Jobs panel (`accrue-fines` and `expire-holds` with confirmation dialog). Course Catalogue rows include a Reading List modal (`GET/POST/DELETE /api/v1/admin/courses/:courseId/library/reading-list`). Student (`/student/library`) and Teacher/Staff (`/teacher/library`) portals provide self-service catalogue search, loan renewal, reservations, fines, and clear display of API refusal messages (including 409 eligibility refusals). Public Library Catalogue (`/library`) queries `/api/v1/public/library/titles` with search, server pagination (`items.length < pageSize`), availability count, and an empty state.

Missing backend endpoints noted:
- `GET /api/v1/admin/library/reservations`: Admin reservations view shows reserved copies (`GET /api/v1/admin/library/copies?status=RESERVED`) with a notice that a global admin reservation queue endpoint is not provided by the backend.
- `GET /api/v1/admin/library/fines`: Admin fines view uses `GET /api/v1/admin/library/reports/fines-summary`, `GET /api/v1/admin/library/reports/overdue`, and per-member loan history (`GET /api/v1/admin/library/reports/members/:memberId/history`).

## Day 3 verification checklist

1. **Create category, title, two copies, and test double-issue refusal**
   - Sign in as an admin/librarian, open `/admin/library/categories` and create a category.
   - Open `/admin/library/catalogue`, create a title assigned to that category, open Copies, and add two copies with distinct barcodes.
   - Open `/admin/library/circulation`, enter a staff member ID and the first barcode, and press Enter to issue.
   - Attempt to issue the same barcode a second time; confirm the API refusal message is displayed clearly.
   - **Not run:** requires a running backend database and authenticated librarian/admin session.
2. **Return loan and overdue fine**
   - On `/admin/library/circulation`, switch to Return Copy, enter the loan ID, and press Enter.
   - Confirm a fine appears only if the loan is overdue.
   - **Not run:** requires a running backend database and active loan data.
3. **Self-service reservation and hold promotion**
   - From `/student/library` or `/teacher/library`, search for a title with 0 available copies and click Reserve Title (if student eligibility is not yet wired, confirm the 409 refusal message is shown clearly; for an active staff member, confirm the reservation is queued).
   - Return the checked-out copy at the admin Circulation Desk, then check Reservations & Active Holds / self-service Reservations to see the promoted `HOLD`.
   - **Not run:** requires a running backend database and authenticated student/staff/admin sessions.
4. **Optimistic concurrency conflict on title edit**
   - Open `/admin/library/catalogue` in two browser tabs and open the edit modal for the same title (same `version`).
   - Save changes in Tab 1, then attempt to save changes in Tab 2.
   - Confirm Tab 2 shows `This record was changed by someone else. Reload and try again.` and refetches the latest titles.
   - **Not run:** requires a running backend and two browser tabs sharing the same browser context.
5. **Public catalogue empty state**
   - Open `/library` and apply a search that returns no catalogue titles.
   - Confirm the page renders the empty state (`No Catalogue Titles Available`) and no fake/mock books.
   - **Not run:** requires verifying the actual public catalogue state or testing a zero-result filter; the current database is not empty.
6. **Build verification**
   - Run `npm run build`.
   - **Result:** passed with zero TypeScript/build errors (`tsc --noEmit && vite build`).

## Day 3 SIS, admissions, international and portal status

| Area | Status |
|---|---|
| Admission enrolment approval | The API response and student summary include activation state from the real email outbox, including token issue/expiry, email status and activation time; repeated approval is idempotent. Admin UI displays the returned activation details. Browser verification still requires an authorized admissions administrator and eligible enrolment. |
| International applications | Applicant form validates passport, nationality, visa, qualification equivalence and funding with Zod; draft save and submit use the applicant international endpoint. Admin application details load international data from the admin endpoint. |
| Scholarships | Applicant application details show eligibility, applications, and award-response actions. The student portal reads available active schemes and the student's scholarship applications/awards. Admin screens manage schemes, merit bands, application review/auto-evaluation, awards, and status. The public page uses the safe, active-schemes endpoint with pagination metadata and loading/error/empty states. |
| SIS student records | Student list uses API search, filters and `meta.total` pagination. Detail tabs cover profile, guardians, emergency contacts, documents, status/history, cohort/sections/history, discipline cases, and API-backed summary. Mutations send versions where supported and 409 conflicts refetch the record. |
| Student portal | `/student/me` drives profile/status and includes nullable programme, cohort, section, and curriculum-version context; unset values display `Not assigned yet`. Documents use authenticated API upload/download with progress and PDF/JPEG/PNG, 5 MiB client limits; password change uses the student endpoint. Courses, attendance, results, timetable and fees show unavailable states rather than sample rows. |
| Teacher portal | `/teacher/me` drives the profile and password form; sections, attendance and marks show not-connected states. Existing Library self-service remains intact. |
| Admission and academic list pagination | Admission and scholarship-review queues expose `meta.page`, `meta.pageSize`, and `meta.total`; public and academic-structure lists support server search/sort/pagination where implemented. |

### Recent API contract delivery

- `GET /api/v1/student/me` includes nullable academic placement and curriculum-version fields.
- Public scholarships return only active, published schemes with safe fields and pagination metadata.
- Enrolment approval and student summary include activation details from the email outbox; repeat approval returns the existing result.
- Admission and scholarship-review lists use top-level pagination metadata. Public academic lists include real totals; academic-structure list routes support search and pagination.
- Admin route guards resolve the active role at render time. Access-control APIs enforce each endpoint's associated page permission; super-admin access remains unrestricted.
- Academic-structure tables use configured field columns rather than keys from the first returned row, avoiding hidden names and literal `null` values.
- These contracts are build-verified. Authenticated admin/student workflows still require end-to-end verification with authorized accounts and eligible records.

### Day 3 verification checklist

1. **Approve one enrolment twice**
   - Sign in as an admissions administrator and open the admission workspace's enrolment approval queue.
   - Approve one eligible enrolment. Confirm the result shows the returned student number and roll number, and accurately labels the account activation state.
   - Repeat approval for the same enrolment. Confirm the API's idempotent result is shown as success with the same student, not as an error or a second student.
   - **Not run:** admin access was verified, but no eligible backend enrolment exists for this test.
2. **Concurrent SIS status change**
   - Sign in as a SIS administrator in two tabs and open the same student's Status tab in both.
   - Change the status in the first tab and save. In the second tab, submit a different allowed status using the stale version.
   - Confirm the second tab shows `changed by someone else, reload` and refetches current status/history.
   - **Not run:** requires an authenticated SIS administrator, a student record, and two tabs.
3. **Student document upload refusal**
   - Sign in to the student portal and open My documents.
   - Select a disallowed file type and attempt upload; confirm the UI refuses it clearly.
   - Select a PDF/JPEG/PNG larger than 5 MiB and attempt upload; confirm the UI refuses it clearly.
   - **Not run:** requires an authenticated student session and files meeting each disallowed condition.
4. **Active and frozen student portal**
   - Sign in with an active student account and confirm profile, document, and scholarship records come from the API and academic/finance sections show unavailable states without fake rows.
   - Sign in with a student whose SIS status is `FROZEN`; confirm the status banner displays `FROZEN`.
   - **Not run:** requires authenticated active and frozen student accounts with backend records.
5. **Empty SIS directory**
   - Open the SIS student directory with an authorized admin account and apply a search that returns no students.
   - Confirm the list displays `No students found.` and pagination reflects zero results without fake students.
   - **Not run:** requires authorized SIS access and a scoped test student; the current database is not empty.
6. **Build and source cleanup**
   - Run `npm run build` from the frontend root.
   - Run `rg -n "existing JSX continues|localStorage|mockData|demoState|isDemoMode|temporary:" src --glob "!admin/hrms/**"`.
   - The build must pass; source search must produce no matches outside the untouched HRMS module.
   - **Result:** `npm run build` passed with zero TypeScript/build errors; Vite reports the existing large-chunk advisory. Source search returned no matches under `src`.

### Browser verification — 2026-11-27

- Frontend production build passes; backend health/readiness returned 200 and migrations through 222 are applied.
- Public route smoke check visited 22 routes without unexpected HTTP failures. News, events, FAQs, scholarships, calendar, and the public library catalogue showed real records or explicit empty states. A UI-created `ZZ-TEST` programme appeared in the public list and its detail showed the honest no-published-curriculum state. Screenshots are in `D:\cms_test_evidence\`.
- Wrong admin credentials were rejected visibly; valid admin login succeeded. The super-admin route guard and academic-structure table were retested after fixes.
- Created a `ZZ-TEST` access group and administrator account through the UI. The assigned group exposed only its permitted menu page; ungranted UI access was blocked and the corresponding API requests returned 403. Group, permission, and account actions appear in the audit log.
- An existing applicant account reached the wizard's no-published-sessions state. Screenshot: `D:\cms_test_evidence\applicant-no-public-sessions.png`.
- The Degree Programmes list showed 24 live records and API-reported pagination metadata. Create-form Department and Degree selectors loaded backend options, and empty required fields were rejected without saving. The HR employee list showed the ZZ-TEST teacher record; the edit form loaded a backend-backed Department selector. The admin profile menu had no role-switch control. Screenshots: `D:\cms_test_evidence\hr-employee-edit.png` and `D:\cms_test_evidence\teacher-forced-password.png`.
- Teacher first-login password enforcement was verified in the browser and API: incorrect current password rejected, valid change retained the active session and revoked another session. Full academic-chain, leave/payroll/attendance/appraisal, admission completion, student/SIS, library, and concurrency flows remain unverified.
- Cross-tab logout remains unverified because the available browser pages used separate cookie contexts.
- Assumption: existing programme/session records remain unpublished until explicitly approved for public display. The `ZZ-TEST` group, account, and programme are retained; no existing records were deleted or edited.
- Full academic-chain, admission completion, student/teacher, HR, SIS, library, and concurrency flows remain unverified.

## Day 4 Finance and Registration frontend delivery — 2026-11-28

### Module status

Finance admin dashboard, report cards, server-backed Finance resource lists, finance settings read view, student Fees tab, student ledger/challans, and clearly labelled Sandbox payment action now use the real Finance API. Admin Registration uses backend semester and student selects, offering browse, current registrations, and registration actions. Student Registration loads current registrations and supports drop; offering browse is shown as unavailable because the backend requires a semester ID but does not expose the student’s active semester/registration-window selector.

The old finance Redux slices and their static finance state were deleted: `src/apps/finance/store/financeWorkspaceSlice.ts` and `src/apps/campus-erp/store/financeSlice.ts`. Legacy ERP fee/scholarship panels now show an explicit handoff to the connected Finance workspace; no local finance records are retained.

### Connected endpoints

- Admin Finance reports: `/api/v1/admin/finance/reports/receivables`, `/defaulters`, `/collections`, `/aging`, `/scholarships`, `/refunds`, `/daily-cash`.
- Admin Finance lists: `/api/v1/admin/finance/fee-heads`, `/fee-structures`, `/challans`, `/payments`, `/waivers`, `/refunds`, `/reversals`, and `/settings`.
- Student Finance: `/api/v1/student/finance/summary`, `/ledger`, `/challans`, `/challans/:id`, `/clearance`, and `/challans/:id/pay-sandbox`.
- Registration: `/api/v1/student/registrations`, `/student/registration/offerings`, `/student/registrations/:id`; admin uses `/admin/semesters`, `/admin/students`, `/admin/registrations/offerings`, `/admin/students/:studentId/registrations`, and `/admin/registrations`.

### Not yet connected / backend gaps

- No single Finance dashboard endpoint exists; dashboard cards combine available report endpoints. Collections “today/month” filtering is not supplied by the current frontend route contract.
- Finance create/update forms for fee heads/structures/items, installment plans, fine policies, waivers/refunds/reversals, and bank-file upload are not yet exposed in the new screen; their backend endpoints exist and need dedicated forms.
- Admin challan detail/print endpoint is missing; only search/cancel exists on the admin route table. Student challan detail is available.
- The backend has no student-facing current semester/open registration-window endpoint, so student offering browse cannot safely render a semester selector. Timetable, conflict/prerequisite detail, advisor approvals, bulk registration jobs, section rosters, registration reports, and teacher section/roster endpoints are absent from the current route contract.
- No new `any` types were introduced in the delivered screens. Legacy non-finance ERP code still contains unrelated pre-existing state and mock admission workflows.

### Verification checklist

1. **Assessment → challan → counter payment**
   - Sign in with Finance manage permission.
   - POST `/api/v1/admin/finance/assessments/generate` with `{ "studentUserId": <student>, "semesterId": <semester> }`.
   - Open `/admin/finance/challans`, confirm the returned challan reference, then POST `/api/v1/admin/finance/payments/counter` with `{ "challanReference": "<reference>", "amount": <due>, "bankReference": null, "idempotencyKey": "verify-<unique>" }`.
   - Reload the student Fees tab and confirm the ledger balance/clearance and challan status come from the API.
   - **Not run:** requires an authenticated Finance account, live student/semester records, and a running backend database.
2. **Duplicate counter payment**
   - Send the same counter-payment body twice concurrently with one `idempotencyKey`.
   - Confirm one payment effect in `/admin/finance/payments` and one ledger entry; the second response is an idempotent replay.
   - **Not run:** requires a running backend and Finance permission.
3. **Registration clearance gate**
   - Create or identify an unpaid student challan, open `/student/fees`, and confirm `Outstanding` clearance and the API due amount.
   - Open `/student/courses`; confirm registrations load and the honest missing-semester-context notice is shown. After payment, reload Fees and confirm clearance changes from the backend.
   - **Not run:** no authenticated student/payment fixture was available.
4. **Last-seat registration race**
   - In two browser contexts, POST `/api/v1/student/registrations` concurrently for the same last-seat `{ offeringId, sectionId, allowWaitlist: true }` request.
   - Confirm one registration succeeds and the other is waitlisted or refused; confirm the UI displays the API message.
   - **Not run:** requires two authenticated student contexts and a live one-seat section.
5. **Waiver maker-checker**
   - POST `/api/v1/admin/finance/waivers` as requester, then POST `/api/v1/admin/finance/waivers/:id/decide` as the same requester.
   - Confirm the API refuses self-approval; approve from a different Finance approver and confirm the result in the waiver list.
   - **Not run:** the delivered screen has no waiver form yet and no authenticated Finance sessions were available.
6. **Build**
   - From `Campus_Management_Frontend`, run `npm.cmd run build`.
   - **Result:** passed with zero TypeScript errors and a successful Vite production build. Vite retained the existing large-chunk advisory.

## Course advertisements — connected

Admin `/admin/admission/advertisements` now edits one versioned advertisement per programme admission offering. Programme offerings are selected through the session-backed searchable datalist, not a raw foreign-key ID input. Public `/admissions` renders only listed advertisements from open sessions and published/current walk-in centres.

Connected endpoints: `GET/POST/PATCH /api/v1/admin/admission-advertisements`, `GET /api/v1/admin/admission-advertisements/:id`, `GET/POST/PATCH /api/v1/admin/walk-in-centers`, `GET /api/v1/public/admission-advertisements`, `GET /api/v1/public/admission-advertisements/:id`, and `GET /api/v1/public/walk-in-centers`. Lists use `{ data: { items, meta: { page, pageSize, total } } }`.

`npm.cmd run build` passes. Manual authenticated advertisement verification was not run because a live backend database/server fixture was unavailable.

## Admission Website Applicant API handoff — ADM-7

The backend applicant API contract is documented in `../Campus_Management_Backend/APPLICANT_API_FRONTEND_HANDOFF.md`, and `FRONTEND_ARCHITECTURE.md` lists the frontend integration rules.

The Admission Website should use `/api/v1/applicant/*` routes and the `applicant_session` cookie realm. Admin/staff session cookies must not be accepted by applicant routes. Cross-applicant resources must be rendered as 404. New applicant API types and URL builders belong in the shared endpoint/API feature pattern; pages must not hardcode paths or synthesize records.

State:

- Applicant auth/profile, application form, payments, tracking, published slips/results/merit, offers, enrollment, grievances and notification preferences are documented.
- Public inquiry and public result lookup use the public backend routes and rate limits.
- No frontend applicant workflow implementation is claimed yet.
- Frontend build verification is blocked by existing unresolved merge markers in `src/shared/api/endpoints.ts`, `src/admin/academic/AcademicResourcePage.tsx`, and `src/admin/academic/AcademicDesignPage.tsx`.

Progress line: Applicant API backend: implemented, awaiting approval

Admission UI slice progress: sidebar and placeholders done

SIS UI slice progress: sidebar and placeholders done


