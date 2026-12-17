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

**A-110 Assets** `/admin/campus/assets` · LIST · Cols: Asset tag · Name · Category · Location (room) · Custodian · Purchase date · Cost · Warranty · Status · Actions: Add, Move (dialog: to room, reason), Dispose, Print tag (barcode). Setup: Asset categories (Drawer CRUD), Features (Drawer CRUD).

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
| S1 | Offerings are added or generated only while the term is planned or in registration | API 409 |
| S2 | A batch's semester in a term = regular terms from its intake up to that term (override optional) | Generate wizard shows it per batch |
| S3 | Generation can create one class section per batch section (its seats, default grading scheme) | Wizard option, on by default |
| S4 | A batch offering teaches a course of that batch's scheme; other courses are open offerings | API 422 |
| S5 | One offering per course per batch (or open) per term | API 422 |
| S6 | Offering: planned → open (needs a section; its sections become active for Registration) ⇄ closed; any → cancelled (final; refused with registered students; frees slots) | API 409; buttons per state, Cancel confirms |
| S7 | Delete only a planned offering without sections | API 409 |
| S8 | Section codes unique per offering; one class section per batch section per offering | API 422 |
| S9 | Sections are added and edited only while the term is planned, in registration or teaching | API 409 |
| S10 | Section status is not a form field; seats ≥ registered students and ≤ the smallest scheduled room | API 422 |
| S11 | Instructors are active HR faculty; the co-instructor is someone else | API 422 |
| S12 | A newly assigned instructor must be free at all the section's times | API 409 |
| S13 | Cancel a section (no registered students; frees slots); delete only a planned, empty, unscheduled one | API 409 |
| S14 | Slots go in active teaching rooms (classroom, lecture hall, seminar room, lab, computer lab); lab slots in labs; the room seats the section | API 422; room picker lists only free, fitting rooms by building |
| S15 | Slots follow the bell schedule (P1 08:00–09:20 … P6 15:30–16:50), Monday to Saturday | API 422; From/To period pickers |
| S16 | No overlap with the same section, the room, the instructor or the batch section | API 409 with the clashing course |
| S17 | Weekly contact time (HEC): 50 minutes per theory credit, 150 per lab credit — 3(3-0) needs two 80-minute periods, 4(3-1) adds a double lab period; validation lists sections below that | Validation report; "x of y h" per section |
| S18 | Publishing needs every live section scheduled; any slot change afterwards unpublishes; no changes from exams on | API 409 |
| S19 | Workload: assigned credit hours against the allowed load (12 until HR designations carry one); green ≤ 100 %, amber ≤ 110 %, red above | Workload bar |
| S20 | Unstaffed sections are counted on offerings, timetable validation, term readiness and workload | Shown everywhere |

