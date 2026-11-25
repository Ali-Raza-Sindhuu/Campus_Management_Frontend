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
| Library | Not connected; planned Day 3 |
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
| Library | Day 3 |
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
- Course-category deletion is not supported; edit or deactivate categories instead. Public scholarship listings and international-student application endpoints remain unavailable and show explicit unavailable states.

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

