# Campus Management Frontend — Day 1 baseline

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
| Public content/news/events/FAQ | Backend contract available; wire Day 1 |
| Admin access and admissions | Access-control users, groups, registered pages, audit log, applicant flows, profile editing, and password change use backend APIs |
| HRMS | Owned by another agent; untouched under `src/admin/hrms/**` |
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

The active institution, faculty, department, degree type, degree, programme, academic year, semester, calendar-window, room, admission-session, cohort, and section screens use TanStack Query against the academic API. Room search and section search/pagination are server-backed. The other structure list endpoints do not implement the common `q`, `limit`, and `offset` contract; their screens therefore show the API response without pretending that client controls provide server filtering or paging.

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
- Server-side list search/pagination remains unavailable on `GET /api/v1/admin/academic-units`, `/admin/departments`, `/admin/degree-types`, `/admin/degrees`, `/admin/programs`, `/admin/admission-sessions`, `/admin/academic-years`, `/admin/semesters`, `/admin/calendar-events`, and `/admin/programme-cohorts`. These handlers return full lists and do not implement the common `q`, `limit`, and `offset` parameters. `/admin/academic/rooms` supports search but not paging. The course-offering-sections list supports server search and paging.
- Course-category deletion is not supported; edit or deactivate categories instead. Public scholarship listings have no public endpoint and show an explicit unavailable state; authenticated applicant international application endpoints are available.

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
   - **Result:** passed; matching legacy references are confined to `src/admin/hrms/**`. HRMS is excluded from this ownership.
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
   - **Not run:** requires a running backend and two browser tabs.
5. **Public catalogue empty state**
   - Open `/library` against an empty database.
   - Confirm the page renders the empty state (`No Catalogue Titles Available`) and no fake/mock books.
   - **Not run:** requires a running backend connected to an empty database.
6. **Build verification**
   - Run `npm run build`.
   - **Result:** passed with zero TypeScript/build errors (`tsc --noEmit && vite build`).

## Day 3 SIS, admissions, international and portal status

| Area | Status |
|---|---|
| Admission enrolment approval | Uses the approval response to show student number, roll number, university email, and pending/activated account state. A repeat approval for a provisioned/pending-activation enrolment is allowed so the idempotent API response can be shown as success. The backend reports activation provisioning/queue status, not final email delivery. |
| International applications | Applicant form validates passport, nationality, visa, qualification equivalence and funding with Zod; draft save and submit use the applicant international endpoint. Admin application details load international data from the admin endpoint. |
| Scholarships | Applicant application details show eligibility, applications, and award-response actions. The student portal reads available active schemes and the student's scholarship applications/awards. Admin screens manage schemes, merit bands, application review/auto-evaluation, awards, and status. |
| SIS student records | Student list uses API search, filters and `meta.total` pagination. Detail tabs cover profile, guardians, emergency contacts, documents, status/history, cohort/sections/history, discipline cases, and API-backed summary. Mutations send versions where supported and 409 conflicts refetch the record. |
| Student portal | `/student/me` drives profile/status; documents use authenticated API upload/download with progress and PDF/JPEG/PNG, 5 MiB client limits; password change uses the student endpoint. Courses, attendance, results, timetable and fees show unavailable states rather than sample rows. |
| Teacher portal | `/teacher/me` drives the profile and password form; sections, attendance and marks show not-connected states. Existing Library self-service remains intact. |
| Admission and academic list pagination | Admission application queue uses backend `total`, `page`, and `pageSize`; academic sections use `meta.total`. Other academic structure lists remain unpaged because their backend routes do not implement server pagination/search. |

### Not yet connected / backend gaps

- Public Scholarships has no public list endpoint. The public page must remain an honest unavailable state; active scheme listing is authenticated at `GET /api/v1/student/scholarships/available`.
- `GET /api/v1/student/me` does not return programme or cohort, so the student dashboard labels those values `Not available yet`.
- Enrollment approval indicates that activation was queued but there is no endpoint/field confirming email delivery. The UI must not claim the token email was delivered.
- `GET /api/v1/admin/admissions/scholarship-applications` supports `limit`/`offset` but returns an array without a total count; the admin queue can only continue while a full page is returned.
- `GET /api/v1/admin/admissions/applications` still returns the legacy nested `{ items, total, page, pageSize }` result instead of the newer list `meta` envelope. Its queue uses the actual returned total and page fields.
- Academic unit, department, degree type, degree, programme, admission-session, academic-year, semester, calendar-event and cohort list routes still do not support server search/pagination. They return their API list without pretending to page.
- Course-offering sections and SIS student lists do return pagination metadata and use that total.

### Day 3 verification checklist

1. **Approve one enrolment twice**
   - Sign in as an admissions administrator and open the admission workspace's enrolment approval queue.
   - Approve one eligible enrolment. Confirm the result shows the returned student number and roll number, and accurately labels the account activation state.
   - Repeat approval for the same enrolment. Confirm the API's idempotent result is shown as success with the same student, not as an error or a second student.
   - **Not run:** requires an authenticated admissions administrator and an eligible backend enrolment.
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
   - Open the SIS student directory against an empty database with an authorized admin account.
   - Confirm the list displays `No students found.` and pagination reflects zero results without fake students.
   - **Not run:** requires an authorized admin account and an empty backend student database.
6. **Build and source cleanup**
   - Run `npm run build` from the frontend root.
   - Run `rg -n "existing JSX continues|localStorage|mockData|demoState|isDemoMode|temporary:" src --glob "!admin/hrms/**"`.
   - The build must pass; source search must produce no matches outside the untouched HRMS module.
   - **Result:** `npm run build` passed with zero TypeScript/build errors; Vite reports the existing large-chunk advisory. Source search returned no matches under `src`.


