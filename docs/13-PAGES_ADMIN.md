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

**A-200 Academics overview** `/admin/academic` · DASHBOARD · `academic.programs.view` · Hero with the yearly academic loop (§1.1) as a stepper; KPI tiles (faculties, departments, programmes, courses, active curricula); "Term readiness" checklist for the next term (offerings created, sections staffed, rooms assigned, timetable published); cards for the four groups (Structure, Curriculum, Term planning, Scheduling) linking to each page; programmes by faculty.

**A-201 Faculties** `/admin/academic/faculties` · LIST · Cols: Code · Name (+ summary) · Dean · Departments · Programmes · Courses · Public · Status · Search (code, name, dean) · Filter: status · Sort: order, code, name, departments, programmes · Form (Drawer): Code*, Name*, Dean name, Dean title, Office room (room lookup), Summary (≤300, shown on cards), Description, Hero image URL, Display order, Public on website · Row actions: Edit · View departments (opens A-202 filtered) · Activate/Deactivate · Delete (blocked with `IN_USE` while departments exist).
*P1a:* Dean is text until HR employees exist (P3: employee AsyncSelect). Status changes use `POST …/:id/activate|deactivate`, never the form.

**A-202 Departments** `/admin/academic/departments` · LIST · Cols: Code · Name · Faculty · HOD · Programmes · Courses · Rooms owned · Public · Status · Search (code, name, HOD) · Filters: faculty (`?faculty=FEC`), status · Form (Drawer): Code*, Name*, Faculty*, HOD name, Office room, Email, Phone, Summary, Description, Hero image URL, Public on website · Row actions: Open · Edit · Activate/Deactivate · Delete (`IN_USE` while programmes, courses or owned rooms exist).
**A-202d Department detail** `/admin/academic/departments/:code` · DETAIL · header (code, name, status, faculty, actions Edit/Activate/Deactivate) · summary strip (HOD, office room, email, phone, public) · Tabs: Overview (description, counts) · Programmes · Courses · Rooms owned · Activity (audit log).
*P1a:* HOD is text until P3; the Faculty members and Students tabs arrive with HR (P3) and SIS (P2).

**A-210 Degree levels** `/admin/academic/degree-levels` · CARDS (Structure group: Faculties · Departments · Degree levels · Programmes) · `academic.programs.view` · One card per level: name, code, HEC level, duration window (min–max years), minimum credit hours, active students, the programmes at that level (chips linking to A-205) and "View <code> programmes" (opens A-203 on that degree tab) · Form (FORM-PAGE): Code*, Name*, HEC level, Min years*, Max years* (≥ min), Min credit hours* · Saving is blocked (422) when an existing programme would fall outside the new window · Delete blocked with `IN_USE` while programmes use the level.

**A-203 Programmes** · LIST · Degree tabs above the table (All programmes · one tab per degree level with programmes, with counts) set `filter[level]`; · Cols: Code · Name · Department · Level · Duration · Credit hrs · Mode · Active curriculum · Admission open · Status · Filters: faculty, department, level, status.
**A-204 Programme form** (FORM-PAGE): *Basics* Code*, Name*, Short name, Department*, Degree level*, Mode*, Shift · *Structure* Duration years*, Total semesters*, Total credit hours*, Min CGPA for graduation* (default 2.00) · *PLOs* repeatable (code, statement) · *Website* Public, Hero image, Description, Career prospects · Status.
**A-205 Programme detail**: tabs Overview · Curricula · Batches · PLOs · Fee structures · Admission history · Activity.