**A-224 Course offerings** · LIST (term selector required) · Cols: Course · Title · Department · For batch · Sections (count + "n no instructor · n not scheduled") · Seats (enrolled/max) · Status · Actions by state: Open (disabled without a section) · Close · Cancel (confirm) · Delete (planned, no sections) · **Generate from curricula** (v2.8, FORM-PAGE): batches (code · programme · intake), Semester (empty = automatic per batch), "Also create class sections" (on) → Preview (each batch's semester, new / existing / inactive counts, elective options tagged) → "Create n offerings and their sections" · Add offering.

**A-225 Class sections** · LIST · Cols: Offering course · Section · Batch section · Instructor (avatar) · Seats bar (enrolled/max) · Schedule (e.g. "Mon/Wed 09:00 · ENG-1-104") · Status · Filters: term, department, instructor, unassigned only, no room · Form (Drawer): Offering*, Code*, Batch section, Max seats* (≤ room capacity warning), Instructor (AsyncSelect with current load "9/12 cr hrs"), Co-instructor, Grading scheme, Delivery.

**A-227 Faculty workload** `/admin/academic/workload` · LIST (term selector) · `academic.class-sections.view` · Cols: Instructor (avatar) · Department · Designation · Sections · Assigned credit hrs · Allowed load · Load bar (green ≤ 100 %, amber 100–110 %, red > 110 %) · Filters: department, overloaded, underloaded · Row drill-down: the instructor's sections and timetable · Header KPI: unstaffed sections.

**A-226 Timetable** `/admin/academic/timetable` · CALENDAR · View switch: **By batch section / By room / By instructor / By department** · Grid = Monday–Saturday × bell-schedule periods (rows "P1 08:00–09:20") · Place section (FORM-PAGE, v2.8): section (still short of weekly hours; seats and hours shown), day, slot type, From/To period, **Room = only free teaching rooms that seat it, by building** · cards: course · section, times, room, batch · Validate all (unscheduled, under-scheduled hours, unstaffed) · Publish timetable (unpublished again by any later change). Drag-to-place and PDF export are later.

## 6. Registration (`registration.*`)

**A-241 Registration windows** · LIST · Cols: Term · Type · Opens · Closes · Applies to · Status (upcoming/open/closed) · Form (Drawer): Term*, Type*, Opens*, Closes*, Programmes/batches (multi).
**A-242 Enrollments** · LIST · Cols: Student (avatar, reg no) · Course · Section · Type · Status · Registered at · Filters: term, programme, batch, section, status · Actions: **Bulk register batch** (Wizard: batch section → semester courses → preview seat checks → register), Register student (Drawer: student, sections with checks), Drop.
**A-243 Add/drop requests** · LIST · Cols: Student · Action · Course/section · Advisor decision · Status · Submitted · row Approve/Reject.
**A-244 Attendance overview** · LIST by section: Cols: Section · Instructor · Sessions held · Avg attendance % · Students below threshold (danger count) · Last marked · drill-down to section attendance GRID (read-only, export).

## 7. Admissions (`admissions.*`)

**A-301 Admissions dashboard** · DASHBOARD · cycle selector · KPIs: Applications, Submitted, Fee paid, Eligible, Offers, Enrolled, Seats filled % · Funnel chart · applications by programme (bar) · daily submissions (line) · pending scrutiny queue.
**A-302 Cycles & seats** · LIST of cycles · Cycle form (FORM-PAGE): Code*, Name*, Intake term*, Opens*, Closes*, Application fee* · **Programmes & seats GRID**: programme, total seats, quota split (per quota type), requires test, requires interview, eligibility rule set, merit formula · Actions: Open, Close, Archive.
**A-303 Setup** tabs: Quota types · Eligibility rule sets (rules GRID: level, min %, required subjects, min test) · Merit formulas (weights sliders that must total 100 + tie-breakers order) · Document types (code, name, mandatory, accepted types).
**A-304 Applications** · LIST + BOARD toggle (by status) · Cols: Application no · Applicant (name, CNIC masked) · 1st preference · Quota · Submitted · Fee · Docs (✓ 5/6) · Status · Filters: cycle, programme, status, quota, fee paid, international, date range · bulk: Mark eligible, Request correction, Export.
**A-313 Walk-in application** (`/admin/admissions/applications/walk-in`, `admissions.applications.create`, v2.1) · FULL-PAGE FORM · the admissions office records an in-person application for the open cycle with the **same sections as the online form** (Applicant · Guardian · Academic record · Programme preferences) plus **Admissions counter** (fee received at counter with receipt no. *or* not yet paid; office note shown on the applicant timeline). `POST /admin/admissions/applications/walk-in` → SUBMITTED application with `channel = walk_in`, `recorded_by` = the officer → opens A-305. A-304 shows a Channel column (Online / Walk-in) and a Channel filter; the header action is **Walk-in application**.
**A-305 Application detail** · DETAIL · header actions by status (Verify docs, Request correction, Mark eligible/ineligible, Schedule interview) · tabs: Personal · Academics (with computed %) · Preferences (eligibility per preference) · **Documents** (split view: list left, document viewer right, Verify/Reject with remark — public/internal toggle) · Payments · Test & interview · Merit · Offers · Timeline — milestone track (Submitted → Fee received → Scrutiny → Eligible → Offer → Enrolled) with channel and recording officer, then every event (internal notes marked). Same component as the public tracker.
**A-306 Scrutiny queue** · LIST pre-filtered `under_scrutiny`, "Next application" keyboard flow (J/K, V verify, R reject).
**A-307 Tests** · LIST of test sessions · Form: Cycle*, Name*, Date/time*, Duration*, Venue rooms (multi; shows exam capacity; creates bookings) · Detail tabs: Candidates (roll no, seat room/no, attendance) · **Allocate** (auto-assign roll numbers & seats by room) · Publish roll slips · **Marks GRID** (roll no, attended, marks; import CSV; verify) · Publish results.
**A-308 Interviews** · CALENDAR + LIST · Schedule form: Programme*, Applications (multi), Slot length*, Date*, Room or online link, Panel (employees multi) · Scoring GRID per criterion.
**A-309 Merit lists** · LIST of runs per programme/quota · **Run merit** (Wizard: programme → quota → formula preview → computed ranking table with aggregate breakdown → save draft) · Publish (confirm "visible to applicants") · Detail table: Position, Application, Aggregate, components, Decision.
**A-310 Offers** · LIST · Cols: Offer no · Applicant · Programme · Quota · Issued · Expires (countdown) · Fee status · Status · Actions: Issue offers from merit (bulk), Revoke, Extend expiry, **Confirm enrollment** (checks applicant acceptance, Finance-paid fee and verified required docs → writes a durable SIS enrollment handoff linked to programme, intake term and matching batch) · Seat ledger panel per programme (seats total/held/confirmed/available, waitlist). Student account provisioning is completed by SIS when that module is available.
**A-311 Leads** · BOARD (New → Contacted → Interested → Applied → Lost) + LIST · Form: name, email, phone, programme, source, assigned to, notes; activity log.
**A-312 Grievances** · LIST · detail with response form (public response + internal note) and resolve.

## 8. Students — SIS (`students.*`)

**A-401 Students** · LIST · KPIs: Active, On probation, On leave, Graduating this term · Cols: Reg no (mono) · Student (avatar, name) · Programme · Batch/section · Semester · CGPA · Holds (danger count) · Status · Filters: faculty, department, programme, batch, section, status, gender, hold type, CGPA range · Actions: Export, Import (link), Bulk: place hold, send announcement.
**A-402 Student 360 profile** `/admin/students/:id` · DETAIL · header: photo, name, reg no, programme, StatusBadge, holds chips; actions: Edit, Change status, Place hold, Issue ID card, Generate letter · tabs: **Overview** (personal, contact, guardians, emergency) · **Academic** (enrollments by term, results, CGPA trend chart, standing history, degree audit progress) · **Attendance** (per course %) · **Finance** (ledger: invoices, payments, balance, scholarships — read via finance) · **Documents** · **Requests** · **Discipline** · **Hostel/Transport/Library** (current services) · **Status history** · **Activity**.
**A-403 Student edit** (FORM-PAGE): Personal (name, father name, CNIC, DOB, gender, nationality, domicile, religion, blood group) · Contact (phone, personal email, addresses) · Guardians (repeatable) · Education records (repeatable) · Medical (restricted permission). Programme/batch changes only via Transfers.
**A-404 Status requests** · LIST · request types freeze/withdraw/readmit/rusticate; detail with approval chain timeline and Approve/Reject.
**A-405 Transfers** · LIST of student requests · Approve / Reject with version check and credits to carry forward. Approval updates the SIS programme and links the student to the matching Academic intake batch. Course-by-course equivalency mapping is a later workflow.
**A-406 Holds** · LIST · Cols: Student · Type · Blocks (chips) · Reason · Placed by/at · Status · Place hold (Drawer: student(s), type, blocks, reason) · Release.
**A-407 Discipline cases** · LIST · Form: Student*, Incident date*, Description*, Evidence files, Committee members → decision, penalty (warning/fine/suspension/rustication) → effects (fine, status change) on approval.
**A-408 ID cards** · LIST · print queue (select → Print preview card front/back with photo, QR) · mark lost/reissued.
**A-409 Clearance** · LIST of requests · detail shows office items with status; each office clears from here.
**A-410 Student requests** · LIST (letters/transcript copy/corrections) · process: generate document from template → mark ready.
**A-411 Imports** · WIZARD: upload CSV (template download) → column mapping → validation results (row errors) → commit → job report.

## 9. Examinations (`exams.*`)

**A-501 Exam schedule** · CALENDAR + LIST · term & exam type selector · **Generate schedule** wizard (sections → date slots avoiding batch clashes → preview) · Form: Section/offering*, Exam type*, Date/time*, Duration*.
**A-502 Seating & invigilation** · per exam session: allocate rooms (exam capacity bars) → **Generate seating** (alternating batches) → seating chart visual per room (grid of seats with reg nos) → print door lists · Invigilation roster GRID (room × session, assign employees, load balancing view).
**A-503 Result approval** · LIST of section results · Cols: Course/section · Instructor · Submitted · HOD · Controller · Status · Grade distribution sparkbar · Detail: marks breakdown table (components × students), grade distribution chart, anomalies (missing marks, all-A) · Actions: Return with comment, Approve, Publish (bulk publish by term).
**A-504 Grade changes** · LIST with approval chain.
**A-505 Transcripts** · search student → preview transcript (template) → Issue (provisional/final) → numbered PDF.
**A-506 Degree audit** · run for batch/student → table: requirements, completed, remaining, eligible flag.
**A-507 Convocation** · LIST · form: title, date, venue room · eligible graduates list → assign degree numbers → print.

## 10. Finance (`finance.*`)

**A-601 Finance dashboard** · KPIs: Billed this term, Collected, Outstanding, Collection %, Scholarships awarded · charts: collections trend, aging buckets (0–30, 31–60, 61–90, 90+), collection by programme · lists: pending verifications, refunds awaiting approval.
**A-602 Fee setup** · tabs: Fee heads (code, name, revenue account, refundable) · Fee structures LIST (programme, batch, basis, total, status) → structure form (FORM-PAGE: programme*, batch, name*, basis* + lines GRID fee head × amount / per-credit) · Approve.
**A-603 Invoices** · LIST · Cols: Invoice no · Payer (student/applicant) · Term · Issue · Due · Total · Paid · Balance · Status · Filters: term, programme, batch, status, overdue only · Actions: **Generate term invoices** (Wizard: term → programmes/batches → preview counts & totals → generate) · New ad-hoc invoice (FORM-PAGE: payer*, lines GRID) · row: View, Download challan, Cancel (reason) · Invoice detail: lines, payments allocated, challans, journal links, activity.
**A-604 Payments** · LIST · Cols: Receipt no · Payer · Amount · Method · Bank ref · Paid on · Status · Verified by · Actions: **Record payment** (Drawer: payer*, invoice(s)* with allocation amounts, amount*, method*, bank ref, date*, proof file; Idempotency-Key) · Verify / Reject (SoD: not by recorder) · Reverse · Print receipt.
**A-605 Reconciliation** · Import bank statement (CSV/Excel mapping) → auto-match view (two columns: statement lines vs pending payments/challans, match confidence) → confirm matches → unmatched list.
**A-606 Scholarships** · tabs: Schemes (form: code, name, type, funding source, value type/value, applies to fee heads, renewal criteria min CGPA, public) · Applications (review with documents) · Awards (student, scheme, terms, value, status; bulk renew by CGPA rule).
**A-607 Fines** · LIST · add/waive (reason, approval).
**A-608 Refunds** · LIST · request form (payer, invoice, amount ≤ refundable, reason) → approve → mark paid (payment voucher).
**A-609 Accounting** · tabs: Chart of accounts (tree view, add account) · Journals LIST (entry no, date, narration, debit=credit total, source, status) → Journal form GRID (account, cost center, debit, credit, memo; live balance indicator must be 0.00 to post) · Fiscal years & periods (open/close) · Cost centers · Bank accounts.
**A-610 Budgets** · per fiscal year × cost center GRID (account × amount) + budget vs actual report.
**A-611 Vendors & bills** · Vendors LIST/form (code, name, NTN, STRN, contact, bank) · Bills (vendor, bill no, date, lines, tax) → approve → pay.
**A-612 Finance reports** · Trial balance · Income statement · Balance sheet · Receivables aging · Defaulters list (→ place holds bulk) · Collections by date/method · Scholarship summary — each with filters, table, chart, export.

## 11. Human Resources (`hr.*`)

**A-701 HR dashboard** · KPIs: Headcount (faculty/staff), On leave today, Open vacancies, Payroll this month · charts: headcount by department, faculty by designation, attrition.
**A-702 Employees** · LIST · Cols: Employee no · Name (avatar) · Department · Designation · Type · Faculty (✓) · Joining date · Status · Filters: department, designation, type, faculty, status.
**A-703 Employee form** (FORM-PAGE/WIZARD for new): Personal (name, father name, CNIC, DOB, gender, marital status, phone, email, address, photo) · Employment (department*, designation*, employment type*, is faculty, joining date*, reporting to, office room) · Qualifications (repeatable: degree, institution, year, division/CGPA, HEC attested) · Experience (repeatable) · Bank (bank, account, IBAN) · Documents · Dependants.
**A-704 Employee profile** · DETAIL · tabs: Overview · Employment & contracts · Qualifications · Teaching (sections this term, load vs limit, supervisions) · Leave · Attendance · Payroll (salary structure, payslips) · Appraisals · Training · Documents · Activity · Actions: Edit, Activate (creates user), Change status, Generate letter.
**A-705 Recruitment** · tabs: Requisitions (form: department, designation, positions, justification → approval) · Vacancies (from approved requisitions; publish to careers) · **Candidate pipeline BOARD** per vacancy (Applied → Shortlisted → Interview → Selected → Offered → Hired / Rejected) · Interviews (calendar, panel scoring) · Offers.
**A-706 Onboarding** · checklist per new hire (IT account, ID card, office room, documents, orientation) with progress bar.
**A-707 Contracts** · LIST with expiry alerts (≤ 60 days warning) · renew/extend.
**A-708 Leave** · tabs: Requests (approve/reject) · Balances GRID · Leave types & policies · Team calendar.
**A-709 Attendance** · daily register GRID (employee × day, status), import biometric CSV, corrections.
**A-710 Payroll** · Runs LIST (month, employees, gross, deductions, net, status) → run detail stepper (Draft → Calculate → Review (table of payslips with variances vs last month highlighted) → Approve → Post to finance) · Setup tabs: Pay scales, Salary components (allowance/deduction, fixed/% formula), Tax slabs, Loans.
**A-711 Appraisals** · cycles, forms, scores, outcomes. **A-712 Training** · programmes & nominations. **A-713 Separations** · request → impact preview (sections to reassign, assets, loans) → clearance → final settlement.
**A-714 HR setup** · Designations, leave types, document types, holidays.

## 12. Library / Hostel / Transport

**A-801 Library catalogue** · LIST (title, authors, ISBN, type, copies available/total) · item form (ISBN lookup autofill, title*, authors*, publisher, edition, year, subjects, call no, language, cover, public) · copies sub-table (accession no, barcode, location room/shelf, status).
**A-802 Circulation** · two-panel desk: scan member card → member info (loans, fines, block if unpaid fines > threshold) · scan book barcode → Issue/Return/Renew; due date auto from policy.
**A-803 Members / Reservations / Fines** · LIST pages.
**A-811 Hostels & beds** · building cards (hostel type only) → room grid per floor with bed dots (green available, red occupied, amber reserved) · add beds per room.
**A-812 Hostel applications** · LIST → allocate (Drawer: suggests available beds matching gender & preference) · **Allocations** LIST (vacate, transfer) · Fee plans · Incidents.
**A-821 Routes & stops** · route form with ordered stops GRID (name, pickup time, map point) · **Vehicles** (reg no, type, capacity, driver) · **Subscriptions** (approve, capacity per route).

## 13. Website, Communication, Reports

**A-901 Pages** · LIST · page builder: ordered blocks (Hero, Rich text, Image+text, Cards, FAQ, CTA) with live preview pane (desktop/mobile toggle) · SEO fields · Publish.
**A-902 News & events** · LIST (type filter) · form: type*, title*, slug (auto), excerpt, cover*, body (rich text), event start/end, venue room, audience, publish at.
**A-903 Banners / FAQs / Leadership / Media library** · LIST + Drawer forms.
**A-904 Contact messages** `/admin/website/messages` · LIST · `content.contact-messages.view` · Cols: Received · Name · Email · Subject · Status (new/read/replied/archived) · Drawer shows the message, internal note and status actions.
**A-911 Announcements** · form: title*, body*, audience builder (roles, programmes, batches, departments — shows recipient count), channels (in-app, email), schedule → Send.
**A-912 Email outbox** · LIST (to, template, status, attempts, error) · retry. **A-913 Support tickets** · inbox layout (list left, conversation right).
**A-921 Report catalogue** · cards grouped by module (only permitted) → report runner (parameters form → table + chart → export CSV/XLSX/PDF, async for large exports) · **My exports** LIST with download.

## 14. Settings & Access Control

**A-951 Institution** (FORM-PAGE: name, short name, motto, logo, address, contact, HEC code, established, timezone, currency).
**A-952 Number sequences** · LIST (code, pattern, next value, preview) · edit pattern with token help (`{YY}`, `{YYYY}`, `{PROG}`, `{DEPT}`, `{SEQ:n}`).
**A-953 Email templates / Document templates** · LIST → editor (rich text with variable picker, preview with sample data).
**A-954 System settings** · grouped key/value forms per module (registration, attendance thresholds, late fee rules, library loan policy, session timeouts).
**A-961 Users** · LIST · Cols: Username · Name · Email · Roles (chips with scope) · Linked (student/employee) · Last login · Status · Actions: Add user (Drawer: name*, username*, email*, roles with scope rows, must change password), Lock/Unlock, Reset password, Revoke sessions.
**A-962 Roles** · LIST (name, users count, system badge) → **Role editor**: name, description + permission matrix (rows = module/resource, columns = view/create/update/delete/approve/publish/export; module-level "select all"; search) · System roles: permissions editable, cannot delete.
**A-963 Permissions** · read-only catalogue with "which roles have this".
**A-964 Sessions** · active sessions LIST (user, portal, IP, device, last seen) · revoke.
**A-965 Audit log** · LIST · Cols: Time · Actor · Action · Entity · Entity id · IP · Filters: actor, module, action, date range · row → diff viewer (before/after side by side, changed fields highlighted).
