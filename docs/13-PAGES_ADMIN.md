# 13 — Admin Portal (page by page)

> Status: **FINAL v1.0** — 2026-12-13, shell updated v2.4 (2026-12-15, §1). Base route `/admin`. Every page uses a template from §0 and components from `10-DESIGN_SYSTEM.md`.
> Permission codes and endpoints come from backend doc 03. A page appears in the sidebar only if the user holds its **view** permission.

## Implementation status (P1a admin, 2026-12-13)

| Page | Status |
|---|---|
| Admin sign-in `/admin/login`, forced change `/admin/change-password` | **Live** (auth API, docs/01 §3) |
| A-001 Dashboard | **Live** — widgets from `GET /admin/dashboard`: open cycle banner, KPIs (programmes, teaching seats, inquiries 7 d vs previous 7 d, job applications), inquiries trend (14 d), needs attention, rooms by type, programmes by faculty, latest inquiries / job applications / contact messages, upcoming events, audit activity, access control counts, library stock. Student, fee and attendance KPIs arrive with their modules. |
| A-004 My profile | **Live** — Profile, Security (change password, sessions with revoke), Roles & access |
| Every other sidebar page | **Design preview**: the route exists, shows the planned template skeleton, spec ID, permission and delivery phase (`ModulePreviewPage`), and is replaced by the real page in its phase |

The admin portal is a separate lazy bundle mounted at `/admin/*` (`portals/admin/AdminPortal.jsx`); the nav config is `portals/admin/nav.js`.

## 0. Page templates

| Template | Structure |
|---|---|
| **LIST** | PageHeader (title, description, primary "Add …", secondary Export) → optional KPI row (3–4 StatCards) → DataTable (search, filters, columns, row actions, bulk actions) |
| **DETAIL** | PageHeader (identifier + StatusBadge + state actions) → summary strip (DescriptionList, 4–6 key facts) → Tabs (Overview, related lists, Activity/Audit) |
| **FORM-DRAWER** | Drawer 560 px: sections of fields, sticky footer Cancel/Save — for ≤ 8 fields |
| **FORM-PAGE** | FormSections (title + description left, fields right), sticky footer — for > 8 fields |
| **WIZARD** | Stepper + one section per step, Back/Next, final Review & confirm |
| **BOARD** | Kanban columns by status (drag = state action, confirms when needed) — used for pipelines |
| **GRID** | Spreadsheet-style editable grid (marks entry, merit, attendance), keyboard navigation, autosave per cell, dirty markers |
| **CALENDAR** | TimetableGrid / month calendar with side filters |
| **DASHBOARD** | KPI row → 2-col charts → lists "Needs your attention" |

Notation below: **Cols** = table columns · **Filters** · **Actions** = header/row/bulk actions · **Form** = fields (`*` required).

## 1. Sidebar (nav config `portals/admin/nav.js`)

> **v2.1 (2026-12-14) — module bar and page groups.** The sidebar now shows ONE entry per module (no dropdown). Inside a module, a sticky **module bar** lists its groups, and a group with several pages is one workspace with segmented tabs (doc 10 §7.1). Groups per module (declared in `nav.js`): **Academics** Overview · Structure (Faculties | Departments | Programmes) · Curriculum · Term planning · Scheduling — **Registration** Course registration (Windows | Enrollments | Add/drop) · Attendance — **Examinations** Exam conduct · Results · Records & graduation — **Admissions** Overview · Intake (Applications | Scrutiny queue) · Assessment (Tests | Interviews | Merit lists) · Decisions (Offers | Grievances) · Leads · Admissions setup (Cycles & seats | Setup) — **Students** Student records · Requests · Holds & discipline — **Campus** Facilities (Buildings | Rooms | Assets) · Campus operations (Bookings | Maintenance) — **Finance** Overview · Billing · Student aid · Accounting · Reports — **HR** Dashboard · People · Recruitment · Time & leave · Payroll · Development · HR setup — **Security & access** Security center · Accounts (Users | Sessions) · Roles & permissions · Audit log. The tree below is the v1 page inventory and still lists every page.

> **v2.4 (2026-12-15) — module header card.** The module bar is now a **card** on the grey shell, sticky under the top bar:
>
> ```
> ╭──────────────────────────────────────────────────────────────╮
> │ ▦ Academics                                                  │  identity row h 44: crimson icon tile (size 28,
> ├──────────────────────────────────────────────────────────────┤  bg brand-50) + module name 15 px semibold
> │  Overview   Structure   Curriculum   Term planning   …       │  tabs h 48, 15.5 px; active = brand-700 label
> ╰──────────────────────────────────────────────────────────────╯  + 2 px brand-600 underline on the bottom edge
> ```
>
> Rules: white, `rounded-2xl`, `ring-1 ring-ink-200`, `shadow-xs`; the identity row is **quiet wayfinding, not a heading** — the page's own title stays in its `PageHeader` below. The tabs carry the weight, and the active underline is the only accent, tying the tab to the content beneath it. The card carries **no eyebrow label** ("MODULE NAVIGATION" and the like), no caption and no right-hand ornament. Tab labels are the group labels in **sentence case** (doc 10 §8). More tabs than fit scroll horizontally; the module name truncates. It renders only when the module has **2+ groups**; with one group the content starts straight under the top bar.

Three levels (v1): **section overline → module (dropdown ▾) → page**. Flat links are used only for Overview pages and Reports. A module opens automatically when the current page is inside it; several can be open at once; the collapsed (72 px) sidebar shows a module as an icon whose flyout lists its pages. Large modules group their pages under small sub-headings (`section` in the config).

```
OVERVIEW          Dashboard · My tasks · Notifications
ACADEMIC AFFAIRS  Academics ▾      Overview
                                   Structure      Faculties · Departments · Programmes
                                   Curriculum     Course catalogue · Curricula · Grading & policies
                                   Term planning  Years & terms · Academic calendar · Batches
                                   Scheduling     Course offerings · Class sections · Timetable · Faculty workload
                  Registration ▾   Windows · Enrollments · Add/drop requests · Attendance overview
                  Examinations ▾   Exam schedule · Seating & invigilation · Result approval · Grade changes · Transcripts · Degree audit · Convocation
STUDENT LIFECYCLE Admissions ▾     Overview · Cycles & seats · Applications · Scrutiny · Tests & interviews · Merit lists & offers · Leads · Setup
                  Students ▾       All students · Status requests · Transfers · Holds · Discipline · ID cards · Clearance
OPERATIONS        Campus ▾         Buildings · Rooms · Room bookings · Maintenance · Assets
                  Finance ▾        Overview · Fee setup · Invoices · Payments · Reconciliation · Scholarships · Refunds & fines · Accounting
                  Human resources ▾ Employees · Recruitment · Onboarding · Leave · Attendance · Payroll · Appraisals
                  Campus services ▾ Library · Circulation · Hostels & beds · Hostel applications · Transport
ENGAGEMENT        Website ▾        Pages · News & events · Banners, FAQs & people · Contact messages
                  Communication ▾  Announcements · Email outbox
                  Reports
ADMINISTRATION    Settings ▾       Institution · Number sequences · Templates · System settings
                  Security & access ▾ Security center (A-960) · Users · Roles · Permissions · Sessions · Audit log
```

### 1.1 How the academic module follows the registrar's year (research, 2026-12-13)