**A-206 Courses** · LIST / PREREQUISITE MAP (`?view=map`) · *Map:* department picker, search, track tabs (core catalogue + one tab per programme track, e.g. BSAI); courses laid out left → right by prerequisite depth (Entry courses, Step 2…), curved links prerequisite → course, dashed links for either-or (same OR group), dashed cards for prerequisites owned by another department; hover traces a course's full chain, click opens a panel with Requires (AND/OR, min grade) · Unlocks · Edit prerequisites (opens the course form). *List:* Cols: Code · Title · Department · Cr. (theory+lab) · Type · Prerequisites (chips) · Used in curricula · Status · Form (FORM-PAGE): Code*, Title*, Department*, Theory credit hrs*, Lab credit hrs, Contact hrs, Course type*, Level, Description, CLOs (repeatable: code, statement, Bloom level, mapped PLOs), Prerequisites (AsyncSelect multi with min grade, OR-groups), Equivalent courses.

**A-207 Curricula** · LIST · Cols: Code · Programme · Name · Effective from batch · Credit hrs (planned vs required, red if mismatch) · Status · Approved by.
**A-208 Curriculum builder** `/admin/academic/curricula/:id` · special layout: semester columns (1…N) as cards; each card lists courses (drag from a searchable course panel on the right), per-semester credit total; elective groups as dashed cards; validation panel (total credits, prerequisites ordering, duplicates). Actions by state: Submit for approval → Approve (Dean) → Activate; Clone to new version; Retire.

**A-209 Grading & policies** `/admin/academic/grading` · Tabs: Grading schemes (bands GRID: letter, min %, max %, GP, passing) · Academic policies (key/value form: probation CGPA, dismissal CGPA, max/min credits per term, min attendance % for exam eligibility, repeat rules).

## 5. Academics — Operations

**A-221 Academic years & terms** · LIST of years with nested terms · Term form (FORM-PAGE): Year*, Code*, Name*, Type*, Term start/end*, Classes start/end*, Midterm window, Final window, Result publish date · Term detail shows a **term lifecycle stepper** (Planned → Registration → In progress → Exams → Result pending → Closed) with readiness checklist (offerings created, sections staffed, rooms assigned, invoices generated) and the state-change button.

**A-222 Academic calendar** · CALENDAR (month) + LIST · Event form: Title*, Category*, Starts*, Ends, Term, Public, Description.

**A-223 Batches** · LIST · Cols: Code · Programme · Curriculum · Intake term · Sections · Students · Current semester · Status · Detail tabs: Sections (code, capacity, advisor, shift, students) · Students · Semester plan.

**A-224 Course offerings** · LIST (term selector required) · Cols: Course · Title · Department · For batch · Sections · Seats (enrolled/max) · Status · Actions: **Generate from curricula** (Wizard: pick term → pick programmes/batches → preview offerings to create → confirm) · Add offering · Cancel.

**A-225 Class sections** · LIST · Cols: Offering course · Section · Batch section · Instructor (avatar) · Seats bar (enrolled/max) · Schedule (e.g. "Mon/Wed 09:00 · ENG-1-104") · Status · Filters: term, department, instructor, unassigned only, no room · Form (Drawer): Offering*, Code*, Batch section, Max seats* (≤ room capacity warning), Instructor (AsyncSelect with current load "9/12 cr hrs"), Co-instructor, Grading scheme, Delivery.

**A-227 Faculty workload** `/admin/academic/workload` · LIST (term selector) · `academic.class-sections.view` · Cols: Instructor (avatar) · Department · Designation · Sections · Assigned credit hrs · Allowed load · Load bar (green ≤ 100 %, amber 100–110 %, red > 110 %) · Filters: department, overloaded, underloaded · Row drill-down: the instructor's sections and timetable · Header KPI: unstaffed sections.

**A-226 Timetable** `/admin/academic/timetable` · CALENDAR · View switch: **By batch section / By room / By instructor / By department** · Grid = days × teaching periods · Drag a section from "Unscheduled" side list into a cell → dialog to pick room (only free rooms with enough capacity listed, grouped by building) · clashes highlighted red with reason tooltip · Actions: Validate all, Publish timetable (students/teachers see it), Export PDF per batch/room/teacher.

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