Large universities run academics as one yearly loop owned by the Registrar with faculties and departments ([UNH](https://www.unh.edu/registrar/faculty-staff-resources/curriculum-catalog-management), [Case Western](https://case.edu/registrar/faculty-staff/curriculum-and-program-management), [FSU](https://registrar.fsu.edu/curriculum), [Pitt](https://www.registrar.pitt.edu/faculty-staff/curriculum-management), [Workday Student](https://doc.workday.com/workday-education/en-us/course-manuals/student-for-administrators/student-records-advising-overview.html)):

1. **Structure** — academic units (faculty → department) own programmes and courses.
2. **Curriculum governance** — new/changed programmes and courses go Department board → Faculty board → Academic council, then the Registrar publishes them in the catalogue. Catalogue changes are cut off before each new academic year.
3. **Term planning** — the academic calendar fixes teaching, registration, exam and result dates; intakes become batches bound to a curriculum version.
4. **Scheduling** — offerings are generated from each batch's curriculum semester, split into sections, staffed (instructor load checked) and placed into rooms/periods without clashes; the timetable is published.
5. **Registration → Exams → Results** (separate modules) close the loop each term.

The sidebar groups the Academics module in exactly this order so admins work top to bottom through the year.

---

## 2. Overview

### 2.1 Module overview — the common page (v2.4, 2026-12-15)

**Every module's first page is the same page with different data.** It is built only from the kit in
`portals/admin/components/ModuleOverview.jsx`; a module overview may not invent its own cards, charts,
panels or spacing. Pages using it today: **A-200 Academics**, **A-301 Admissions**, **A-701 HR**.
There is no "work areas" block: navigation out of the module belongs to the sidebar and the module header card.

Order is fixed, top to bottom:

| # | Part | What it holds | Component |
|---|---|---|---|
| 1 | **Masthead** | Crimson icon tile + module name (26 px) on one row with the module's own controls (period, cycle, primary action). Below: one-sentence lede, then up to three headline **facts**, and on the right one **focus card** — the single thing the person needs on arrival (term progress, cycle seats filled, headcount split), built around a `Ring`. | `Masthead`, `FocusCard` |
| 2 | **Metric row** | Exactly **four** comparable numbers, same card, same order: label · icon · value (30 px) · footer. Each links into the list it summarises. | `MetricRow` |
| 3 | **Primary + support** | A 2/3 chart or table beside a 1/3 panel (readiness checklist, work queue). A queue here is capped to the chart's height and scrolls; its "see all" link sits in the panel header. | `OverviewGrid`, `Primary`, `Support` |
| 4 | **Two equal panels** | Distributions and lists. | `OverviewGrid split` |

Rules:
- **No breadcrumb.** The sidebar and the module header card already say where you are, and the module name appears in the masthead; a third repeat is noise.
- **No `PageHeader`** on a module overview — the masthead replaces it. (HR renders `PageHeader` only on its other modes.)
- Radius: sections **16 px**, tiles inside them **12 px**. Nothing else.
- **Charts share one theme** — `chartAxis`, `chartGrid`, `chartCursor`, `<OverviewTooltip/>`, `SERIES`, `BAR_RADIUS`. Every value is a token (`var(--color-…)`), never a hex, so charts follow the dark theme (doc 10 §2.8). Crimson leads a series, slate supports it.
- **Section names are short.** One or two plain words naming the thing — *Faculties*, *Readiness*, *Funnel*, *Trend*, *Programmes*, *Departments*, *Key dates* — with the explanation in the panel's description line, never in its title. No "… at a glance", no "… by …" titles.
- **A distribution is a `RankedPanel`**: rows reading left to right (name and value on one line, comparison bar under it, detail below), sorted high to low, with the measures to rank by as **buttons in the panel header** (Faculties → Courses · Programmes · Departments). Grouped column charts are not used for this — they force the reader to decode a legend before they can compare two rows. **A zero draws no bar.**
- **A composition is a `MixBar`**: one bar read left to right, parts largest first along a single crimson→slate ramp, with counts and shares listed beneath and the total under a hairline. Use it for "what is this made of"; use `RankedPanel` for "which is biggest".
- **Filters sit in the panel they act on**, as a `<PeriodFilter>` (or measure buttons) in that panel's header — never in the page heading, which would claim to filter the whole page. Where one dataset backs several panels (Admissions: one request per period), each timed panel shows the control and they move together.
- Headline **facts in the masthead may not repeat the metric row** below them.
- A list beside a chart is capped to that chart's height and scrolls, so the row never ends ragged; its "see all" link sits in the panel header.
- Category axis labels are never rotated. If they do not fit horizontally, the chart is laid out `vertical` (bars reading left to right) instead.
- Loading uses `OverviewSkeleton`; each chart carries its own empty state so a quiet period reads as quiet, not broken.
- Counts are pluralised ("1 department", "2 departments").

Modules whose overview is still a design preview (`ModulePreviewPage`) — Finance A-601, Registration, Examinations, Students, Campus — adopt this page when they are built. **A-001 `/admin` is not a module overview** and keeps its own dashboard design.

**A-001 Dashboard** `/admin` · DASHBOARD · any admin
Widgets appear only for permitted modules: KPIs (Active students, Faculty, Applications this cycle, Fee collected this term vs target, Room utilisation %) · Charts (enrollment by programme bar, collections by week line, applications funnel) · "Needs attention" list (pending approvals count per type, maintenance open, overdue invoices, unpublished results) · Today (classes running now count, exams today, events) · Quick actions (Add student request, Record payment, Book room).

**A-002 My tasks** `/admin/tasks` · LIST · Unified approvals inbox: Cols: Type (badge), Reference, Requested by, Submitted, Age, Action buttons (Approve/Reject inline with comment dialog). Filters: type, module. Sources: curricula, fee structures, payments, refunds, grade changes, section results, leave, requisitions, status requests, add/drop, bookings.

**A-003 Notifications** `/admin/notifications` · LIST of in-app notifications, mark all read.

**A-004 My profile** `/admin/profile` · tabs Profile (name, phone, avatar), Security (change password, active sessions with revoke), Roles (read-only list of roles+scopes).

---

## 3. Campus & Facilities (`campus.*`)

### 3.0 Campus model, pages and rules (v3.6, 2026-12-23)

A room is used by weekly **classes** (inside the teaching dates of a term), by **bookings** and by **closures**. One function (`clashes`) decides whether it is free. The teacher portal locks the same room row, so two people cannot take one slot.

| Rule | |
|---|---|
| CA1 | A building code is unique and is part of every room code, so it cannot change once there are rooms. |
| CA2 | Floors follow the two totals. A floor with rooms cannot be removed. |
| CA3 | A room code is building, floor, number (`CSB-1-101`, basement `B1`). It is printed on doors and slips and never changes. |
| CA4 | Exam seats ≤ seats. Seats cannot go below the enrolment of a class that meets there. |
| CA5 | Closing a room shows the classes and bookings that then need another room and asks for confirmation. They are listed under *Needs a room* until moved. |
| CA6 | A booking never overlaps a class or another booking. A weekly booking (up to 26 weeks) is saved for all weeks or none. |
| CA7 | Only manual bookings are moved or cancelled here. Exam, entry-test, interview and convocation bookings change in their own module, but they are taken through the same check (CA6), so they never meet a class. |
| CA8 | A building is deleted only without rooms, and closed only when no current class or coming booking uses it. |
| CA9 | A maintenance request may close its room at once. The room opens again when the last such request is resolved. Starting needs a person, resolving needs *what was done*. |
| CA10 | Asset tags are given by the system (`ITE-0001`) and never reused. Every move is kept. Disposed is final. |
| CA11 | Asset categories (three letters, the start of every tag) and room features are short lists. The code never changes, the name can. An entry in use is not deleted (409 `IN_USE`). |
| CA12 | A maintenance request can hold up to 4 photos of the problem (added by who may create requests) and up to 4 photos of the finished work (added by who may change them). Photos are private files (JPG, PNG or WEBP, 4 MB). |

**Use** of a teaching room = weekly class hours ÷ 48.

**Pages built:** A-101 photo cards · A-103 building as a cross-section (top floor first, rooms as wide as their seats and as dark as their use), busy hours, open maintenance · A-104 bulk rooms, checked before saving · A-105 rooms · A-107 room with its week · A-108 bookings (day timeline, list, needs a room) · A-109 board · A-110 register with history. The assets page prints barcode labels (3 × 8 on A4) of the items shown. **Not built:** floor plans. The text below is the original plan; this section wins.

**A-101 Buildings** `/admin/campus/buildings` · LIST (card/table toggle; card view shows photo, code, name, type, status, floors, rooms count, utilisation bar)
- KPIs: Buildings (active), Total rooms, Total teaching seats, Under maintenance rooms
- Cols: Code · Name · Type · Floors · Rooms · Capacity (seats) · Managed by · Public · Status
- Filters: type, status, gender restriction, public
- Actions: **Add building** (primary) · Export · row: View, Edit, Activate / Close / Mark under renovation, Delete (only if no rooms)

**A-102 Building form** (FORM-PAGE `/admin/campus/buildings/new`, `/:id/edit`)
- *Identity:* Code* (uppercase, 2–10, unique, locked after rooms exist) · Name* · Building type* · Status* (new = planned)
- *Structure:* Total floors above ground* (1–50) · Basement floors (0–5) → floor list preview auto-generated with editable names · Gender restriction (hostels) · Managed by department
- *Details:* Year built · Covered area (sq ft) · Latitude/Longitude (map picker) · Description (rich text) · Photo(s) upload
- *Website:* Show on public website (switch)

**A-103 Building detail** `/admin/campus/buildings/:id` · DETAIL
- Header actions: Edit · Add room · Status actions
- Summary: type, status, floors, rooms, seats, area, manager
- Tabs: **Floors & rooms** (accordion per floor; each floor lists rooms as compact table with type icon, capacity, status; "Bulk add rooms" per floor) · **Floor plans** (upload per floor) · **Utilisation** (heatmap days × periods for the current term) · **Assets** · **Maintenance** · **Activity**

**A-104 Bulk add rooms** (Dialog from building/floor) · Form: Floor* · Number from* / to* (e.g. 101–120) · Room type* · Capacity* · Exam capacity · Features (multi) · Owner department → preview table of generated codes (`ENG-1-101…`) with conflicts highlighted → Create N rooms.

**A-105 Rooms** `/admin/campus/rooms` · LIST
- KPIs: Rooms, Bookable, Under maintenance, Avg utilisation this term
- Cols: Code (mono) · Name · Building · Floor · Type · Capacity · Exam cap. · Features (icons) · Owner dept · Status
- Filters: building, floor, type, capacity ≥, feature, status, bookable, accessible
- Actions: Add room · Export · row: View, Edit, Book, Set status · bulk: Change status, Change type, Add feature

**A-106 Room form** (FORM-DRAWER) · Building* · Floor* (depends) · Number* → Code preview · Name · Room type* · Capacity* · Exam capacity (≤ capacity) · Area · Owner department · Features (multi with quantity) · Bookable · Wheelchair accessible · Notes

**A-107 Room detail** `/admin/campus/rooms/:id` · DETAIL · Tabs: Overview · **Schedule** (week TimetableGrid of bookings, term selector) · Bookings list · Assets in room · Maintenance history · Activity

**A-108 Room bookings** `/admin/campus/room-bookings` · CALENDAR + LIST toggle
- Calendar: resource view (rooms as rows, time as columns) filtered by building/type/date
- List Cols: Room · Title · Type badge (class/exam/test/event/meeting/maintenance) · Starts · Ends · Booked by · Status
- Actions: **New booking** (Drawer: Room* (AsyncSelect showing capacity & availability), Date*, Start*, End*, Repeat (none/weekly until), Type*, Title*, Notes → live availability check, `SCHEDULE_CONFLICT` lists clashes) · Approve/Cancel requested bookings
- Sub-page **Conflicts** `/admin/campus/conflicts`: bookings affected by room closures; action "Move to room…" (suggests free rooms with ≥ capacity)

**A-109 Maintenance** `/admin/campus/maintenance` · BOARD (Open · In progress · On hold · Resolved) + LIST
- Cols: Ticket no · Room/Building · Category · Priority (badge) · Reported by · Assigned to · Age · Status
- Form (Drawer): Room* · Asset · Category* · Priority* (low/medium/high/urgent) · Description* · Photos · Assign to (employee)

**A-110 Assets** `/admin/campus/assets` · LIST · Cols: Asset tag · Name · Category · Location (room) · Custodian · Purchase date · Cost · Warranty · Status · Actions: Add, Move (dialog: to room, reason), Dispose, Print tag (barcode). Setup: **Categories** opens the list of asset categories; on A-105 **Features** opens the list of room features (CA11).

---

## 4. Academics — Catalogue (`academic.*`)

### 4.0 Structure model and rules (v2.5, 2026-12-17)

**Model (chosen after comparing two options, see the Academic Structure presentation):** a fixed three-level tree
`Faculty → Department → Programme`, with **Degree level** as a classifier on the programme (not a tree level). Each
programme belongs to exactly one department; each department to exactly one faculty. Courses, rooms, employees and
vacancies hang off the department; curricula, batches, students, admission seats and fee structures hang off the programme.
The rejected option was a generic, any-depth "academic unit" hierarchy (Workday style): more flexible, but every
other module (Admissions, SIS, Finance, HR) already joins on `department_id` / `program_id`, so it carried the higher
risk of breakage for a single-campus HEC university.

| # | Rule | Enforced by |
|---|---|---|
| R1 | Codes are unique, uppercase, permanent; a deleted record's code is never reused | API 409 `DUPLICATE` |
| R2 | A new or moved department goes under an **active** faculty | API 422 `facultyId`; inactive faculties are disabled in the form |
| R3 | A new or moved programme goes under an **active** department of an active faculty | API 422 `departmentId`; inactive departments disabled |
| R4 | Programme duration sits inside its degree level's min–max years | API 422 `durationYears`; live check in A-204 |
| R5 | Programme credit hours ≥ the level's minimum | API 422 `totalCreditHours`; live check |
| R6 | Semesters cover the duration (≥ years, ≤ 3 per year) and average load ≤ 21 credit hours per semester | API 422; live check |
| R7 | Programme lifecycle: `draft → active`, `active ↔ suspended`, `active/suspended → discontinued` (final). Created as draft; status never changes through the form. Activate needs active faculty + department and ≥ 1 PLO. Discontinue is refused while the programme sits in a draft/open admission cycle | API 409 `INVALID_STATE`; A-205 lifecycle panel |
| R8 | Status flows down: a faculty cannot go inactive over active departments; a department not over active programmes; a department cannot be activated under an inactive faculty | API 409 `INVALID_STATE` |
| R9 | PLOs are edited in place; removing a PLO that a course outcome (CLO) maps to is refused | API 409 `IN_USE` |
| R10 | Delete only what was never used: faculty (no departments), department (no programmes, courses, owned rooms, employees, vacancies, managed buildings), programme (draft only; no curricula, batches, students, seats, fee structures), degree level (no programmes) | API 409 `IN_USE` / `INVALID_STATE` |

**A-211 Hierarchy** `/admin/academic/structure` · MAP · `academic.faculties.view` · First tab of the Structure group. Four headline figures (faculties, departments, programmes, students; each links to its list) · search across all three levels (a match keeps its ancestors) · "Hide inactive" toggle · one collapsible card per faculty (code tile, name, dean, counts) → department rows on a tree rail (name, code, HOD, courses) → programme chips (status dot, code, level, enrolled students; dashed when not active; click opens A-205) · right rail **Data checks** (faculty with no departments or dean, active department with no programme or HOD, draft programmes; click filters the tree) and a legend. Read-only — editing stays on A-201…A-205. API `GET /admin/academic/structure`.

### 4.1 Curriculum model and rules (v2.6, 2026-12-17)

**Model (chosen after comparing two options, see the Curriculum presentation):** a **versioned scheme of studies per
programme** — the courses a batch takes semester by semester, with elective groups — bound to an intake year and pinned
by each batch (HEC "scheme of studies", PeopleSoft academic plan + catalog year). The rejected option was a
requirement-rules engine (Workday academic requirements / DegreeWorks blocks with no fixed semesters): more flexible for
open electives, but offerings generation (A-224), batch semester plans (A-223) and degree audit all read the semester
placement. From it we kept elective groups as "choose N credits" blocks and an advisory HEC framework check.

| # | Rule | Enforced by |
|---|---|---|
| K1 | A prerequisite's minimum grade is a passing letter of the default grading scheme; rows in the same rule group are alternatives (OR) | API 422; grade picker in A-206 |
| K2 | Prerequisites never form a loop, and a course is listed once | API 422 |
| K3 | Credit hours of a course in a submitted, approved, active or retired scheme are frozen — a changed course gets a new code | API 422 on `creditHoursTheory` |
| K4 | A course cannot be deactivated while a submitted/approved/active scheme uses it; deleted only if never placed, offered or required | API 409 |
| K5 | CLOs are saved in place; a CLO measured by an assessment cannot be removed | API 409 `IN_USE` |
| C1 | Scheme codes unique; a scheme belongs to one programme | API 409 |
| C2 | No new scheme for a discontinued programme | API 422 |
| C3 | Scheme credits default to the programme's and are at least the degree level minimum | API 422 |
| C4 | Planned credits = courses outside elective groups + each group's minimum credits (group courses are options) and must equal the scheme total | Builder bar; Submit blocked |
| C5 | Every semester has a course; required load per semester ≤ `MAX_CREDITS_PER_TERM` (default 21) | Checks; Submit blocked |
| C6 | An elective group offers at least its minimum credits and courses | Checks; Submit blocked |
| C7 | For each prerequisite rule group, one alternative sits in an earlier semester of the same scheme | Checks; Submit blocked |
| C8 | Only active courses can be added; an inactive one already in a draft is flagged | API 422; Checks |
| C9 | Lifecycle draft → submitted → approved → active → retired; submitted → draft by **Return** (note required); approved → retired | API 409 |
| C10 | Maker–checker: whoever submitted cannot approve | API 409 |
| C11 | Only drafts are edited or deleted; anything else is changed by **New version** (clone, remembers its source) | API 409 |
| C12 | One active scheme per programme and first-intake year | API 409 on activate |
| C13 | Batches bind only approved or active schemes (A-223) | API 422 |
| C14 | HEC UG Education Policy 2023 buckets (gen-ed 30, major 72, interdisciplinary 12, internship 3, capstone 3) for HEC level 16 | Advisory warnings |
| G1–G4 | Grade bands tile 0–100 % without overlap or gaps over 1 mark, grade points fall with marks, passes above fails, bottom band a 0.00 fail; a mark takes the highest band whose minimum it reaches | API 422; live checks + "test a mark" in A-209 |
| G5 | Bands lock once a section graded with the scheme has results | API 409 |
| G6 | Exactly one default scheme | API 422 |
| P1–P4 | Policies typed; dismissal CGPA < probation CGPA; min credits ≤ max credits; repeat rules = attempts 1–5, repeat-below grade, best or latest counts | API 422; live checks in A-209 |

**A-200 Academics overview** `/admin/academic` · DASHBOARD · `academic.programs.view` · Hero with the yearly academic loop (§1.1) as a stepper; KPI tiles (faculties, departments, programmes, courses, active curricula); "Term readiness" checklist for the next term (offerings created, sections staffed, rooms assigned, timetable published); cards for the four groups (Structure, Curriculum, Term planning, Scheduling) linking to each page; programmes by faculty.

**A-201 Faculties** `/admin/academic/faculties` · LIST · Cols: Code · Name (+ summary) · Dean · Departments · Programmes · Courses · Public · Status · Search (code, name, dean) · Filter: status · Sort: order, code, name, departments, programmes · Form (Drawer): Code*, Name*, Dean name, Dean title, Office room (room lookup), Summary (≤300, shown on cards), Description, Hero image URL, Display order, Public on website · Row actions: Edit · View departments (opens A-202 filtered) · Activate/Deactivate · Delete (blocked with `IN_USE` while departments exist).
*P1a:* Dean is text until HR employees exist (P3: employee AsyncSelect). Status changes use `POST …/:id/activate|deactivate`, never the form.

**A-202 Departments** `/admin/academic/departments` · LIST · Cols: Code · Name · Faculty · HOD · Programmes · Courses · Rooms owned · Public · Status · Search (code, name, HOD) · Filters: faculty (`?faculty=FEC`), status · Form (Drawer): Code*, Name*, Faculty*, HOD name, Office room, Email, Phone, Summary, Description, Hero image URL, Public on website · Row actions: Open · Edit · Activate/Deactivate · Delete (`IN_USE` while programmes, courses or owned rooms exist).
**A-202d Department detail** `/admin/academic/departments/:code` · DETAIL · header (code, name, status, faculty, actions Edit/Activate/Deactivate) · summary strip (HOD, office room, email, phone, public) · Tabs: Overview (description, counts) · Programmes · Courses · Rooms owned · Activity (audit log).
*P1a:* HOD is text until P3; the Faculty members and Students tabs arrive with HR (P3) and SIS (P2).

**A-210 Degree levels** `/admin/academic/degree-levels` · CARDS (Structure group: Faculties · Departments · Degree levels · Programmes) · `academic.programs.view` · One card per level: name, code, HEC level, duration window (min–max years), minimum credit hours, active students, the programmes at that level (chips linking to A-205) and "View <code> programmes" (opens A-203 on that degree tab) · Form (FORM-PAGE): Code*, Name*, HEC level, Min years*, Max years* (≥ min), Min credit hours* · Saving is blocked (422) when an existing programme would fall outside the new window · Delete blocked with `IN_USE` while programmes use the level.

**A-203 Programmes** · LIST · Degree tabs above the table (All programmes · one tab per degree level with programmes, with counts) set `filter[level]`; · Cols: Code · Name · Department · Level · Duration · Credit hrs · Mode · Active curriculum · Admission open · Status · Filters: faculty, department, level, status.
**A-204 Programme form** (FORM-PAGE, `FormSection` blocks, v2.5): *Identity* Programme code* (locked after create), Short name*, Full name* · *Placement* Owning department* (inactive ones disabled), Degree level*, Mode* · *Study plan* Duration years*, Semesters*, Credit hours*, Min CGPA to graduate* (default 2.00) + **"Fits <level>" panel** that runs R4–R6 while typing (choosing a level on a new programme pre-fills min years, years × 2 semesters, the level's credit minimum) · *Learning outcomes* repeatable PLO rows (code, statement ≥ 10 chars, move up, remove; max 20; duplicate codes flagged) · *Website* Summary, Description, Public, Featured. **No status field** — new programmes are drafts (R7).
**A-205 Programme detail**: header actions come from `nextStatuses` (Activate primary; Suspend and Discontinue ask for confirmation, Discontinue needs the code typed) · **Lifecycle panel**: the four states as steps with the current one highlighted, beside the "Ready to go live" checklist from `readiness` · tabs Overview · Curricula · Batches · PLOs · Fee structures · Admission history · Activity.
*A-203 row actions* follow R7 (only the allowed moves are listed; Delete only on drafts).

**A-206 Courses** · LIST / PREREQUISITE MAP (`?view=map`) · *Map:* department picker, search, track tabs (core catalogue + one tab per programme track, e.g. BSAI); courses laid out left → right by prerequisite depth (Entry courses, Step 2…), curved links prerequisite → course, dashed links for either-or (same OR group), dashed cards for prerequisites owned by another department; hover traces a course's full chain, click opens a panel with Requires (AND/OR, min grade) · Unlocks · Edit prerequisites (opens the course form). *List:* Cols: Code · Title · Department · Cr. (theory+lab) · Type · Prerequisites (chips) · Used in curricula · Status · Form (FORM-PAGE): Code*, Title*, Department*, Theory credit hrs*, Lab credit hrs, Contact hrs, Course type*, Level, Description, CLOs (repeatable: code, statement, Bloom level, mapped PLOs), Prerequisites (AsyncSelect multi with min grade, OR-groups), Equivalent courses.

**A-207 Curricula** · LIST · Cols: Code · Curriculum (programme, approved by) · Effective batch · Credits (planned / total, red if different) · Batches · Status · Form (FORM-PAGE): Programme* (discontinued hidden; picking one fills credits, code `<PROG>-<year>` and name) · Code* · First intake year* · Name* · Credit hours to plan* (default = programme). Row actions: Open builder · Delete draft.
**A-208 Curriculum builder** `/admin/academic/curricula/:id` (v2.6) · header: name, status, code · programme · first intake · "from <source>"; actions **Compare** (dialog: pick another scheme of the programme → Added / Removed / Moved), **New version** (dialog: code, name, first intake year → clone as draft), **Save plan** (draft) · returned-note banner · **approval card**: Draft → Submitted → Approved → Active → Retired steps, "Submitted by … · Approved by … · Used by N batches", buttons from `nextActions` (Submit disabled while Checks has errors; Return asks for a note; Retire confirms) · **credits card**: planned / total bar (C4) and HEC framework bars (C14) · **board**: one column per semester with its required load (red over the limit); course cards (code, credits, title, category, "option · <group>" dashed, inactive flag, prerequisite warning) are dragged between columns; clicking a card opens it in the side panel · **side panels** (below the board under 1536 px, right of it above): Checks (errors then warnings), Add a course (to the chosen semester), Selected course (semester, category, elective group, remove), Elective groups (name, min credits, min courses, options offered).

**A-209 Grading & policies** `/admin/academic/grading` (v2.6) · Tabs: **Grading schemes** — one card per scheme with a 0–100 % scale bar (failing bands tinted) and band chips; form (FORM-PAGE): Code*, Name*, Default, bands table (letter, min %, max %, grade points, pass), "Start from the HEC 4.00 table" for a new scheme, Check section (scale bar, **Test a mark**, live G1–G4 problems) · **Academic policies** — Academic standing (probation below CGPA, dismissal below CGPA), Load and attendance (min/max credits per term, attendance to sit the final), Repeating a course (attempts allowed, may repeat below grade, grade that counts), Effective from; live P2/P3 checks disable Save.

## 5. Academics — Operations

### 5.0 Term planning model and rules (v2.7, 2026-12-17)

**Model (chosen after comparing two options, see the Term planning presentation):** the **term owns its key dates**
(classes, midterms, finals, results) and the calendar shows generated, read-only entries for them; holidays, events and
deadlines are ordinary calendar entries. The rejected option made every date a free calendar event that the term reads
(Workday date controls / Banner part-of-term style): flexible, but it let the demo data drift into two disagreeing
sources (FA26 had no dates while the calendar held typed exam events). A batch is one intake of one programme in one
fall/spring term, studying under one approved scheme.

| # | Rule | Enforced by |
|---|---|---|
| T1 | Year code `YYYY-YY` matches its dates; 300–400 days; years never overlap | API 422; code filled from the dates |
| T2 | Year lifecycle planned → current → closed; one current year; close only when all terms closed; delete only an empty planned year | API 409 |
| T3 | Term inside its year; ends after it starts | API 422; live check |
| T4 | Order: term start ≤ classes begin < last day of classes < finals ≤ term end; midterms inside teaching weeks; results after finals | API 422; live check |
| T5 | Results within 45 days of the term end | API 422 |
| T6 | One fall, one spring, at most one summer term per year; terms of a year never overlap | API 422 |
| T7 | Editable by stage: planned all; registration from last day of classes on; teaching from midterms on; exams finals end, results, term end; results stage the result date; closed nothing | API 422; locked fields disabled with a lock |
| T8 | The term's key dates are its calendar entries (generated, `from term`, read-only on the calendar; clicking opens the term) | API 409 on edit/delete |
| T9 | Lifecycle planned → registration → teaching → exams → results → closed; open registration needs all dates and ≥ 16 teaching weeks (summer 6; midterm week counts, finals do not) | API 409; detail readiness + disabled button with reasons |
| T10 | Classes cannot start while another term is still teaching or examining | API 409 |
| T11 | An event linked to a term is near it (≤ 30 days before, ≤ 45 after); ends after it starts; ≤ 120 days | API 422 |
| T12 | A holiday inside the final examinations is flagged | Readiness warning |
| B1 | One batch per programme per intake term (morning/evening are sections) | API 422 |
| B2 | Only active programmes take a new intake | API 422 |
| B3 | Intake terms are fall or spring and not closed | API 422 |
| B4 | The scheme is approved/active, of the same programme, and its first intake year is not after the intake | API 422; form lists only those, newest pre-selected |
| B5 | Expected graduation term (if set) comes after the intake | API 422 |
| B6 | Expected finish computed: N regular semesters from the intake (Spring 2027 + 8 → Fall 2030) | Shown on form, list, detail |
| B7 | Current semester = regular terms from the intake that have opened registration | Shown on list and detail |
| B8 | Scheme and intake are fixed once students joined or the intake term started; programme never changes | API 422 |
| B9 | Section codes unique per batch; capacity ≥ students in it; delete only when empty and not used by class sections | API 422/409 |

**A-221 Years & terms** `/admin/academic/terms` (v2.7) · one card per year: code, status, dates, actions (Make current · Close year · Edit · Delete when planned and empty) · **year timeline** (months, one lane per term with teaching weeks, midterms and finals, today line) · term rows (code · name, type, dates, classes window, offerings / intake batches, status) open the detail · Year form (FORM-PAGE): Year starts*, Year ends*, Code* (filled from dates) · Term form (FORM-PAGE, `TermForm`): Term (academic year*, type*, code*, name*) · Term (starts*, ends*, **Suggest the other dates from the start**) · Teaching (classes begin, last day, live teaching-weeks line) · Midterms · Finals and results; live T3–T6 problems under fields; fields frozen by T7 disabled.
**A-221d Term detail** `/admin/academic/terms/:id` · header (name, status, code · year · type · dates; Edit dates, Delete when planned) · **Lifecycle** six steps with "Next: …" and its button (disabled with reasons while `blockers`) · **Readiness** (dates, teaching weeks, offerings, staffed sections, holiday in finals, other term teaching; red blocks the next step, amber advises) · **Key dates** (lock icon on frozen ones) · **On the calendar** (term entries, `from term` tag) · **Batches starting this term**.

**A-222 Academic calendar** · CALENDAR (month) + LIST · Event form: Title*, Category*, Starts*, Ends, Term, Public, Description · v2.7: multi-day entries show on every day; days are local dates (a UTC key showed events a day early in Pakistan); chips coloured by category; term-owned entries open their term and show "From term <code>" instead of Edit/Delete.

**A-223 Batches** · LIST · Cols: Code · Programme · Curriculum · Intake term · Sections (count · seats) · Students · Semester (n of N / Not started) · Finishes · Status · Form (FORM-PAGE, v2.7): Intake (programme* active only, intake term* fall/spring not closed) · Scheme of studies (scheme*, only those that apply, newest pre-selected) · Name (code*, name* filled as `<PROG>-S27`, "<PROG> Spring 2027 intake"; expected finish shown) · **A-223d Batch detail**: facts (programme, scheme → builder, intake term → term, semester n of N, expected finish), seats line · tabs Sections (code, capacity, shift, students n/capacity, advisor "arrives with HR", Edit, Delete when empty) · Students · Semester plan (current semester ringed).

### 5.1 Scheduling model and rules (v2.8, 2026-12-17)

**Model (chosen after comparing two options, see the Scheduling presentation):** **offerings generated from each
batch's scheme for the semester that batch is in**, split into class sections (one per batch section), placed on a
fixed **bell schedule** of periods in free teaching rooms. The rejected option was free-form scheduling (offerings typed
course by course, any start/end time): flexible, but it gives no check that a batch gets its scheme's courses, and
free times make clash and room checks fragile. The campus room-booking ledger (M03 `room_bookings`) is not written yet;
rooms are checked against the timetable itself until the Campus module consumes it.

| # | Rule | Enforced by |
|---|---|---|
| S1 | Offerings are added or generated only while the term is planned or in registration | API 409; A-224 hides the actions and shows why |
| S2 | A batch's semester in a term = regular terms from its intake up to that term (override optional) | Generate wizard shows it per batch |
| S3 | Generation can create one class section per batch section (its seats, default grading scheme) | Wizard option, on by default |
| S4 | A batch offering teaches a course of that batch's scheme; other courses are open offerings | API 422 |
| S5 | One offering per course per batch (or open) per term | API 422 |
| S6 | Offering: planned → open (needs a section; its sections become active for Registration) ⇄ closed; any → cancelled (final; refused with registered students; frees slots) | API 409; buttons per state, Cancel confirms |
| S7 | Delete only a planned offering without sections | API 409 |
| S8 | Section codes unique per offering; one class section per batch section per offering | API 422 |
| S9 | Sections are added and edited only while the term is planned, in registration or teaching | API 409; A-225 and A-226 hide the actions and show why ("Locked during exams") |
| S10 | Section status is not a form field; seats ≥ registered students and ≤ the smallest scheduled room | API 422 |
| S11 | Instructors are active HR faculty; the co-instructor is someone else | API 422 |
| S12 | A newly assigned instructor must be free at all the section's times | API 409 |
| S13 | Cancel a section (no registered students; frees slots); delete only a planned, empty, unscheduled one | API 409 |
| S14 | Slots go in active teaching rooms (classroom, lecture hall, seminar room, lab, computer lab); lab slots in labs; the room seats the section | API 422; room picker lists only free, fitting rooms by building |
| S15 | Slots follow the bell schedule (P1 08:00–09:20 … P6 15:30–16:50), Monday to Saturday. Periods are added on A-226 (**Class periods**), never overlap, and one is deleted only while no class of a running or coming term begins or ends with it | API 422 / 409; From/To period pickers |
| S16 | No overlap with the same section, the room, the instructor or the batch section | API 409 with the clashing course |
| S17 | Weekly contact time (HEC): 50 minutes per theory credit, 150 per lab credit — 3(3-0) needs two 80-minute periods, 4(3-1) adds a double lab period; validation lists sections below that | Validation report; "x of y h" per section |
| S18 | Publishing needs every live section scheduled; any slot change afterwards unpublishes; no changes from exams on | API 409 |
| S19 | Workload: assigned credit hours against the allowed load (12 until HR designations carry one); green ≤ 100 %, amber ≤ 110 %, red above | Workload bar |
| S20 | Unstaffed sections are counted on offerings, timetable validation, term readiness and workload | Shown everywhere |

**A-224 Course offerings** · LIST (term selector required) · Cols: Course (title over code) · Department · For batch · Sections (count, then "n without a teacher", "n not scheduled") · Seats · Status · Row menu by state: Open for registration (needs a section) · See the sections (A-225 filtered) · Close registration · Cancel the offering (confirm) · Delete (planned, no sections) · **Generate from curricula** (v2.8, FORM-PAGE): batches (code · programme · intake), Semester (empty = automatic per batch), "Also create class sections" (on) → Preview (each batch's semester, new / existing / inactive counts, elective options tagged) → "Create n offerings and their sections" · Add offering.

**A-225 Class sections** · LIST · Cols: Offering course · Section · Batch section · Instructor (avatar) · Seats bar (enrolled/max) · Schedule (e.g. "Mon/Wed 09:00 · ENG-1-104") · Status · Filters: term, department, instructor, unassigned only, no room · Form (Drawer): Offering*, Code*, Batch section, Max seats* (≤ room capacity warning), Instructor (AsyncSelect with current load "9/12 cr hrs"), Co-instructor, Grading scheme, Delivery.

**A-227 Faculty workload** `/admin/academic/workload` · LIST (term selector) · `academic.class-sections.view` · Cols: Teacher (designation under the name) · Department · Sections · Credit hours (bar with "8 of 15": green ≤ 100 %, amber 100–110 %, red > 110 %) · Filters: department, overloaded, underloaded · Row menu: See the sections (A-225 filtered to the teacher) · Header KPI: unstaffed sections.

**A-226 Timetable** `/admin/academic/timetable` · CALENDAR · URL keeps the term, the view and the choice (`?term=&by=&of=`). **Toolbar:** Term · view switch Department / Batch / Room / Teacher · the one to show (names, never ids). **Line under it:** classes a week, sections with too few hours (opens the list with hours placed and needed), sections without a teacher (opens A-225 filtered), and the sections still to place as buttons. The check runs by itself, there is no Validate button. **Board:** Monday–Saturday × bell-schedule periods; a class sits in the period it starts in and shows its own time only when that differs. Pointing at a class lifts every meeting of the same section and dims the rest; clicking opens its card: time, room (link to A-107), teacher, batch, seats, Remove (asks first). An empty cell takes a click to place a class on that day and period. On a phone the board becomes one day at a time. **Place a class** (FORM-PAGE, v2.8): section (still short of weekly hours; seats and hours shown), day, slot type, From/To period, **Room = only free teaching rooms that seat it, by building**. **Publish** (unpublished again by any later change); a published timetable says so. Outside S9's stages the page is read-only and says why. Drag-to-place and PDF export are later.

## 6. Registration (`registration.*`)

### 6.0 Registration model and rules (v3.3, 2026-12-22)

**Research (2026-12-22).** Pakistani universities register courses through a portal that checks prerequisites itself ([CUST/COMSATS regulations](https://cust.edu.pk/static/uploads/2020/09/CUST-RR.pdf)). The usual load is 15–18 credits, with an overload up to 21 for strong students (HEC UG Policy 2020; [ISRA 9–21](https://isra.edu.pk/course-registration/)). Add/drop runs in the first 2–3 weeks ([UIT](https://uitu.edu.pk/office-of-the-registrar/), [CECOS](https://cecos.edu.pk/examination-policy/)). A later withdrawal gives a **W**, which does not count in the CGPA ([LUMS handbook](https://sdsbadvising.lums.edu.pk/sites/default/files/2024-09/undergraduate_student_handbook_2019-2020_1.pdf), [NUTECH](https://nutech.edu.pk/?p=13886)). Below 75 % attendance a student may not sit the final exam, and the HOD may condone a few percent (CECOS). Globally, repeats are limited to low grades with a capped number of attempts, the best grade counts, and the old grade stays on the transcript ([Illinois](https://registrar.illinois.edu/faculty-staff/policies/campus-grade-replacement/), [Arizona](https://catalog.arizona.edu/pages/Yd3bWT8vr0O7kiu2HDTY)). Exceptions such as a prerequisite waiver or an overload go through the advisor or registrar, while seats and clashes are still checked ([Purdue](https://www.purdue.edu/registrar/faculty-staff/advisor/registration-error/), [CMU](https://www.cmu.edu/hub/registrar/registration/ctc-faq.html)). The limits live in the shared setting `academic.regulations` (with Students and Exams).

**Two options per decision (lower-risk pick in bold).**

| Decision | Option A | Option B | Chosen |
|---|---|---|---|
| Where the checks live | Each endpoint checks its own way | **One rule engine used by preview, student, Registrar, bulk and add/drop approval** | B — the same answer everywhere |
| Exceptions (overload, prerequisite waiver) | A student exception-request workflow | **Registrar override while registering, with a reason, audited** | B — no new tables |
| Below the minimum load | Block registration below 12 credits | **Warn, and list under-load students on A-242** | B — does not trap final-semester students |
| Attendance condonation | A separate condonation table | **Columns on the enrolment (who, when, note)** | B |
| Late registration charge | A new invoice line | **A Finance fine `late_registration` (F-rules already handle fines)** | B |
| Prerequisite still in progress (registering for spring before fall results) | Refuse until results | **Accept provisionally; re-checked when results publish** | B — matches how terms overlap |

**Rules (enforced in the API, covered by `tests/registration-rules.test.js`).**

| # | Rule |
|---|---|
| RG1 | **Windows.** `regular` for the first registration, `add_drop` for changes, `late` after the regular window. A window may be limited to programmes or batches. Registering in a `late` window raises one **late registration fine** per student per term (`lateRegistrationFee`, Rs 1,000) in Finance. |
| RG2 | **Who may register.** The student is `active`, has an **activated term** (ST6), has no hold that blocks `registration` (ST11) and is not `dismissal_recommended` (ST5). Errors: 423 `NOT_ACTIVATED`, `HOLD_BLOCKS`, `STANDING_BLOCK`. |
| RG3 | **Which sections.** Same term, offering `open`, section `active`. The offering is for the student's batch (or open to all), **or** the course is in the student's curriculum (a repeat or backlog course offered to another batch). Otherwise 422 `NOT_OFFERED`. |
| RG4 | **Prerequisites.** Every rule group needs one alternative passed at its minimum grade (any passing grade when none is set), using the best attempt. A prerequisite **registered in an earlier term without a result yet** counts **provisionally**; when Exams publishes and the prerequisite failed, the enrolment is flagged. Otherwise 422 `PREREQUISITE_MISSING`. |
| RG5 | **Once per course.** One section per course per term. A course passed with a grade that cannot be improved is 409 `ALREADY_PASSED`. At most `maxRepeatsPerCourse` (2) repeats: 409 `REPEAT_LIMIT`. |
| RG6 | **Enrolment type, set by the system.** Never attempted → `regular`; best grade F → `repeat`; best grade in `repeatGrades` (D, D+, C-) → `improvement`. The best grade counts in the CGPA (`repeatPolicy` best); older attempts stay on the transcript. |
| RG7 | **Credit load.** The normal maximum is the larger of 18 and the semester's scheme load. CGPA ≥ 3.50 allows an **overload** up to 21. **Probation** limits the load to 15. More is 422 `CREDIT_LIMIT`. Fewer than 12 credits is a warning only. |
| RG8 | **Clashes.** No overlap with registered sections or with other sections in the same request: 409 `SCHEDULE_CONFLICT`. |
| RG9 | **Seats.** Taken atomically: 409 `CAPACITY_EXCEEDED`. |
| RG10 | **All or nothing.** One failing section means nothing is saved. Every check is returned per section; **Check** (preview) runs the same rules without saving. |
| RG11 | **Add / drop / swap** in the `add_drop` window: the student asks, the Registrar or HOD decides, and approval re-runs RG2–RG9 on the new section. A drop leaves no transcript entry. |
| RG11a | **Self-drop while registering:** while the student's own `regular`/`late` window is open and classes have not started, the student removes a registered course directly (no request); the seat is freed, nothing reaches the transcript, and a late fee already raised stays. After that, changes go through RG11/RG12. |
| RG12 | **Withdraw (W).** After classes start and until week `withdrawWeeks` (10): the student asks, the Registrar decides. The enrolment becomes `withdrawn` (grade W at results, no CGPA effect) and the seat is freed. Later: 423 `WITHDRAW_CLOSED`. |
| RG13 | **Attendance %** = (present + late) ÷ (submitted sessions − sessions marked leave). |
| RG14 | **Exam eligibility.** ≥ 75 % eligible. 70–74.9 % may be **condoned** once by the Registrar with a reason (`attendanceCondonePercent` 5). Below 70 % is short attendance, **SA** — barred from the final. Exams reads this list. |
| RG15 | **Bulk register a batch section** with its semester courses. Every student goes through the same rules and is either fully registered or skipped with the reasons. |
| RG16 | **Registrar override** (`registration.enrollments.approve`) can waive RG4 and RG7 only, with a reason of 10+ characters. It is stored on the enrolment and audited. Activation, holds, clashes and seats cannot be overridden. |
| RG17 | A freeze or withdrawal in Students (ST7, ST8) closes the term's enrolments and frees the seats. |

**A-241 Registration windows** · LIST · Cols: Term · Type (regular / add-drop / late) · Opens · Closes · Applies to · Status (computed: scheduled / open / closed) · Form (Drawer): Term*, Type*, Opens*, Closes*, Programmes / batches (multi). A late window notes the late fee (RG1).
**A-242 Enrollments** · LIST (server-paged) · counters: registered students, under-load (< 12 cr), overrides, provisional prerequisites · Cols: Student (avatar, reg no) · Course · Section · Type (regular / repeat / improvement) · Status · Override note · Registered at · Filters: term, batch, status, type, search · Actions: **Register student** (Drawer: student picker → term → sections → **Check** shows ✓/✗ per rule and the credit meter → Register; override boxes for RG4 / RG7 with a reason when permitted), **Bulk register** (Wizard: term → batch section → its semester sections → preview per student registered / skipped with reasons → register), row Drop (add/drop period) or Withdraw (W).
**A-243 Change requests** · LIST · tabs Pending / Decided · Cols: Student · Action (add / drop / swap / withdraw) · Course → new section · Reason · Submitted · row Approve (re-runs the rules) / Reject with a note.
**A-244 Attendance & eligibility** · tabs **By section** (Section · Instructor · Sessions held · Avg % · Below 75 % count · drill-down roster, read-only) and **Exam eligibility** (Student · Course · % · Status eligible / condonable / SA / condoned · row Condone with reason for 70–74.9 %) · term filter · export CSV.

## 7. Admissions (`admissions.*`)

### 7.0 Admission model and rules (v2.9, 2026-12-21)

**Research (2026-12-21).** Pakistani universities run one public cycle per intake. Applicants fill an online form, or a walk-in form at the admissions office. The form generates a **processing-fee challan** that is paid at a bank. Entry is through the university's own test or a national one (HEC USAT, ECAT, MDCAT). Merit is a weighted aggregate, for example Matric 10–30 %, Inter 40–70 % and test 30–50 %. Merit lists come out in **rounds** (1st, 2nd, 3rd list), and only candidates on a list get an **admission-fee voucher**. A seat is confirmed when that voucher is paid and the originals are verified. Seats are split into open merit plus reserved quotas: sports, disabled, employees' children, overseas and other regions. Admission can be **provisional**, based on Inter Part-I marks. Sources: [UVAS step-by-step](https://www.uvas.edu.pk/Merit-Lists/2026/step-by-step-guidelines.pdf), [PU eligibility 2026-27](https://pu.edu.pk/images/image/Admission-Notices/Instructions-Eligibility-Criteria-2026-27.pdf), [UET walk-in 2026](https://propakistani.pk/2026/09/11/uet-lahore-announces-walk-in-admissions-2026/), [FJWU vouchers to 1st-list candidates](https://fjwu.edu.pk/admission-news/latest-instructions-for-candidates-of-fall-2026-admissions/), [LCWU provisional admission](https://lcwu.edu.pk/admission-notice-fall-26.html), [HEC USAT](https://www.hec.gov.pk/english/services/students/etc/PublishingImages/Content%20Weightages%20for%20(USAT).pdf), [PU reserved seats](https://pu.edu.pk/regulations/contents/Reserved-Seats.html). Globally the same stages appear with different names. In Slate and Workday Student, review routes to an evaluator, decisions stay confidential until release, and a deposit turns "admit" into "intends to enroll" ([Workday](https://doc.workday.com/workday-education/en-us/course-manuals/student-recruiting-and-admissions-for-administrato/student-admissions-application-evaluation-and-deci.html), [Tulane Slate](https://tulaneu.atlassian.net/wiki/spaces/REGISTRAR/pages/1976205316/Processing+decisions+on+application+records+in+Slate)). In UCAS, conditional offers are confirmed when results arrive, and unfilled places go to Clearing ([UCAS](https://www.ucas.com/undergraduate/applying-university/advice-parents-guardians-and-carers/what-happens-once-ucas-gets-application)). The Pakistani "merit list round" plays the part of Clearing.

**The pipeline (both channels).**

```
Setup ─► Inquiry ─► Application ─► Processing fee ─► Scrutiny ─► Test / interview ─► Merit list N ─► Offer ─► Admission fee ─► Enrolled
 cycle    lead      online│walk-in   challan paid      docs +       Campus rooms        per programme     accept   challan paid    Students
 seats                                                 eligibility   booked             + quota, round    decline  docs verified   module
```

| Stage | Online applicant | Walk-in (admissions counter) |
|---|---|---|
| Application | `/apply` wizard, own password | A-313 form filled by the officer (`recorded_by`) |
| Processing fee | Challan generated on submit; pays at the bank; office marks it paid | Cash at the counter → challan marked paid on the spot with receipt no. **or** challan printed to pay at the bank |
| Documents | Originals shown at the office (scrutiny desk) | Originals seen at the counter → ticked on the form → recorded as **verified** by the officer |
| Track / respond | `/apply/track` (number + CNIC): stage tracker, challans, public notes | Same tracker; the office records accept/decline at the counter |

**Two options per open decision (lower-risk pick in bold).**

| Decision | Option A | Option B | Chosen |
|---|---|---|---|
| Fee collection while Finance is not signed off | Write Finance `invoices`/`challans` (payer_type `applicant`) now | **Admissions-owned `admission_fee_challans` stand-in, swapped for Finance invoices when Finance ships** | B — touches no Finance code paths |
| Online document upload | Upload files in the public wizard | **Originals verified at the office (Pakistani practice); upload arrives with the signed-in applicant portal** | B — no public file upload surface |
| Several preferences | Global preference optimisation across programmes | **Rounds: an applicant offered in a round leaves the pool; later rounds rank the rest** | B — matches published merit lists |
| Interview panel | Wait for HR employees | **Panel picks active staff users; switches to employees when HR is signed off** | B |

**Rules (enforced in the API, covered by `tests/admissions-rules.test.js`).**

| # | Rule |
|---|---|
| AD1 | A cycle's intake term comes from Academic **Term planning**, and its programmes are Academic programmes with status `active`. |
| AD2 | Each cycle programme shows its **intake batch** (the batch for that programme and intake term). Enrollment is refused (409) until that batch exists. |
| AD3 | One application per CNIC per cycle (409 `DUPLICATE_APPLICATION`), and each programme may be chosen only once among the 1–3 preferences. |
| AD4 | Every submitted application gets a **processing-fee challan** `PF-<cycle>-<00001>`, due at cycle close, with the amount equal to the cycle's application fee. A walk-in paid at the counter is marked paid at once with its receipt number. |
| AD5 | Marking a challan paid needs the payment date, bank or counter, and a reference. It is one-way, and a second attempt is 409. The application's `fee_status` follows the processing challan. |
| AD6 | **Mark eligible** requires: processing fee paid, every mandatory document verified, and at least one preference meeting its eligibility rule set (minimum % per qualification level). The API returns the per-preference check (`eligibility: [{rule, required, actual, met}]`). |
| AD7 | Request correction → `correction_requested`. **Resubmit** (applicant via office) → `submitted`. **Withdraw** is allowed from any status before `enrolled`, releases any held seat and revokes a live offer. |
| AD8 | Test allocation takes eligible applicants who have a preference that requires a test, except those who already sat a test of this cycle with published results. Venue rooms come from Campus with exam capacity, and they are booked through Campus (CA6): no overlap with a class or another booking. |
| AD9 | A merit list ranks eligible applicants for one programme and quota. If the programme requires a test, only applicants who sat the test and have **published** results are ranked; if it requires an interview, only those with a **scored** interview. **Choices are kept in order (v5.8):** an applicant is ranked for a second or third choice only after a published list of every higher choice left them without an offer, or when that higher choice has no seat left. |
| AD10 | Round N fills **free seats only**: quota seats − held − confirmed. Applicants beyond the free seats (up to the same number again) are `waitlist`. |
| AD11 | Offers come only from a published list, with an expiry date. Each offer generates an **admission-fee challan** `AF-<cycle>-<00001>` (the cycle's admission fee, due at expiry). |
| AD12 | An offer past its expiry that is still `issued` becomes `expired`, and its seat is released (lazy sweep on every offer read). |
| AD13 | Admission challan paid on an accepted offer → offer `fee_paid`. **Confirm enrollment** needs `fee_paid`, mandatory documents verified and the intake batch (AD2). It writes the handoff, and the **Students module** creates the student, the registration number and a batch-section seat in the same transaction. |
| AD14 | The applicant never sees internal notes or reviewer names. Tracking needs both the application number and the CNIC, and the CNIC never appears in a URL. |
| AD15 | **Complaints (v5.8):** an applicant writes one on the public tracking page (application number and CNIC), or the counter records it. At most 3 are open for one application. *Save answer* puts it in review, *Resolve* needs an answer. The applicant sees the answer on the tracking page, never the internal note. |
| AD16 | **Applicant account (v6.0).** The online form creates it with the applicant's own password; a second application is sent from inside the account. It has its own cookie and never opens another portal. The system sends no email, so there is no confirmation code and no reset link: the admissions office gives a **one-time password** on the application page (shown once, must be changed at the first sign-in, ends open sessions). The same button opens the portal for a walk-in applicant. |
| AD17 | **Documents.** The applicant uploads a scan (PDF, JPG or PNG up to 5 MB, only the kinds the document type accepts) while the document is not verified and the application is still open. A rejected document can be replaced; it then waits for a new check. Files are private: only the applicant and the admissions office open them. |
| AD18 | **Correction.** While a correction is requested the applicant changes the personal details, the guardian and the qualifications, never the CNIC, the email or the programmes, and sends the application back. |
| AD19 | The applicant sees a **roll-number slip** once slips are published, the **test marks** once results are published, and the **merit position** once the list is published. An interview shows date and place, never a score. |
| AD20 | **Offer.** Accept or decline before the last day. Accepting shows the admission-fee voucher. A withdrawn application is final. |
| AD21 | **Results page** `/admissions/results`: roll number and CNIC, sent in the request body. It shows only what AD19 allows. |

**Page changes (Dribbble references in `docs/design-reference/admissions/`).**
- **A-305 Application detail**: a chevron **stage tracker** under the header (Applied → Fee → Scrutiny → Eligible → Assessment → Merit → Offer → Enrolled) shows "N days in stage" on the current step (ref 01, Fuček "ATS Candidates"). A right-hand **summary rail** holds the next step, challans with *Mark paid*, and key facts. The tabs are Personal · Academics · Preferences (with an eligibility ✓/✗ per rule) · Documents · Assessment · Decision (merit lists + offers) · Timeline. *Mark eligible* stays disabled until the processing fee is paid. Actions follow status: Start scrutiny, Request correction, Resubmit, Mark eligible/ineligible, Withdraw.
- **A-313 Walk-in**: a numbered **step rail** on the left with completion checks (ref 02, Kirkman "Newcastle application portal"), anchored sections, and an **Admissions counter** section (fee received at counter + receipt no., or generate challan, plus a checklist of originals seen at the counter).
- **A-304 Applications**: a **Board** view beside the table, with stage columns that each show a count (ref 03, Bondroy "Candidates pipeline"). Each card shows applicant, application no., first preference, channel and fee.
- **A-309 Merit lists**: a seats strip (seats · held · confirmed · free) and the round name "Merit list N". The ranked table draws a **cut-off line** after the last offer row (ref 04, Saasfactor rankings).
- **A-310 Offers**: an admission-challan column, with a *Mark paid* action that opens the payment dialog, and an intake-batch column (registration no. + batch once enrolled; "No batch yet" otherwise). Applicant, programme and documents share one cell, and expiry sits under the offer no., so actions fit at 1366 px. Confirm is enabled only at `fee_paid` with an intake batch.
- **A-302 Cycles & seats**: an admission-fee field on the cycle, and an intake-batch chip per programme on the seats page (code, or "No intake batch" linking to Academic → Batches). The cycle list shows both fees; its row menu holds Seats and merit weights, Open, Close and Archive.
- **P-04 `/apply` success and `/apply/track`**: the processing challan (number, amount, due date) and the same stage tracker, shown as a compact two-row grid in the narrow public column.


**A-301 Admissions dashboard** · DASHBOARD · cycle selector · KPIs: Applications, Submitted, Fee paid, Eligible, Offers, Enrolled, Seats filled % · Funnel chart · applications by programme (bar) · daily submissions (line) · pending scrutiny queue.
**A-302 Cycles & seats** · LIST of cycles · Cycle form (FORM-PAGE): Code*, Name*, Intake term*, Opens*, Closes*, Application fee* · **Programmes & seats GRID**: programme, total seats, quota split (per quota type), requires test, requires interview, eligibility rule set, merit formula · Actions: Open, Close, Archive.
**A-303 Setup** tabs: Quota types · Eligibility rule sets (rules GRID: level, min %, required subjects, min test) · Merit formulas (weights sliders that must total 100 + tie-breakers order) · Document types (code, name, mandatory, accepted types).
**A-304 Applications** · LIST + BOARD toggle (by status) · Cols: Applicant (number under the name, opens A-305) · First choice · Quota · Submitted (channel under the date) · Fee · Documents (5 of 6) · Status · Filters: cycle, programme, status, quota, fee paid, international, date range · bulk: Mark eligible, Request correction, Export.
**A-313 Walk-in application** (`/admin/admissions/applications/walk-in`, `admissions.applications.create`, v2.1) · FULL-PAGE FORM · the admissions office records an in-person application for the open cycle with the **same sections as the online form** (Applicant · Guardian · Academic record · Programme preferences) plus **Admissions counter** (fee received at counter with receipt no. *or* not yet paid; office note shown on the applicant timeline). `POST /admin/admissions/applications/walk-in` → SUBMITTED application with `channel = walk_in`, `recorded_by` = the officer → opens A-305. A-304 shows a Channel column (Online / Walk-in) and a Channel filter; the header action is **Walk-in application**.
**A-305 Application detail** · DETAIL · header actions by status (Verify docs, Request correction, Mark eligible/ineligible, Schedule interview) · tabs: Personal · Academics (with computed %) · Preferences (eligibility per preference) · **Documents** (split view: list left, document viewer right, Verify/Reject with remark — public/internal toggle) · Payments · Test & interview · Merit · Offers · Timeline — milestone track (Submitted → Fee received → Scrutiny → Eligible → Offer → Enrolled) with channel and recording officer, then every event (internal notes marked). Same component as the public tracker.
**A-306 Scrutiny queue** · LIST pre-filtered `under_scrutiny`, "Next application" keyboard flow (J/K, V verify, R reject).
**A-307 Tests** · LIST of test sessions · Form: Cycle*, Name*, Date/time*, Duration*, Venue rooms (multi; shows exam capacity; creates bookings) · Detail tabs: Candidates (roll no, seat room/no, attendance) · **Allocate** (auto-assign roll numbers & seats by room) · Publish roll slips · **Marks GRID** (roll no, attended, marks; import CSV; verify) · Publish results.
**A-308 Interviews** · CALENDAR + LIST · Schedule form: Programme*, Applications (multi), Slot length*, Date*, Room or online link, Panel (employees multi) · Scoring GRID per criterion.
**A-309 Merit lists** · LIST of runs per programme/quota · **Run merit** (Wizard: programme → quota → formula preview → computed ranking table with aggregate breakdown → save draft) · Publish (confirm "visible to applicants") · Detail table: Position, Application, Aggregate, components, Decision.
**A-310 Offers** · LIST · Cols: Offer no · Applicant · Programme · Quota · Issued · Expires (countdown) · Fee status · Status · Actions: Issue offers from merit (bulk), Revoke, Extend expiry, **Confirm enrollment** (checks applicant acceptance, Finance-paid fee and verified required docs → writes a durable SIS enrollment handoff linked to programme, intake term and matching batch) · Seat ledger panel per programme (seats total/held/confirmed/available, waitlist). Student account provisioning is completed by SIS when that module is available.
**A-311 Leads** · BOARD (New → Contacted → Interested → Applied → Lost) + LIST · Form: name, email, phone, programme, source, assigned to, notes; activity log.
**A-312 Grievances** · LIST by status with a response form (public response + internal note) and resolve · *New grievance* for the counter (application number, category, description) (AD15).

## 8. Students — SIS (`students.*`)

### 8.0 Student records model, pages and rules (v3.2, 2026-12-22)

**Research.** Pakistani universities (HEC undergraduate policy; NUML, UVAS, IBA Sukkur, Punjab University, UMT and others' published regulations) and global SIS products (PeopleSoft Campus Solutions term activation and academic standing, Banner). Common practice adopted here:
- A student is *activated* for each term before registering.
- Academic standing (probation at CGPA below 2.00, dismissal after consecutive probations) is separate from enrolment status.
- A semester freeze is capped (usually 2 semesters) and a 4-year degree has a maximum duration (usually 7 years).
- Fines and fee dues block services through holds.
- Clearance from every office comes before the final transcript and degree.

Decisions (two options each, lower-risk chosen):
- **Existing students at go-live:** CSV import with `admission_source = import` and no admission application. Rejected: fabricating admission applications, which would pollute Admissions reports.
- **Semester number:** stored per term in `student_terms` by term activation. Rejected: deriving it from dates, which breaks on freezes and readmissions.
- **Standing:** computed when Exams publishes term results and kept in `academic_standing_history`. A dismissal is only *recommended* by the system; the Registrar confirms it.

All limits live in the setting **`academic.regulations`** (A-954), shared with Registration and Exams: `probationCgpa` 2.00, `dismissAfterProbations` 2, `deansListSgpa` 3.50, `deansListMinCredits` 15, `maxFrozenTerms` 2, `maxExtraSemesters` 6 (8-semester degree → 14 semesters = 7 years), `idCardReissueFee` 500, plus the Registration and Exams keys in §6.0 / §9.0.

| # | Rule |
|---|---|
| ST1 | A student record comes from **Admissions** (enrolment handoff), **Import** (A-411) or **Manual** entry (A-401 *Add student*, for transfer-in cases). `admission_source` records which; `application_id` is set only for Admissions. |
| ST2 | Registration number is unique: `NBU-<intake term>-<6 digits>`, generated when not supplied. It is the student's username. The login email is unique across all members. |
| ST3 | CNIC / B-form `00000-0000000-0` is optional on import, stored encrypted with a keyed hash. It is unique among students and shown masked (`35202-*******-1`). |
| ST4 | **Status** lifecycle: `active` ⇄ `on_leave` (freeze); `active` → `suspended` → `active`; `active`/`on_leave` → `withdrawn` → `active` (readmit); `active` → `dismissed`; `active` → `graduated` (set by Exams at degree conferral). Any other transition is refused (409). Every change writes `student_status_history` with reason, effective date and approver. |
| ST5 | **Academic standing** (`good`, `probation`, `dismissal_recommended`, `deans_list`) is recalculated when a term's results are published. CGPA < `probationCgpa` gives probation. Probation in `dismissAfterProbations` consecutive terms gives `dismissal_recommended`, which the Registrar confirms or overrides with a reason. SGPA ≥ `deansListSgpa` with ≥ `deansListMinCredits` credits and no F gives the Dean's list. |
| ST6 | **Term activation** (A-412): a student needs an activated `student_terms` row for the term before registering. Activation numbers the semester (previous activated semester + 1; frozen terms do not count). It is refused for non-active students and when the semester would pass `program.total_semesters + maxExtraSemesters` (maximum duration). Bulk activation lists each skipped student with the reason. Re-running is safe. |
| ST7 | **Freeze** (request type `freeze_semester`, for one named term): approval marks that term frozen, sets status `on_leave` and drops the term's registered courses. Refused when the student already has `maxFrozenTerms` frozen terms. **Readmit** returns `on_leave`/`withdrawn` students to `active`, within the maximum duration. |
| ST8 | **Withdrawal**: approval sets `withdrawn`, marks the current term's courses `withdrawn` (W on the transcript) and opens a clearance request (purpose `withdrawal`). Any refund follows the HEC schedule in Finance A-608. |
| ST9 | **Second person**: a request is decided by staff, never by the student who made it. An admin-initiated status change needs a reason. A discipline decision is made by someone other than the person who opened the case (403 `SOD_VIOLATION`). |
| ST10 | **Programme transfer**: approval moves the student to the target programme and a batch of that programme (chosen by the approver; default is the batch with the same intake term), records credits carried and keeps the history. Course-by-course equivalency is a later workflow. |
| ST11 | **Holds**: types `FINANCE`, `ACADEMIC`, `LIBRARY`, `DISCIPLINE`, `DOCUMENTS`, `HOSTEL`. Blocks are any of `registration`, `exams`, `results`, `transcript`, `degree`. Registration, the result card, transcripts and degree conferral each check the blocks. Finance holds are placed from A-612 and lift automatically when the overdue balance is paid. |
| ST12 | **Discipline**: a case is `open` → `decided` (committee, decision text and penalty) → `closed`. Penalty effects: `warning` (none), `fine` (Finance fine of type discipline, issued with a voucher from A-607), `suspension` (status `suspended` plus a DISCIPLINE hold blocking registration until the end date, then lifted by *Reinstate*), `expulsion` (status `dismissed`). |
| ST13 | **ID card**: only for active students; one live card each. Card no. = registration no. + `-` + issue count; valid until the batch's expected graduation term ends. *Reissue* (lost or damaged) marks the old card and adds a Finance fine of `idCardReissueFee`. Printable front and back. |
| ST14 | **Clearance** (purpose `graduation` or `withdrawal`): offices library, finance, hostel, transport, department and examinations. **Each office marks only its own item** (Librarian, Finance manager, Hostel warden, Transport manager, Controller of Examinations); the Registrar can mark any and marks the department item. The finance item clears only when the student's Finance outstanding balance is 0. A request is `completed` when every item is cleared or not applicable. Exams requires a completed graduation clearance for the final transcript and degree. |
| ST15 | **Import** (A-411): CSV with header row. It validates every row first (required fields, formats, programme/batch/term codes, duplicate registration no., email or CNIC in the file or the database) and **commits nothing if any row fails**. Commit creates the account, student, primary guardian, status history and activated `student_terms` up to `currentSemester`, plus a legacy summary (CGPA, earned credits) flagged `imported`. It returns one-time initial passwords (must change at first sign-in). Maximum 1,000 rows. |
| ST16 | **Edit** (A-403): personal, contact and guardian fields, with a version check. Programme and batch change only through a transfer, status only through ST4 actions. All edits are audited. |
| ST17 | **Student 360** (A-402) reads from the owning modules and never copies: enrolments and results (Registration/Exams), attendance, Finance summary (billed, received, outstanding, holds), the Admissions application link, status and standing history. |
| ST20 | **Final projects (v5.8):** one running project or thesis for each active student, with a title, a main supervisor and an optional second supervisor (active teachers, two different people). `proposed` → `active` → `completed`; a proposed or active one can be cancelled, and then a new one can start. Title and supervisors change only while it runs. The supervisors see it in the teacher portal (*Advisees → Final projects*) and the student under *My courses*. |
| ST18 | **Student portal**: profile with contact edit (phone, personal email, address, emergency contact); requests (freeze for a term, withdraw, readmit, transfer); start graduation clearance; see own holds and standing. |
| ST21 | **Letters (v5.9):** the Registrar keeps the letter types: name, text, fee, who may ask (student statuses), the hold that stops it and *clean discipline record*. The text may use only the known words (`{{name}}`, `{{registrationNo}}`, `{{programme}}`, `{{cgpa}}` …); an unknown word is refused. |
| ST22 | A letter is refused when the student's status does not fit, when an open hold stops it, when it shows the CGPA while the results are held (TR16), when a discipline case is not closed (clean record), or when the record lacks a word of the text (for example no degree number). |
| ST23 | The student asks in the portal, or an officer at the counter. One open request for each letter type. A fee makes a voucher at once (fee head `LETTER`). Taking back or rejecting an unpaid request cancels the voucher; a paid request can only be issued. |
| ST24 | An officer issues a letter only after the fee is paid. The text is frozen at that moment, so later changes of the record or the wording never change an issued letter. |
| ST25 | Every printed letter carries its number and an 8-sign code. Anyone can check both together on `/verify`; the number alone shows nothing. |
| ST19 | **Photo** (added 2026-12-22): JPG / PNG / WEBP up to 4 MB, checked by its bytes. Stored as a **private** file (never under `/media`) and streamed with `no-store` only to staff with `students.students.view` and to the student. Replacing or removing deletes the old file. Shown on A-402, the printed ID card and S-17; the student cannot change it. |

**Pages**
- **A-401 Students** · LIST · KPIs: Active · On leave · On probation · With holds. Cols: Reg no (mono) · Student · Programme · Batch/section · Semester · CGPA · Standing · Holds · Status. Filters: search, programme, batch, status, standing, has holds. Actions: *Add student* (Drawer), *Import* (A-411), *Term activation* (A-412). Row → A-402.
- **A-402 Student 360** `/admin/students/:id` · header: avatar, name, reg no, programme · batch · semester, status and standing badges, hold chips. Actions: Edit (A-403 drawer), Change status (ST4 dialog), Place hold, Issue / reissue ID card. Tabs: Overview (personal, contact, guardians) · Academic (term-by-term semesters, courses, SGPA/CGPA, standing history) · Attendance · Finance (summary + link to A-614) · Requests & discipline · History (status changes).
- **A-404 Requests** · tabs *Status requests* and *Transfers*, each a LIST with Approve / Reject. A freeze shows the term; a transfer shows the target batch picker and credits carried.
- **A-406 Holds** · LIST with Place hold (Drawer: student search, type, blocks, reason) and Release.
- **A-407 Discipline** · LIST · Open case (Drawer) → Decide (committee, decision, penalty with its fields) → Reinstate (suspensions) → Close.
- **A-408 ID cards** · LIST · Issue / Reissue (reason) · Print card (`/print/id-card/:studentId`).
- **A-409 Clearance** · LIST of requests with progress → detail drawer with office items (Clear / Not applicable / Pending with remarks). The finance item shows the live balance.
- **A-413 Final projects** · LIST (student, title, supervisors, status), search and status filter · *New project* and *Edit* dialog (student, title, supervisor with the number of projects already running, second supervisor) · row actions Approve, Complete, Cancel (ST20). Permission `students.projects.*`.
- **A-410 Letters** `/admin/students/letters` · tabs *Requests* and *Letter types*. Requests: LIST (student, letter, purpose, fee, status), search, letter and status filters · *New letter* (student, letter, purpose, addressed to) · a row opens the finished text on paper with **Issue** or **Reject**, or the reason why it cannot be given · Print (`/print/letter/:id`). Letter types: one paper card for each type · editor with the words to insert and the paper beside it. Changing a type needs `students.letters.update`.
- **A-411 Import students** · WIZARD: download template → paste or upload CSV → validation table (row errors) → commit → report with initial passwords (Copy CSV).
- **A-412 Term activation** · choose term (+ programme, batch) → preview eligible / skipped with reasons → Activate.
- **A-405** is merged into A-404 (tabs; `/admin/students/transfers` opens the Transfers tab).
- **Built 2026-12-22:** every page above is live; the admin shell's group tabs replace back links. Mutations show their result inline (A-401 Add student → A-402 shows the one-time password once; A-411 → password CSV download).

## 9. Examinations (`exams.*`)

### 9.0 Exams & results model and rules (v3.4, 2026-12-22)

**Research (2026-12-22).** In Pakistani universities the right to sit an exam depends on the semester fee being paid, attendance being met and no other academic deficiency. The department issues **roll-number slips** only to eligible students, and invigilators check them ([NUML conduct of examinations](https://numl.edu.pk/offices/policies/1781621927CONDUCT%20OF%20EXAMINATIONS.pdf)). A change to a slip after it is prepared needs the Controller of Examinations ([Hazara University rules 2020](https://www.hu.edu.pk/public/uploads/downloads/Hazara%20University-Examination%20Rules-amended%202020.pdf)). Attendance of 75 % per subject is the usual bar ([MUST regulations](https://must.edu.pk/wp-content/uploads/2023/05/1.-Admissions-Registration-and-Examinations-Regulations.pdf)). Results go teacher → HOD → Controller before they are declared, and a re-checking or grade change process follows declaration ([IIU UG regulations](https://www.iiu.edu.pk/wp-content/uploads/2025/06/Academic-Regulations-UG-Studies-Spring-2024-03062025.pdf), [IBA Sukkur examination regulations](https://iba-suk.edu.pk/Content/pdf/student-resources/ExaminationsRegulations%202024.pdf)). A bachelor's degree needs a CGPA of at least 2.00 and the scheme's credit hours, 124–140 under HEC ([HEC semester guidelines](https://bnu.edu.pk/portals/HEC-Draft-Policy-Guidelines-for-Semester-Examination-System-(Final).pdf), [CUST regulations](https://cust.edu.pk/static/uploads/2020/09/CUST-RR.pdf)). Limits live in `academic.regulations` (shared with Students and Registration): `minGraduationCgpa` 2.0, `gradeChangeDays` 30, `maxPapersPerDay` 2.

**Two options per decision (lower-risk pick in bold).**

| Decision | Option A | Option B | Chosen |
|---|---|---|---|
| Roll-number slips | A stored slip table, regenerated on every change | **Computed from the published date sheet, seats, attendance (RG14) and holds** | B — never out of date |
| Short attendance in the final result | A separate `SA` grade outside the scheme | **Grade F with remark `SA`** (counts as F, as COMSATS/CUST do) | B — the grading scheme stays as it is |
| Repeats in the CGPA | Average every attempt | **Best attempt counts (`repeatPolicy` best); older attempts stay on the transcript marked `R`** | B — matches RG6 |
| Returning a result | Teacher edits published marks | **Return unpublishes the components so the teacher can correct and resubmit** | B — one place for marks |
| Date sheet | Typed one by one only | **Generate: dates × slots, avoiding student clashes and more than 2 papers a day, preview then save** | B (manual add still works) |
| Transcript copy | Rebuild from live data at print time | **Snapshot stored at issue; reprints show what was issued** | B — an issued document never changes |

**Rules (enforced in the API, covered by `tests/exams-rules.test.js`).**

| # | Rule |
|---|---|
| EX1 | **Date sheet.** One midterm and one final per section and term. No student may have two papers at the same time (409 `SCHEDULE_CONFLICT`). More than `maxPapersPerDay` papers on one day is a warning. Sessions are `scheduled` → `published` (students see them) or `cancelled`. **Generate** fills chosen dates × time slots with the term's sections, largest first, and returns a preview; saving creates the sessions. |
| EX2 | **Who may sit.** A final needs a `registered` enrolment, attendance eligible or condoned (RG14) and no active hold that blocks `exams`. A midterm needs only the hold check. Finance's overdue-fee hold blocks `exams`. |
| EX3 | **Roll-number slip.** Shown to the student once the date sheet is published: roll number, photo, and per course the date, time, room, seat and **Allowed** or **Barred** with the reason (short attendance, fee hold). The exam office sees the barred list for the term. |
| EX4 | **Seating.** Only students allowed to sit are seated (EX2: a midterm checks holds only). **Seat all papers** picks the smallest free exam room for every unseated paper and seats it in one step. Releasing a room removes its seats and duties and cancels the booking. Rooms must hold all of them (409 `CAPACITY_EXCEEDED`). Seat numbers run per room (`A-001`). An invigilator cannot be in two rooms at overlapping times (409 `SCHEDULE_CONFLICT`). |
| EX5 | **Marks.** The section's scheme is locked at exactly 100 %. Marks are between 0 and the component total. For a student barred by short attendance the final is recorded absent automatically. Publishing a component makes it visible to students and read-only. |
| EX6 | **Submit.** Every component published and complete. The marks of a final can be entered, published and submitted only when its paper is over (409 `PAPER_AHEAD`); a course graded by a project has no final paper. Only the section's teacher (teacher portal) or the exam office submits. |
| EX7 | **Approval.** `submitted` → HOD **approve** → Controller **approve** → Controller **publish**. Nobody approves a result they submitted (403 `SELF_APPROVAL`). The HOD is the one of the course's department, with the Dean as stand-in (RS8). **Return** needs a note (5+ characters), sends it back to `draft` and unpublishes the components for correction. |
| EX8 | **Grades.** Total % → band of the section's grading scheme (HEC: A ≥ 85 … D ≥ 50, F below). Short attendance (RG14 `short`) → **F, remark SA**. An enrolment `withdrawn` during the term → **W** (no credits, not in GPA). |
| EX9 | **GPA.** SGPA = quality points ÷ GPA credits of the term. CGPA uses the **best attempt** per course over all terms; superseded attempts are kept (`in_gpa` 0, shown `R`). Earned credits = credits of passed courses, counted once. |
| EX10 | **After publish.** Term result and the student's CGPA and earned credits are updated. When none of the student's courses that term is still unpublished, **academic standing** is applied (ST5: probation, dismissal recommendation, Dean's list) and provisional registrations in later terms are re-checked (RG4). |
| EX11 | **Student access.** Results appear only once published, and not while a hold blocks `results` (423 `HOLD_BLOCKS`). |
| EX12 | **Grade change.** Only on a published result, within `gradeChangeDays` of publication, with a reason (10+ characters). HOD of the course's department → Controller (RS8); the requester cannot approve (403 `SELF_APPROVAL`). On approval the grade, GPA and standing are recomputed; the old grade stays in the request. |
| EX13 | **Transcript.** All terms and attempts, with SGPA/CGPA, W, SA and R marks. Blocked by a hold on `transcript` (423 `HOLD_BLOCKS`). A **final** transcript only after the degree is conferred, otherwise provisional. Numbered `TR-YYYY-00000001`, with a stored snapshot. |
| EX14 | **Degree audit.** Every required course passed, each elective group's minimum credits, total earned credits ≥ the curriculum total, CGPA ≥ `minGraduationCgpa`, no hold on `degree`. Each unmet item is listed. |
| EX15 | **Convocation.** A degree is conferred only with a current eligible audit and a completed graduation clearance (Students A-409). The degree number is generated (`NBU-BSCS-2026-0001`), the student becomes `graduated`, and the conferral is audited. **Life of a convocation (v5.8):** planning books the venue in Campus from 08:00 to 18:00 (CA6). While planned, title and venue can change; the date only until the first degree is conferred, because it is printed on the degree. *Complete* is possible from the date on and closes conferrals. *Cancel* is possible only without conferred degrees and frees the venue. |

**A-501 Date sheet** · LIST grouped by day · term and exam type · **Generate** (Drawer: dates, slots, duration → preview with clashes and heavy days → save) · Add session · Publish all / Cancel · paper-per-day warnings.
**A-502 Seating & invigilation** · session picker → room allocations (capacity bars) → **Generate seating** (allowed students only) → seat list per room, print door list (`/print/door-list/:sessionId`) · invigilators per room (add, remove) · release a room.
**A-503 Results** · counters by status · LIST of sections (course, section, teacher, enrolled, status, submitted by) · Detail drawer: marks per component and student, total %, grade, grade distribution bars, anomalies (missing marks, everyone the same grade) · While `draft`, the exam office can set and lock the scheme (HEC pattern offered), enter and publish the marks of each component and **Submit** (teachers do this in the teacher portal) · Actions by status: Approve (HOD), Approve (Controller), Publish, Return with note.
**A-504 Grade changes** · LIST (student, course, old → new, reason, requested by, status, days since publication) · New request (result picker) · Approve / Reject by status.
**A-505 Transcripts** · student search → preview (all terms) → Issue provisional / final → numbered, printable; issued list with reprint from snapshot.
**A-506 Degree audit** · run for a student or a whole batch → table: required passed, electives, credits, CGPA, holds, eligible, unmet items.
**A-507 Convocation** · convocations · eligible graduates (audit + clearance) · confer (generated degree number) · conferred list.
**A-508 Exam eligibility** · term → counts: allowed, barred by attendance, barred by hold · barred list with reason · print slips for a batch (`/print/slips?termId&batchCode`).

## 10. Finance (`finance.*`)

### 10.0 Finance model, pages and rules (v3.1, 2026-12-22)

**Research (2026-12-22).**

| Topic | How others run it | Pakistani university practice | What we take |
|---|---|---|---|
| Charges | Banner AR "detail codes": each charge/payment code carries its GL distribution (revenue, cash, receivable) | Fee heads: tuition, admission (one-time), security (refundable), registration, exam, library, activities | Fee head = code + GL account + refundable + one-time; every issued voucher posts receivable/revenue by head |
| Fee structure | Workday/Banner: rate by programme, level, cohort; per-credit or flat | Per-semester fee per programme and intake year; some charge per credit hour | Structure per programme (optional intake batch), per term or per credit hour, draft → approved by a second person, locked once approved (new version to change) |
| Billing | Term billing run, statements, payment plans with N instalments in a sign-up window (Workday) | Semester **fee voucher / challan** in three copies (Bank · University · Student), 1Bill / Kuickpay **consumer number**, 1st/2nd instalment challans (IIU, NUTECH, UMT quarters) | Term billing wizard per batch; one invoice per student per term, split into ≤ 4 instalment vouchers, each with its own consumer number and due date |
| Late payment | Late fee assessed on missed due date | Rs 100–150/day (UMT, PAF-IAST), tiered daily (TUF), or 5 % / 10 % (NUTECH); voucher prints "payable within due date" and "payable after due date"; voucher validity ends, then reissue | Late-fee rule in settings: grace days, per-day amount, cap; validity days; the voucher prints both amounts; a late payment gets the surcharge line automatically |
| Payments | Application of payments in priority order; cashiering sessions; reversal | Bank stamps the challan; the bank settlement / 1Bill file is reconciled by the accounts office | Payment recorded → pending; verified by a second person (journal Dr Bank / Cr Receivable); bank statement import auto-matches by consumer number and verifies |
| Holds | Financial hold blocks registration / transcripts (Banner hold type "Financial") | Defaulters cannot register, sit exams or get results | Defaulters report → FINANCE hold (blocks registration, results, transcript); released automatically when nothing is overdue |
| Aid | Scholarship / waiver items attached to the student account | HEC need-based, merit, Hafiz, sports, employee ward concession | Award → negative concession line on each term voucher it covers; employee ward needs an active HR employee |
| Refunds | Refund on credit balance, approval chain | HEC refund policy 2024: 100 % up to day 10 of classes, 80 % to 15, 60 % to 20, 50 % to 30, nothing after (tuition only); security deposit refundable on clearance | Schedule in settings (seeded with the 2024 bands); refund request shows the computed % from the term's classes-start date; approve → pay by different users |
| Tax | — | Advance tax u/s 236I: 5 % of fee when annual fee > Rs 200,000 and the payer is not on the Active Taxpayers List (refundable deposits excluded) | Optional setting; "Guardian on ATL" flag per student account; tax line goes to a liability account |
| Accounting | Double-entry GL, fiscal periods, SoD on posting | Fiscal year 1 Jul – 30 Jun | Balanced journals, open/closed periods, automatic journals from vouchers, payments, refunds and payroll |

Sources: QAU / UoP / UHE / IIU / Ibadat fee vouchers (3 copies, 1Bill, Kuickpay); UMT payment of dues; TUF, NUTECH, PAF-IAST fee policies; HEC refund policy 2015 and 2024 (UITU, HITEC, SUIT, DUET); Income Tax Ordinance s.236I (Air University notice, Beaconhouse, FBR circulars); Ellucian Banner AR user guides (detail codes, instalment plans, holds); Workday Student payment plans and sponsor billing. Design references (Dribbble): Arto Plus *Invoice details* + *Activity log* (invoice page with payment timeline), *Invoice Management Dashboard*, openSIS billing dashboard (collected / overdue / upcoming), shadcn *stats-invoice-aging* (aging buckets), refine collections dashboard (account timeline).

**Two options per open decision (lower-risk pick in bold).**

| Decision | Option A | Option B | Chosen |
|---|---|---|---|
| Existing Finance code (migrations 0007, 0035–0037) | Rewrite the schema | **Keep schema and endpoints; add migration 0044; split services by sub-part** | B |
| Admission challans (stand-in from v2.9) | Delete `admission_fee_challans`, rewrite Admissions on invoices | **Keep the Admissions table; every PF/AF challan is backed by a Finance invoice + voucher (`invoice_id`); paying either side syncs both** | B — Admissions rules AD4–AD13 unchanged |
| Instalments | One invoice per instalment | **One invoice, up to 4 vouchers (challans) with amount + due date** | B — one balance per term |
| Late fee | Nightly job adds fines | **Computed on demand: voucher prints both amounts; surcharge added when a late payment is recorded** | B — no scheduler (cPanel) |
| Scholarships on bills | Credit memo after billing | **Negative concession line on the term invoice at generation** | B |
| Defaulter holds | Automatic nightly | **Placed from the Defaulters report (bulk); released automatically on payment** | B |
| Online channels | Live 1Bill / Kuickpay API | **Consumer number on the voucher + settlement CSV import that matches and verifies** | B — no merchant credentials needed |
| Voucher layout | One fixed layout | **5 templates, default chosen in settings, switchable at print** | B |
| Payroll | HR posts directly | **HR sends a draft journal; Finance posts it (poster ≠ creator)** | B |

**Rules (enforced in the API, covered by `tests/finance-rules.test.js`).**

| # | Rule |
|---|---|
| F1 | A fee head has a unique code, a GL account (revenue, or liability for refundable deposits and tax), refundable and one-time flags. |
| F2 | A fee structure belongs to an active programme, optionally one intake batch, and an academic year; basis `per_term` or `per_credit_hour` (tuition line × registered credit hours). Lines need distinct heads with positive amounts. |
| F3 | Draft → approved by a **different user** (403 `SOD_VIOLATION`). Approved structures are locked; *New version* copies one into a draft, and approving it retires the older approved one for the same programme/batch/year. |
| F4 | Resolution for a student and term: approved structure for the student's batch, else for the programme, for the term's academic year. No structure → the student is skipped with the reason. |
| F5 | Term billing creates **one invoice per student per term** (re-running skips existing ones). One-time heads are billed only if the student was never billed that head. Per-credit tuition needs registered credits in the term. |
| F6 | Active scholarship awards covering the term add a **negative concession line** (percent of tuition, or a fixed amount), never more than tuition. |
| F7 | With 236I enabled, an invoice whose annualised fee (term fee × 2, refundable heads excluded) exceeds Rs 200,000 gets a 5 % advance-tax line unless the student account is marked "guardian on ATL". |
| F8 | Every issued invoice has at least one **voucher**. The consumer number is `<biller prefix><YY><6-digit sequence>` and never reused. |
| F9 | Instalments: 2–4 vouchers, amounts total the open balance, due dates strictly ascending, allowed only before any payment. |
| F10 | Late fee: per-day amount × days late **beyond the grace days** (e.g. grace 2, paid 4 days late → 2 days charged), capped; applicants are never charged; the voucher shows the amount payable after the due date (at its validity end). Past validity a voucher must be **reissued** (new consumer number, old one void). |
| F11 | Recording a payment after the due date adds the LATE_FEE line to the invoice (server-computed) unless *waive late fee* is ticked by a user holding `finance.fines.update`. |
| F12 | Payment allocations must target open vouchers of the same payer and stay within balances; an `Idempotency-Key` header is required; the payment starts `pending_verification` with a receipt number. |
| F13 | Verify / reject by a **different user** than the recorder. Verify updates invoice + voucher status and posts Dr Bank / Cr Student receivable. Reverse (verified only, reason) restores balances and posts the opposite journal. |
| F14 | Issuing an invoice posts Dr Receivable / Cr each head's account (concessions Dr Scholarships expense). Cancelling an unpaid invoice (reason) reverses it. |
| F15 | Statement import matches a line to a voucher by consumer number + amount (or to a pending payment by bank reference + amount). A matched pending payment is verified; a matched unpaid voucher gets a verified bank payment. The importer must differ from the recorder. |
| F16 | Defaulters = invoices with balance past due + grace. *Place hold* adds a FINANCE hold (blocks registration, results, transcript); verifying a payment releases it when nothing is overdue. |
| F17 | Refund ≤ refundable paid amount; tuition uses the refund schedule by days since classes start; requester ≠ approver ≠ payer; paying posts Dr Receivable / Cr Bank. |
| F18 | Fines are created against a student, waived by another user, or invoiced (fine head). |
| F19 | **Admissions:** each PF / AF challan creates an applicant invoice + voucher; the voucher has its own 12-digit **consumer number** (what banks / 1Bill take) and shows the PF / AF challan number as a reference; voiding a challan or moving its due date in Admissions cancels / re-dates the Finance invoice and voucher in the same transaction; Admissions *Mark paid* records a verified counter/bank payment; a payment verified in Finance marks the challan paid and runs the Admissions effects (fee status, offer `fee_paid`). After enrollment, the student account includes the application's invoices. |
| F20 | **Academics:** billing reads programmes, batches and terms from Academic; the term's classes-start date drives refunds; registered credits drive per-credit tuition. |
| F21 | **HR:** payroll runs arrive as draft journals; Finance posts them (poster ≠ creator) and the run becomes `posted`. Employee-ward awards need an active employee and end when that employee's separation completes. A completed separation with a settlement creates a draft *final settlement* journal. |
| F22 | Journals post only into open periods and must balance; closing a period blocks posting into it. |
| F23 | Students see their vouchers, payments and statement in the portal and print vouchers; applicants print the processing voucher from the tracker. |
| F24 | Every write is audited; money is DECIMAL(14,2) PKR. |
| F25 | **Vendor bills (v5.8):** draft → approved by a **different user** than the one who entered it (books Dr expense / Cr 2150) → paid in one or more payments (Dr 2150 / Cr the chosen bank account's ledger account), never more than the open balance. The **approver cannot pay**. A draft can be cancelled; its number can then be used again. |
| F26 | **Budgets (v5.8):** one budget per expense account and fiscal year. *Spent* is read live from the posted journals of that account inside the year, so bills, payroll and manual journals all count. Over 100% is shown in red; it warns and does not block. |
| F27 | **Purchase orders:** draft → approved by a **different user** than the writer → goods received, in one or more parts, never more than ordered → vendor bill. A draft can be changed; a draft or an approved order without received goods can be cancelled. A bill entered on an order has the same vendor, and all bills together are never more than the goods that arrived with their share of the tax. |
| F28 | **Cost centres** say who spends, next to the account that says for what. A purchase order, a vendor bill and each line of a manual journal can carry one. Approving a bill puts its centre on the expense lines. *Spent* is read live from the posted expense lines of the current fiscal year. An inactive centre keeps its history and cannot be chosen again. |

**Voucher templates (print `/print/voucher/:voucherNo?template=`).**

| Code | Name | Layout | Use |
|---|---|---|---|
| `bank3` | Bank challan, 3 copies | A4 landscape, Bank · University · Student copies side by side, bank stamp box | Default semester voucher (most Pakistani universities) |
| `bank4` | Bank challan, 4 copies | Legal landscape, Bank · Accounts · Department · Student | Universities whose department keeps a copy |
| `digital` | 1Bill / Kuickpay voucher | A4 portrait, one copy, large consumer number, payment channels (app, ATM, OTC, Kuickpay), steps | Online / app payment |
| `statement` | Detailed fee bill | A4 portrait: itemised heads, concessions, previous balance, instalment schedule, terms | Parents who want the full breakdown |
| `compact` | Compact 2-copy | A4 portrait cut in half: Bank / Student | Admission processing fee, fines, small bills |
| Additional | Payment receipt (A5) · Thermal receipt (80 mm) · Statement of account | Receipts after verification; full ledger per student | |

Each template prints: institution, collection bank account(s), voucher/consumer no., payer (registration / application no., name, programme, batch, term), heads, concessions, total, amount in words, issue date, due date, payable within due date, payable after due date, validity, and instructions.

**Pages (v3 design system).**

**A-601 Finance overview** · KPI row (Billed this term, Collected, Outstanding with overdue part, Collection %, Pending verification) · collections by week (bars) · receivables aging (0–30, 31–60, 61–90, 90+) · billed vs collected by programme · needs attention (payments to verify, refunds to approve, draft journals from HR, vouchers expiring this week).
**A-602 Fee setup** · tabs: Fee structures (programme, batch, year, basis, per-term total, status; New / New version / Approve) → structure form (FORM-PAGE: programme*, batch, academic year*, basis*, lines GRID head × amount with live total) · Fee heads (code, name, GL account, refundable, one-time) · Policies (voucher template default with previews, biller prefix, collection bank accounts, late fee rule, validity days, refund schedule, 236I).
**A-603 Vouchers & invoices** · LIST (voucher-centric: consumer no, payer, term, due, amount, paid, status, instalment n/m) · filters: term, programme, status, overdue · actions: **Bill a term** (Wizard: term → programmes/batches → preview per student with concessions and skips → generate) · New invoice (ad hoc) · row → invoice detail.
**A-603d Invoice detail** · header (invoice no, status, payer link, actions: Print voucher ▾ template, Split into instalments, Reissue voucher, Record payment, Cancel) · lines with concessions and tax · vouchers table · payments allocated · journal links · activity timeline.
**A-604 Payments** · LIST (receipt no, payer, amount, method, bank ref, paid on, status, recorded by, verified by) · Record payment (dialog: find voucher/consumer no or student → open vouchers → amount, method, date, reference, waive late fee) · Verify / Reject / Reverse · Print receipt.
**A-605 Reconciliation** · Import settlement file (paste CSV / upload: date, consumer no or reference, amount) → result: matched (verified), suggested, unmatched; manual match.
**A-614 Student accounts** · search student → statement of account (opening, invoices, payments, refunds, running balance), open vouchers with print, holds, awards, "guardian on ATL" flag.
**A-606 Scholarships** · tabs: Schemes · Applications (review → award with term range) · Awards (student, scheme, terms, value, employee link for ward awards, status, end).
**A-607 Fines** · LIST · add / waive / invoice.
**A-608 Refunds** · LIST · request form (student, invoice, amount; shows refundable and schedule %) → approve → pay.
**A-609 Accounting** · tabs: Journals (draft/posted/reversed, source; post, reverse) → journal form GRID with live difference · Chart of accounts (tree by type) · Fiscal years & periods (open/close) · Bank accounts · Cost centres (code, name, department, spent this year; F28).
**A-610 Budgets** · per fiscal year and expense account, with spent; approve by another user (F26).
**A-611 Vendors** · vendors with open payable. **A-613 Vendor bills** · bills (lines, tax) → approve → pay (F25); row opens the bill with its lines and payments. **A-615 Purchase orders** `/admin/finance/purchase-orders` · LIST with form and detail · approve, receive goods, print (`/print/purchase-order/:id`), *Enter bill* (opens a new bill filled from what arrived) (F27).
**A-612 Finance reports** · Trial balance · Income statement · Balance sheet · Aging · Defaulters (→ place holds) · Collections · Scholarships.

**Data-entry rehearsal (manager demo).**
1. Fee setup → Policies: choose the default voucher template, check the late fee (Rs 100/day after 0 grace days, cap Rs 3,000) and the HEC refund schedule.
2. Fee setup → open BSCS 2026-27 → *New version* → change tuition → save draft → approve as a second user (the first is refused).
3. Admissions → issue an offer → the AF voucher appears in Vouchers (payer = applicant) → print it (template `compact`).
4. Vouchers → **Bill a term** → Spring 2027 → batch BSCS-SP27 → preview (one student shows the Hafiz concession) → generate.
5. Open one invoice → **Split into instalments** (2) → print voucher 1 in `bank3`, switch to `digital`.
6. Payments → record the first instalment (bank challan, reference) → verify as a second user → invoice partially paid; journal created.
7. Reconciliation → paste a settlement line for another student's consumer number → matched and verified.
8. Reports → Defaulters → place hold on an overdue student → Students → Holds shows FINANCE → pay → hold released.
9. Refunds → request for a withdrawn student → shows the % from the schedule → approve → pay (different users).
10. HR → post a payroll run → Accounting → Journals shows the draft → post as Finance manager.


## 11. Human Resources (`hr.*`)

### 11.0 HR model, pages and rules (v3.0, 2026-12-21)

**Research (2026-12-21), per page.** The sources are listed at the end of the section.

| Page | How others run it | Pakistani university practice | What we take |
|---|---|---|---|
| A-701 Dashboard | Headline KPIs on top, breakdowns below, scoped to the viewer's area (Workday, Personio, UT Knoxville HR dashboard) | Faculty / staff split, faculty by cadre (Lecturer → Professor), contract expiries, vacancies | KPI row, by-department bars, faculty cadre mix, attendance today, alerts (contracts ≤ 60 days, pending leave, onboarding stuck) |
| A-702 Employees | Directory table with status chips, filters, bulk actions | Employee no., cadre/BPS, employment type (permanent, contract, visiting, tenure track, daily wage) | Table with avatar, department, designation + BPS, type, status; filters |
| A-703 New employee | Step-by-step wizard (personal → job → pay → documents) | Personal file: CNIC, father's name, domicile, qualifications (HEC-attested), experience, bank | Step rail like walk-in admission: Personal, Job, Qualifications, Experience, Bank & pay |
| A-704 Profile | BambooHR / Trellis: header with status chips and Actions, summary tiles, tabs (Job, Pay, Time off, Documents) | Service record: appointment, contracts, leave account, pay slips, teaching load | Header + tiles (leave left, load, net pay, days in service), tabs: Overview, Job & contracts, Qualifications, Teaching, Leave, Attendance, Pay, Activity |
| A-705 Recruitment | ATS pipeline board with stage columns and candidate cards (Greenhouse-style) | Advertisement → scrutiny → test/shortlisting (if many) → selection board interview → syndicate approval → appointment letter | Vacancies list + board per vacancy: Applied → Shortlisted → Interview → Selected → Offered → Hired; interview date + panel score; Hire creates the employee |
| A-706 Onboarding | "Day N of 90", % ready, blocked items (Helyx) | Joining report, signed appointment letter, medical fitness certificate, verified (HEC-attested) credentials, character certificate | Checklist per new hire with day counter and %; three mandatory items gate account activation |
| A-707 Contracts | Register with expiry alerts | Visiting faculty engaged per semester (HEC 2026 visiting-faculty guidelines); contract faculty renewed yearly | Register, ≤ 60-day warning, renew; visiting ≤ 6 months |
| A-708 Leave | Approval shows balance and team overlap before deciding (Fuček time-off approval) | Casual ~10–15 days (not more than 5 at a time), earned/annual, sick, study; university leave rules | Requests with overlap timeline, balance, classes affected; balances grid; working days counted by the server |
| A-709 Attendance | Day strip + check-in/out list; department × day heatmap | Biometric check-in 08:00–16:00; repeated late arrivals counted against casual leave (KP: 2 lates = 1 leave) | Month register grid (employee × day) with status cells, quick marking, late count |
| A-710 Payroll | Run in steps; variance review vs last period; approval by a second person; post approved batches to the GL (ADP, Oracle) | BPS-2026 scales, house rent, medical (10 % exempt), conveyance; income tax TY2027 slabs; EOBI 1 % of minimum wage; provident fund | Run stepper Draft → Calculated → Approved → Posted, variance flags, approver ≠ calculator, absence deduction from the register |
| A-711 Appraisals | Score per criterion, overall rating | Annual confidential report / yearly performance evaluation (teaching, research, service) | Cycle → reviews scored 1–5 on Teaching, Research, Service, Conduct → approval |
| A-712 Training | Programmes with capacity and nominations | HEC/NAHE faculty development programmes | Programmes, nominations, approval, completion |
| A-713 Separations | Exit steps + clearance checklist (Umechukwu exit page) | No-demand certificate from Library, Accounts, IT; handing/taking-over report | Request → approval → office clearances (Academic, Finance, IT, Library, HR) → settlement → completion |
| A-714 HR setup | — | Cadre table with BPS, teaching load by cadre | Designations (BPS, category, max teaching credit hours), leave types, pay scales |

**Design references (Dribbble, `docs/design-reference/hr/`).** 01 ProHR dashboard (KPI tiles with attendance split bar), 02 People directory (status chips, filters), 03 Trellis employee profile (header, tiles, tabs, right rail), 04 Hiring pipeline board, 05 Helyx onboarding "Day N, % ready", 06 Fuček time-off approval with team overlap, 07 Onboardly attendance day strip, 08 Taktiva attendance heatmap and score rings, 09 WeCraft payroll run steps, 10 Exit & offboarding steps + clearance list. Only the patterns are used. Colours, type and components stay ours (docs/10).

**Two options per open decision (lower-risk pick in bold).**

| Decision | Option A | Option B | Chosen |
|---|---|---|---|
| Existing HR code (migrations 0029–0034) | Rewrite the HR schema | **Keep the schema and endpoints (teacher portal + Finance use them); add migration 0042 and split the services by sub-part** | B |
| Holidays | New HR holiday table | **Read Academic calendar events with category `holiday`** (one source) | B |
| Job requisition approval | Separate requisition → approval chain | **Vacancy is the requisition: draft → published by `hr.recruitment.publish`; hires capped at its positions** | B |
| Late arrivals | Deduct leave automatically | **Count and flag lates per month in the register; the deduction is a policy decision left to HR** | B |
| Payroll posting while Finance is not signed off | Wait | **Keep the existing draft journal (Finance stand-in), posted only from an approved run** | B |
| Interview panels (Admissions) | Keep staff users | **Active employees with a portal account (stored ids stay user ids)** | B — no data migration |

**Rules (enforced in the API, covered by `tests/hr-rules.test.js`).**

| # | Rule |
|---|---|
| HR1 | Employee numbers are generated: `EMP-<joining year>-<0001>` and are never reused. |
| HR2 | CNIC (`12345-1234567-1`) is required, stored encrypted (AES-256-GCM) with a hash, unique across employees (409 `DUPLICATE_CNIC`), and shown masked (`35202-*******-1`). |
| HR3 | Department must be an active Academic department and designation an active designation; **is_faculty follows the designation category** (`teaching`). Reporting-to must be another active employee. |
| HR4 | A new employee starts `onboarding` with the joining checklist. **Activation (portal account) requires the joining report, signed appointment letter and medical fitness tasks completed**; it then sets `active`. |
| HR5 | Leave balances open automatically per year; a joiner's entitlement is prorated by remaining months (rounded to 0.5). |
| HR6 | Leave days are **counted by the server**: working days from–to, excluding Saturdays, Sundays and Academic calendar holidays. A request with 0 working days is refused. |
| HR7 | No overlap with the employee's own submitted/approved leave (409); days ≤ available balance (409); casual leave at most 5 working days per request. |
| HR8 | Reviewing a faculty member's leave shows the **class sections that meet on those days** (Academic timetable) and colleagues of the department already on leave. Rejection needs a note. |
| HR9 | Approval deducts the balance and writes `on_leave` register rows for the working days; cancelling an approved request (before it starts) restores both. |
| HR10 | Attendance can be marked only on working days between joining and separation, never `present` on an approved-leave day. Check-in after 09:15 is `late`; lates per month are counted in the register. |
| HR11 | Payroll includes active / on-leave employees with a salary structure; **joiners are prorated** by days from joining; **absent days without approved leave** deduct (gross ÷ days in month) each. |
| HR12 | One payroll run per month. Calculate is allowed in `draft` and `calculated` (recalculate); **the approver must be a different user from the one who calculated** (409); only approved runs post to Finance. |
| HR13 | Run review flags payslips whose net changed > 10 % against the previous month. |
| HR14 | **Teaching load:** an instructor's credit hours in a term may not exceed the designation's maximum (teaching load rule); Academic refuses the assignment (409) with the current load. |
| HR15 | **Head of department / dean** is appointed from HR: the employee must be active faculty of that department (dean: of a department in that faculty). Academic shows the appointed name. |
| HR16 | Recruitment stages move forward only (Applied → Shortlisted → Interview → Selected → Offered → Hired); Reject from any stage before Hired. Interview needs a date; Selected needs a panel score (0–10); Offered needs salary + joining date; **Hire creates the employee (onboarding)** and is capped at the vacancy's positions, after which the vacancy closes. |
| HR17 | One active contract per employee; fixed-term and visiting contracts need an end date; **visiting contracts ≤ 6 months**; contracts ending within 60 days are flagged. |
| HR18 | Appraisal: one per employee per open cycle; reviewer ≠ employee; scores 1–5 for Teaching, Research, Service, Conduct; overall = average. While the cycle is open a teacher writes a **self-assessment** in the portal (what was achieved, plans, support needed); the reviewer sees it while scoring. The teacher sees the review only after it is approved. *Close cycle* is refused while a review waits for approval. |
| HR19 | Separation completes only when every office clearance (Academic, Finance, IT, Library, HR) is cleared **and** the employee has no current class sections, no batch advisorship, no head-of-department post and no active loan. Completion suspends the portal account and revokes sessions. |
| HR20 | Final settlement = unpaid salary days to the last working day + earned-leave encashment (balance × basic ÷ 30) − outstanding loans; shown before completion. |
| HR21 | **Salary parts:** the standard package gives the parts of HR11; more parts (allowance or deduction, fixed or percent of basic) are added in Pay setup and given to one person from a date, until a date or open-ended, never twice in the same time. Applying a package again leaves these extra parts as they are. A part is taken out of use only when nobody gets it; standard parts always stay. |
| HR22 | **Offer link.** For an application in *Offered* the office makes a private link with a reply-by date (default 7 days). The link is shown once; a new link closes the old one. The candidate accepts, or declines with a reason, until the reply-by date (Pakistan date). Accept leaves the application in *Offered* and marks it accepted, so the office can Hire. Decline moves the application to *Rejected* with the reason. The answer cannot be changed. The person who made the link gets a notification. |

**Links to other modules.**
- **Academic.** Departments and holidays come from Academic. Instructors and batch advisors are HR employees, with the teaching load checked (HR14). Heads and deans are appointed from HR (HR15). Leave review shows affected sections (HR8). Separation is blocked by current sections and advisorships (HR19).
- **Admissions.** Interview panels are active employees with a portal account.
- **Teacher portal.** Activation creates the teacher account; faculty request leave there.
- **Finance (not signed off).** Payroll posts a draft journal as a stand-in.

**Pages (rebuilt in the v3 design system).**

**A-701 HR dashboard** · KPI row (Headcount with faculty/staff split, Present today with present/late/absent/leave bar, On leave today, Open vacancies, Payroll this month) · Headcount by department (bars) · Faculty by cadre · Alerts list (contracts ending ≤ 60 days, leave awaiting review, onboarding items open > 7 days) · Upcoming joiners.
**A-702 Employees** · LIST · search + filters (department, designation, type, status, faculty) · cols: Employee (avatar initials, name, employee no.) · Department · Designation (BPS under it) · Type · Joined · Sign-in · Status · row → profile · header action New employee.
**A-703 New employee** · step rail (sticky, N of 5 complete): Personal (full name*, father's name*, CNIC*, date of birth*, gender*, marital status, phone*, email*, address) · Job (department*, designation*, employment type*, joining date*, reporting to, office room) · Qualifications (repeat: degree*, institution*, year, result, HEC attested) · Experience (repeat: employer*, title*, from, to) · Bank & pay (bank, IBAN, pay scale + stage → basic preview). Ctrl+S saves. On save → profile.
**A-704 Employee profile** · header (avatar, name, designation · department, chips: status, type, faculty; actions: Activate account, Appoint as head, Change status, Start separation) · tiles (Days in service, Leave available, Teaching load x / max, Last net pay) · tabs: Overview (job details list + personal list + reporting line) · Contracts · Qualifications & experience · Teaching (sections this term from Academic, credit hours vs max, advised batch sections) · Leave (balances + requests) · Attendance (this month strip) · Pay (structure lines, payslips) · Activity (audit).
**A-705 Recruitment** · Vacancies table (title, department, positions filled/total, closes, applicants, status, publish/close) · select a vacancy → **pipeline board** (6 stage columns + Rejected count) · candidate drawer: contact, qualification, experience, CV link, stage actions with required inputs (HR16), Hire.
**A-706 Onboarding** · cards per new hire: Day N since joining, % complete bar, mandatory items flagged; drawer: checklist with complete/skip + note; Activate account when the gate opens (HR4).
**A-707 Contracts** · LIST with status and "ends in N days" warnings · New contract · Renew (new contract from the old end date).
**A-708 Leave** · tabs: Requests (filters; review drawer with balance, working days, overlap timeline of department colleagues, affected sections, approve / reject with note) · Balances (employee × leave type grid for the year) · New request on behalf (office entry).
**A-709 Attendance** · month register GRID (employee × day; cells P / L / A / Lv, weekends and holidays shaded, late count column) · click a cell → mark day (status, check-in/out, note) · Mark all present for a day.
**A-710 Payroll** · Runs list (month, employees, gross, deductions, tax, net, status) · run detail stepper Draft → Calculated → Approved → Posted with payslip table (variance chip), payslip drawer with lines · Setup (A-710b): pay scales (BPS-2026: min, increment, max), salary components, salary structure per employee (Apply BPS package), tax slabs TY2027, loans.
**A-711 Appraisals** · cycles; reviews table with four criterion scores and overall; new review drawer; approve.
**A-712 Training** · programmes (capacity used), nominations with approve / reject / complete.
**A-713 Separations** · list; detail: steps (Requested → Approved → Clearing → Cleared → Completed), impact (sections, advisorships, head post, loans), clearance list, settlement preview, complete.
**A-710b Pay setup** (`/admin/hr/payroll/setup`, opened from Payroll and HR setup, not a tab) · tabs: BPS-2026 pay scales · employee pay package (scale, stage, allowances; the previous package ends the day before; **parts** opens what the person gets, with add and end, HR21) · salary parts (add, edit) · TY2027 tax slabs · staff loans.
**Routes (v3.0)** · `/admin/hr/employees/:id/edit` reuses A-703 · `/admin/hr/payroll/runs/:runId` is the A-710 run detail · `/admin/hr/separations/:id` is the A-713 detail · `?employeeId=` on Separations pre-fills the start dialog. The HR tabs are Overview · People (Employees, Onboarding, Contracts, Separations) · Recruitment · Time & leave · Payroll · Development (Appraisals, Training) · HR setup; New employee and Pay setup are reached by buttons.
**A-714 HR setup** · Designations (code, title, category, BPS, minimum qualification, max teaching credit hours) · Leave types (code, name, days/year, carry forward).

**Data-entry rehearsal (the manager demo).**
1. HR setup → check Lecturer BPS-18, max 15 cr; Assistant Professor BPS-19, 12 cr.
2. Recruitment → publish "Lecturer, Computer Science (2 posts)" → a candidate applies on the public careers page → Shortlist → Interview (date) → Selected (panel 8.2) → Offered (salary, joining 1 Jan 2027) → **Hire**.
3. Onboarding → tick joining report, appointment letter and medical → **Activate account** (teacher portal login appears).
4. Academic → Class sections → assign the new lecturer; assigning beyond 15 credit hours is refused (HR14).
5. Leave → the lecturer applies for 3 days casual; the review drawer shows the two sections that meet those days → approve; balance drops; register shows Lv.
6. Attendance → mark the month; one unapproved absence.
7. Payroll → create run for the month → Calculate (prorated joiner, absence deduction) → approve as a second user → post.
8. Profile → Appoint as head of department → Academic Departments shows the new head.
9. Separation of a different employee → blocked by sections → reassign in Academic → clear offices → settlement → complete.

**Sources.** HEC faculty appointment criteria (hec.gov.pk); HEC Guidelines for Engagement of Visiting Faculty 2026; BPS-2026 pay scale chart (qaaf.com.pk, effective 1 Jul 2026); FBR salaried slabs TY2027 (paktaxcalculator.pk, taxpakistan.pk); EOBI contribution 1 % / 5 % of minimum wage (Vialto); LUMS staff attendance policy 2024; KP 2-lates rule (Express Tribune 2026); HITEC and LUMS leave policies; Revised Leave Rules 1980 (Finance Division); LUMS faculty joining checklist; MUST service statutes (medical fitness); IUB employee clearance form 2025; Workday academic appointments (Penn, Clemson); Workday / Personio / Rippling HR dashboard guidance; ADP payroll reconciliation; Oracle JD Edwards payroll journal posting; NAHE NFDP.

## 12. Library / Hostel / Transport

### 12.1 Library model, pages and rules (v3.9, 2026-12-23)

| Rule | |
|---|---|
| LB1 | A copy has one open loan. A second desk that lends it at the same moment is refused. |
| LB2 | Every active student and employee is a reader; nobody registers. The limits (`library.policies`): students 4 books for 14 days, employees 10 for 30. Lending stops with an overdue book, unpaid library fines above Rs 500, or at the limit. |
| LB3 | A book is lent by its accession number or barcode, and returned without choosing the reader. |
| LB4 | A loan is renewed at most twice, never when it is overdue or another reader waits. |
| LB5 | A late return costs a student Rs 20 a day; a lost or damaged copy costs its price. Both go to Finance as a fine. |
| LB6 | A returned copy is kept three days for the first waiting reader, then passes on. This is worked out when the list is read; no timer runs. |
| LB7 | A title that was ever lent is never deleted. Accession numbers are one series. |
| LB8 | The library office can clear a student only without open loans and unpaid library fines. |
| LB9 | "Fill from ISBN" asks the free public catalogue Open Library. Only the number is sent. A record without an author is refused, nothing is saved by itself, and the form also works without the service. |
| LB10 | A label holds the call number, the accession number and the barcode (Code 128), 24 on an A4 sheet (70 × 37 mm). |

**Pages built:** A-801 catalogue `/admin/library` and title page (copies, history) · A-802 desk `/admin/library/circulation` with Desk, Loans, Reservations, Limits. A-803 is part of A-802. Labels print from the title page: `/print/library-labels/:titleId[?copy=ID]`.

### 12.2 Hostel model, pages and rules (v4.0, 2026-12-23)

A hostel is a building of type *hostel*; its rooms are the campus rooms of type *hostel room*.

| Rule | |
|---|---|
| HS1 | A student gets a bed only in a hostel for their gender. Without a gender in the profile no bed is offered. |
| HS2 | One bed has one student, one student has one bed, also when two people save at the same moment. |
| HS3 | Beds follow the places of the room. "Add beds" adds only the missing ones. A bed in use cannot be closed. |
| HS4 | A move ends the stay and starts a new one with a reason, so the history stays. |
| HS5 | One open application for each student. Giving a bed accepts it; refusing needs a reason that the student sees. |
| HS6 | A term is billed once for each resident, by room size (`hostel_charges`), as an invoice with a voucher. Bills already issued do not change with the charges. |
| HS7 | An incident names a real student or none, and closes with what was done. |
| HS8 | The hostel office can clear a student only after they have left the bed and paid their hostel bills. |
| HS9 | A warden given for one hostel works only there (RS11). |

**Pages built:** A-811 hostels `/admin/hostel` → bed map by floor with charges and incidents · A-812 `/admin/hostel/applications` with Applications and Residents (move, end stay, bill a term).

### 12.3 Transport model, pages and rules (v4.0, 2026-12-23)

| Rule | |
|---|---|
| TP1 | Stops are in the order of travel, each later than the one before. The campus is not listed. |
| TP2 | A vehicle serves one route. |
| TP3 | The seats of a route are the seats of its vehicles in use. A change that leaves fewer seats than riders is refused. |
| TP4 | A request is accepted only while a seat is free; the last seat goes to one student. |
| TP5 | A student may change the stop at any time and the route once in a term. |
| TP6 | A term is billed once for each rider, at the fare of the route. |
| TP7 | A route or stop that riders use is not stopped or removed. |
| TP8 | The transport office can clear a student only without a seat and unpaid transport bills. |
| TP9 | A stop may have a place: two numbers, or a pasted Google Maps link. The map is our own drawing (stops, straight lines, campus from Settings); no map service is loaded. A stop without a place is left out of it. |

**Pages built:** A-821 `/admin/transport` with Routes, Vehicles (fitness date turns amber 30 days before) and Riders, and the map of the routes (also on the student and the public transport page). **Not built:** live position of the bus (needs a GPS device in each bus).

## 13. Website, Communication, Reports

### 13.0 Website model, pages and rules (v3.7, 2026-12-23)

| Rule | |
|---|---|
| WB1 | An address (`slug`) is unique. Once a post has been online its address stays. Page addresses never change. |
| WB2 | Without `content.posts.publish` a person saves drafts only, and cannot change a post that is online. A later time makes a post *scheduled*; the public API shows it from that moment. |
| WB3 | Editors write plain text with a few marks (`##`, `-`, `1.`, `>`, `**bold**`, `*italic*`, links, photos). The server escapes everything and builds the HTML (`richText.js`), so no typed or pasted HTML or script reaches the website. |
| WB4 | A page has a **draft** and the **online** content. Saving changes the draft; publishing replaces the online page and keeps the version. An earlier version goes back into the draft, never straight online. |
| WB5 | An event has a start, a place, and an end after its start. Times are Pakistan time. |
| WB6 | Banners, questions, leadership and quotes are ordered lists and change at once. A banner button needs a text and a page of this website. Five due banners show at most. |
| WB7 | Photos are checked by their bytes (JPG, PNG, WEBP, 4 MB), stored once, and cannot be deleted while a page, post, banner, person or building uses them. |
| WB8 | A contact message goes new → read → answered → archived, with a note for colleagues. Only an archived message can be deleted. |

**Pages built:** A-901 list and builder (8 block types, live preview at computer and phone width in an iframe, search result preview, earlier versions) · A-902 list and editor · A-903 banners, questions, leadership, quotes, photos · A-904 inbox. New pages open at `/pages/<address>`; the nine pages in the website menu (`FIXED_PAGES`) keep their address and are never deleted or taken offline. **Not built:** posts for students or staff only, sending the reply from the system (it opens the mail program). The text below is the original plan; this section wins.

### 13.1 Announcements model, pages and rules (v4.1, 2026-12-23)

| Rule | |
|---|---|
| AN1 | An announcement is for everyone, students, teachers or all employees, and can be narrowed to a department; for students also to a programme or a batch. Only these people receive it from the API. |
| AN2 | It starts at once or at a later time and may have an end. The state is worked out from the times; no timer runs. |
| AN3 | After publishing only the words change, and readers see that it was corrected. The people never change. Only a draft can be deleted. |
| AN4 | A person is counted once as a reader, and only for what they can see. |
| AN5 | It is never published to nobody; the number of people is shown before publishing. |
| AN6 | Withdrawing needs a reason, takes it away from everyone at once, and is final. |

**Pages built:** A-911 `/admin/comms/announcements` · A-003 `/admin/notifications` and the bell in the top bar · student *Notices → University* · teacher *Announcements*. Admins need no permission to read what is for them. **Not built:** A-912 and sending by email (the project has no mail service yet).

**A-901 Pages** · LIST · page builder: ordered blocks (Hero, Rich text, Image+text, Cards, FAQ, CTA) with live preview pane (desktop/mobile toggle) · SEO fields · Publish.
**A-902 News & events** · LIST (type filter) · form: type*, title*, slug (auto), excerpt, cover*, body (rich text), event start/end, venue room, audience, publish at.
**A-903 Banners / FAQs / Leadership / Media library** · LIST + Drawer forms.
**A-904 Contact messages** `/admin/website/messages` · LIST · `content.contact-messages.view` · Cols: Received · Name · Email · Subject · Status (new/read/replied/archived) · Drawer shows the message, internal note and status actions.
**A-911 Announcements** · form: title*, body*, audience builder (roles, programmes, batches, departments — shows recipient count), channels (in-app, email), schedule → Send.
### 13.2 Support tickets (v5.9, 2026-12-28)

| Rule | Text |
|---|---|
| TK1 | A student writes a ticket about one subject. Each subject belongs to one office, found by a permission: fees `finance.invoices.view`, records `students.students.view`, exams `exams.schedule.view`, library `library.circulation.view`, hostel `hostel.applications.view`, transport `transport.routes.view`, portal and IT `access.users.view`. |
| TK2 | Staff see and answer only the subjects of their offices. Another ticket does not exist for them (404). Nobody answers their own ticket. |
| TK3 | `open` waits for the office, `answered` waits for the student, `closed` is finished. A new message of the student opens the ticket again. |
| TK4 | The first answer takes the ticket. An internal note is for colleagues and never reaches the student. |
| TK5 | A ticket can be taken, given to another office (then nobody has it), closed and opened again. |
| TK6 | At most five open tickets for one student. One file (PDF or image) for each message, private, only for the two sides. |

**A-913 Support tickets** `/admin/comms/tickets` · inbox: list left (search, office, open / answered / closed, only mine), conversation right with answer, internal note, file, *Answer and close*, take, move, close. The address keeps the open ticket (`?open=`). Student side: S-16.

### 13.3 Notifications (v5.9, 2026-12-28)

| Rule | Text |
|---|---|
| NT1 | A notification is one line for one person in one portal, written by the module that did the work, in the same transaction. A person without a login gets none. |
| NT2 | Written for: a letter issued or rejected, a ticket answered or closed, a ticket message to the staff member who has it, a status request or transfer decided, a hold placed, clearance complete, a course change decided, class leave decided, a fee voucher, a payment verified or refused, a scholarship decided, marks and results published, the date sheet published, a hostel bed given or refused, a bus seat decided, a reserved book ready, an employee's leave decided. |
| NT3 | The bell counts unread notifications and announcements together. Opening a notification marks it as read and goes to its page. They are shown for 60 days. |

**A-912 Email outbox** · not built and not in the menu: the system sends no email yet. When a mail service is added: LIST (to, template, status, attempts, error) · retry.
**A-921 Reports** `/admin/reports` and `/admin/reports/:key` · `reports.catalogue.view` · **built (v5.0).** The first page lists the reports by module; a report opens on its own page with its filters in the URL, one chart, the table with totals, and Excel, CSV and Print.

| Rule | |
|---|---|
| RP1 | A report is listed and opened only when the person also holds the view permission of its module for the whole university. A role that is limited to a department or faculty gets no reports. |
| RP2 | Reports only read. Every number comes from the same tables and the same rules as the module (attendance as RG13, billing without cancelled invoices, money received only from verified payments). |
| RP3 | A report without a chosen term uses the current one: the term in teaching or exams, otherwise the latest that is not planned. Dates default to the last 30 days. |
| RP4 | At most 2,000 rows are shown; the page says when there are more. Excel and CSV carry up to 10,000 rows, need `reports.catalogue.export` and are written to the audit log. |

Reports: programme strength, student register, teaching load, seats in sections, attendance by course, courses with short attendance, CGPA of students, grades given, applications by programme, inquiries by source, fees by programme, daily collections, employees by department, leave taken, payroll by department, room use, maintenance by building, borrowed books, hostel beds, transport seats. *My exports* and exports made in the background are not needed at this size and are not built.

## 14. Settings & Access Control

**A-951 Institution** (FORM-PAGE: name, short name, motto, logo, address, contact, HEC code, established, timezone, currency).
**A-952 Number sequences** · LIST (code, pattern, next value, preview) · edit pattern with token help (`{YY}`, `{YYYY}`, `{PROG}`, `{DEPT}`, `{SEQ:n}`).
**A-953 Email templates / Document templates** · LIST → editor (rich text with variable picker, preview with sample data).
**A-954 System settings** · grouped key/value forms per module (registration, attendance thresholds, late fee rules, library loan policy, session timeouts).

### 14.1 Settings model, pages and rules (v3.8, 2026-12-23)

| Rule | |
|---|---|
| ST1 | Each part (institution, facts, documents, rules) is saved on its own with a version, so two people do not overwrite each other. Only what changed is written to the audit log. |
| ST2 | Limits that contradict each other are refused, for example a pass mark above the total. |
| ST3 | Changing an academic rule needs a reason. Results already published do not change. |
| ST4 | The formats of numbers are fixed in code. The page shows the format and the last number used. |
| ST5 | The texts and signatures of transcripts, exam slips and ID cards come from Settings. |

**Pages built:** Institution, Numbers, Documents, Academic rules. **Not built:** email templates (no mail service). Session times stay in the server configuration.

### 14.0 Security model, pages and rules (v3.5, 2026-12-23)

Access has three layers: **account** (can sign in) → **role** (a named set of permission codes, optionally with dates) → **permission** (`module.resource.action`, declared in code). Teacher and student portals need no role; the employee and student records open them.

| Rule | |
|---|---|
| SE1 | A new account gets a one-time password made by the server. It is shown once, never stored or logged in readable form, and must be changed at the first sign-in. |
| SE2 | Nobody gives more access than they hold, and nobody edits, resets, disables or signs out an account that holds more than they do. Only a Super Admin gives Super Admin. |
| SE3 | Nobody changes their own roles, disables or resets themselves. One active Super Admin without an end date always remains. |
| SE4 | A reset makes a new one-time password and ends every session of that account. |
| SE5 | Disabling needs a reason and ends every session at once. |
| SE6 | System roles are read-only: they are rewritten from code by every `npm run migrate`. To change one, copy it to a custom role. |
| SE7 | In a custom role every action includes "See" of the same record. A person adds or removes only permissions they hold, and never edits a role they hold themselves (except a Super Admin). |
| SE8 | A role in use cannot be deleted. A role outside its dates, or disabled, gives nothing. |
| SE9 | Sessions past the idle limit are not listed as live. Your own session ends with Sign out. |
| SE10 | Two-step sign-in: after the password the 6 digits of an authenticator app (RFC 6238). A code works once; five wrong codes lock the account like wrong passwords. Everyone switches it on for themselves (profile, or "Change password" menu in the student and teacher portals). |
| SE11 | Switching it on needs the password and one correct code, ends the other sessions and shows 8 spare codes once. A spare code works once in place of the app. The key is stored encrypted, the spare codes only as a hash. |
| SE12 | For a lost phone the IT office switches it off on the user page (`access.users.manage`, rule SE2). A password reset does not switch it off. |
| SE10 | The audit log is read-only. Passwords, tokens, CNIC and account numbers are masked in the page and the export; every export is itself logged; cells that look like formulas are written as text. |

**Role scope (v4.2, 2026-12-23).** A role can reach the whole university or one part of it. PeopleSoft and Workday tie a role to an organization in the same way, and OWASP asks for "closed unless allowed". The other option was to read the HOD from HR and check approvals only; it left every list open, so it was not chosen.

| Rule | |
|---|---|
| RS1 | **Head of Department** is always given for a department and **Dean** for a faculty. Without one the role opens nothing. All other roles are university-wide. One person may head two departments: one row each. |
| RS2 | A faculty scope covers every department of that faculty, also one added later. |
| RS3 | A scope limits only the permissions of its own role. With two roles a person has the sum of both. |
| RS4 | **Closed unless allowed.** A route that does not apply the scope itself answers 403 to a scoped role, and its page is not in the menu. |
| RS5 | Limited to the scope: students, batches, course offerings, class sections, workload, results, grade changes, leave, approval of curricula. Open to read for all: faculties, departments, programmes, courses, curricula, policies, terms, calendar, timetable. |
| RS6 | A student or batch belongs to the department of its programme, an offering, section, result or grade change to the department of the **course**, a leave request to the department of the employee. |
| RS7 | A record outside the scope answers 404, also when its link is opened directly. |
| RS8 | The first approval of a result or grade change is made by the HOD of the course's department, not by the Controller. Nobody approves a result they submitted or a section they teach, and nobody decides their own leave. The **Dean** makes the first approval only when no HOD of that department can (none in office, or the HOD taught or submitted it). The Controller can still return or reject. |
| RS9 | Only a person who holds a permission for the whole university can give it, so nobody gives a wider scope than their own. |
| RS10 | The Dean role no longer opens finance, payroll, salaries, loans, contracts or the access module. |
| RS11 | A **Hostel Warden** is given for all hostels or for one. For one hostel: its beds, residents and incidents, and the applications that ask for it or for any hostel. Everything of another hostel answers 404. Charges, term bills, clearance and tickets stay with a warden of all hostels. |

**Form "Change roles":** Role · Department (HOD, required, filled from the HR appointment) or Faculty (Dean, required, filled from the HR appointment) · From · Until (acting HOD).
**Rehearsal:** 1 Dr. Usman Tariq → HOD of CS. 2 Dr. Zainab Ali → HOD of MATH. 3 Prof. Dr. Saima Qureshi → Dean of FEC. 4 Usman sees only CS students and results. 5 A MATH course result is submitted: Zainab sees it, Usman does not, and its link gives him 404. 6 Zainab approves, the Controller approves and publishes. 7 Saima sees the departments of FEC and no Finance in the menu.
**Upgrade:** migration 0056 gives existing HOD and Dean roles the scope of the HR appointment. A role without an appointment stays closed, `npm run migrate` prints how many, and the user page asks for the department.
**Not built:** facilities managers limited to a building, scope on custom roles.

**A-961 Users** · LIST with account-type tabs and counts, state and role filters → **user page**: roles with dates, live sessions, recent activity, details, sign-in attempts · New user, Edit, Change roles, Reset password, Disable / Enable, Unlock, End sessions.
**A-962 Roles** · custom and system roles, each with a strip of 17 bars (share of every module it opens) and its people → **role page**: modules on the left with given/total, the chosen module as record × See/Add/Edit/Delete/Export + Other; search across modules; changed cells are ringed while editing · Copy, Edit, Delete.
**A-963 Permissions** · "who can do this?": search in plain words, filter by module and role, each code with its roles.
**A-964 Sessions** · live sessions by portal, device, IP, last active; refreshed each minute · End.
**A-965 Audit log** · 30-day bars that filter by day, sentences ("Tariq Mahmood published section result 22"), person / action / record / date filters → side panel: field-by-field before → after, device, history of the record, entries saved together · CSV.

---

## 15. User manual (`manual.*`)

Sidebar section **Help → User manual**. Five chapters, each with its own way of showing the system and **its own PDF** (docs/10 §11). Every module has one flat drawing that stands for it on all pages and in all PDFs. Written content comes from the API (backend docs/03 §5.6); every example is fictional. The page state is in the URL.

| Id | Route and permission | Page | PDF |
|---|---|---|---|
| A-981 | `/admin/manual/software-features`<br>`manual.software-features.view` | **The catalogue.** All functions by module with what each does and its real buttons. The screen of the row under the pointer stands beside the list, with **Read the guide** and **Show me**. Search, module filter (`?module=`), open and close all, Excel. | A4 upright: an index of the modules, then a table for each module. Follows the search and the filter. |
| A-982 | `/admin/manual/system-flow`<br>`manual.system-flow.view` | **The map.** 12 modules as cards; an arrow says what one gives to the next. Pointing at a card lights its own arrows. Four journeys (`?story=`) are walked step by step. Settings and Security & access stand below because they serve every module. A card opens A-983. | A4 wide: the whole map, a page for each journey, and the list of what moves where. |
| A-983 | `/admin/manual/modules-flows`<br>`manual.modules-flows.view` | **The flow of one function** in four columns: Prepare, Take action, Review, Continue. What is needed and what comes next are real links to other flows; the dashed line is the way back. Open page, Guide, Show me. `?module=&feature=`. | A4 wide: one sheet for each function. Choice of this function, this module or all, with a linked list in front. |
| A-984 | `/admin/manual/system-features-details`<br>`manual.system-features-details.view` | **The illustrated guide.** A cover, then a reader: contents at the left, one function at the right in four parts: Screen, Controls, Workflow, Practice. `?feature=&part=`. | A4 wide: cover, contents with page links, four pages for each function with links between the parts. Choice of all, one module or one function. |
| A-985 | `/admin/manual/database`<br>`manual.database.view` | **Every table on one sheet**, a field for each module, drawn from the structure of the real database, never its rows. A chosen table (`?table=`) lights its links; the panel says what it points to, who uses it and its columns. Keys or all columns, search, small map, zoom, tables can be moved and put back. `?module=`. Excel lists every column. | A3 wide: who is joined to whom, then for each module its diagram and all its columns. Choice of all or one module. |
| A-986 | `/admin/manual/production-flow`<br>`manual.production-flow.view` | **The production flow diagram**, not in the menu. 6 offices as lanes, 4 phases, 23 numbered steps from the first setup to the degree; dashed lines go back or out. `?phase=`, `?step=`. **Play** follows one example student. | None; the browser prints it. |

**PDF** writes the file in the browser from the same content, shows the progress on the button, then opens it on the page with **Download**; the viewer can print it.

**Present** opens the manual full screen for showing it to other people: the scene alone, with the chapters in a bar below. Page Down and Page Up change the chapter, Esc ends it.

On phones the drawings start enlarged and are dragged; the panels stand below them.

**Show me** (`?form=`, needs `manual.modules-flows.view`): a drawing of the screen fills itself in. A pointer visits every field of the example, presses the button, and the new row appears in the list. Play, pause, previous, next and restart; beside it Steps, Rules and Fields; **Real screen** shows the picture; **Open live screen** if permitted. Under `prefers-reduced-motion` it does not start by itself. Nothing in it can be edited or saved.

**Pictures of screens** are taken from the demo database at 1366 px, content area only, and live with the content in the backend (`modules/manual/screens/<feature id>.webp`). A screen that is empty in the demo data has no picture: its drawing with the sample rows is shown. Take a new picture when a screen changes.

Printing the page itself (production flow, an open Show me) is A4 portrait with the sidebar, top bar and controls hidden.
