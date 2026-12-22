# 14 — Student Portal & Teacher Portal (page by page)

> Status: **FINAL v1.0** — 2026-12-13. Shell from `10-DESIGN_SYSTEM.md §7.1` (light sidebar; student accent indigo, teacher accent teal).
> Data only from `/api/v1/student/*` and `/api/v1/teacher/*` (backend doc 03 §5.1–5.2). Identity always from the session — never put a student/employee id in the URL.

---

# Student Portal `/student`

### Sidebar
```
Dashboard
ACADEMICS   My courses · Timetable · Course registration · Attendance · Assessments · Results & transcript
FINANCE     Fees & challans · Scholarships
SERVICES    Requests & letters · Library · Hostel · Transport · Clearance
            Announcements · Support · Profile
```
Global: term selector in top bar; **hold banner** (danger Banner under top bar) whenever an active hold exists: "Finance hold — registration and results are blocked. Outstanding PKR 45,000. [Pay now]".

| ID | Route | Page | Content |
|---|---|---|---|
| S-01 | `/student` | **Dashboard** | Greeting card (name, reg no, programme, semester, photo) · KPI row: CGPA (with trend arrow), Credits earned / required (progress ring), Attendance avg % (warning if < 80), Fee balance (danger if overdue) · **Today's classes** (time, course, room, building — "Now" highlight) · Upcoming deadlines (assessments, fee due, registration window) · Latest announcements · Quick actions (Download challan, Register courses (when window open), Request letter). SIS connects identity, programme, batch, intake term, CGPA/credits and active holds; Registration connects the term course list, today's classes, course timetable, enrollment and attendance data. Finance and notification widgets await their owning modules. |
| S-02 | `/student/courses` | My courses | Cards per enrolled section: course code/title, credit hrs, instructor (avatar), schedule chips, attendance % bar, current marks % → `/student/courses/:enrollmentPublicId` detail tabs: Overview (CLOs, instructor contact, room) · Attendance (session list with status dots) · Assessments (components with marks/total, weight, class average after publish) |
| S-03 | `/student/timetable` | Timetable | TimetableGrid week view (mobile: day list with day tabs), click block → course details; Export .ics / PDF |
| S-04 | `/student/registration` | **Course registration** (v3.3, rules docs/13 RG1–RG16) | Term picker · status strip: window (open until … / closed), term activated, holds, standing · **credit meter** (selected + registered vs. min 12 / max allowed, overload or probation note) · left: **Offered for me** — my batch's semester sections, then repeat / improvement / backlog courses from my curriculum (course, credits, type chip, schedule, instructor, seats left, prerequisite ✓/✗/provisional) · right: **Selection** with **Check** (per-rule result from the API) and **Register** (all or nothing) · below: My registered courses with Request drop/swap (add-drop window) or Request withdrawal (W, until week 10) · My change requests with status. |
| S-05 | `/student/attendance` | Attendance | Table per course: sessions held, present, late, absent, leave, % bar with the exam-eligibility chip (eligible ≥ 75 %, condonable 70–74.9 %, SA < 70 %, condoned) and what it means · drill-down sessions list · Apply leave. Rules docs/13 RG13–RG14. |
| S-06 | `/student/assessments` | Assessments | Course selector → components table (type, title, total, obtained, weight, weighted score), running total; unpublished components show "Pending" |
| S-07 | `/student/results` | Results & transcript | Term accordion: courses (code, title, cr, grade, GP), SGPA, CGPA, standing badge · CGPA trend chart · Download unofficial transcript (PDF) · degree progress (requirements completed vs remaining from degree audit) — blocked by result hold Banner |
| S-08 | `/student/fees` | Fees & challans | Finance-hold alert (what is blocked, overdue amount) · tiles: total charged, paid, balance (+ overdue / late-fee note), active scholarships · **Vouchers to pay** (amount left, instalment n of m, consumer number, due date) each with *Print voucher* → choose one of the 5 templates (`/print/voucher/:consumerNo?as=student`) · Invoices list · Receipts (verified ones print `/print/receipt/:id?as=student`; pending shows *Being checked*) · Statement of account with running balance · Scholarships: apply (scheme + statement ≥10 chars) and own applications. No proof upload: banks settle by consumer number and Finance imports the statement (rule F15). API `GET /student/finance/account`. |
| S-09 | `/student/scholarships` | Scholarships | Active awards (scheme, value, valid terms, renewal criteria with "on track" check) · Available schemes (eligible ones highlighted) · Apply (form: scheme, documents, statement) · Applications status |
| S-10 | `/student/requests` | Requests & letters | List of requests (no, type, date, status, download output) · New request (Drawer: type — bonafide letter, transcript copy, character certificate, ID card reissue, data correction; purpose; fee notice if chargeable) |
| S-11 | `/student/library` | Library | Current loans (title, due date countdown, renew button), history, reservations, fines; OPAC search shortcut |
| S-12 | `/student/hostel` | Hostel | Current allocation (building, room, bed, roommates first names) or Apply form (term, preferred hostel, room type, special needs) · fee plan · incident report |
| S-13 | `/student/transport` | Transport | Current subscription (route, stop, pickup time) or subscribe (route → stop select with map) |
| S-14 | `/student/clearance` | Clearance | Start clearance (graduation/withdrawal) → office checklist with statuses and remarks |
| S-15 | `/student/announcements` | Announcements | Feed with unread dots, filters by category |
| S-16 | `/student/support` | Support | Tickets list + new ticket (category, subject, message, attachment) + conversation view |
| S-17 | `/student/profile` | Profile | Read-only academic identity (reg no, programme, batch, advisor) · editable contact (phone, personal email, current address, emergency contact) · guardians (read-only) · change password · sessions. Initial release shows SIS identity and read-only guardian data; contact editing and security controls use shared account workflows when available. |
| S-18 | `/student/requests` | My requests (v3.2, 2026-12-22) | Rules docs/13 ST7, ST8, ST10, ST14, ST18. Status request card: only the requests the current status allows (freeze needs `active` and a current/upcoming term; withdraw needs `active`/`on_leave`; readmit needs `on_leave`/`withdrawn`), reason ≥ 10 chars, one pending request per type · Programme transfer card (active students; target programme + reason) · Clearance card (start once; office items with status) · History list with the Registrar’s decision and note. The dashboard (S-01) links here instead of embedding the forms. |

---

# Teacher Portal `/teacher`

### Sidebar
```
Dashboard
TEACHING    My sections · Timetable · Attendance · Gradebook · Result submission
ADVISING    Advisees · Add/drop approvals · Supervisions
SELF-SERVICE Leave · My attendance · Payslips · Appraisal · Room booking
            Announcements · Profile
```

| ID | Route | Page | Content |
|---|---|---|---|
| T-01 | `/teacher` | **Dashboard** | KPI row: Sections this term, Students taught, Teaching load (cr hrs / limit), Pending tasks (attendance not marked, marks pending, approvals) · **Today's classes** (time, course/section, room; "Mark attendance" soft button per class) · Upcoming deadlines (result submission date, midterm/final windows) · Leave balance mini-card · Announcements |
| T-02 | `/teacher/sections` | My sections | Cards per section: course, section, batch, students count, room/schedule, attendance avg, marks progress (components entered / total) → section workspace |
| T-03 | `/teacher/sections/:id` | **Section workspace** | Header (course, section, term, room, schedule) · tabs: **Roster** (photo, reg no, name, attendance %, current total %, flags; export) · **Attendance** (session list; "New session" → mark) · **Assessment scheme** (components GRID: name, type, total, weight, CLO; weights must total 100; Lock scheme) · **Gradebook** (GRID students × components, keyboard entry, absent toggle, autosave, totals & projected grade live, import CSV) · **Results** (preview grades with distribution chart → Submit to HOD, status timeline, returned comments) · **Materials** (phase 5) |
| T-04 | `/teacher/attendance/:sessionId` | Mark attendance | Session header (date, time, topic input) · roster list with large P / A / L toggle chips per student (default Present, "Mark all present"), search, counts summary sticky · Save draft / Submit (locks after submit; edits within 48 h via request) — mobile-optimised |
| T-05 | `/teacher/timetable` | Timetable | Week TimetableGrid of own sections; export .ics |
| T-06 | `/teacher/results` | Result submission | Table of own sections: status (draft/submitted/returned/approved/published), deadline countdown, action |
| T-07 | `/teacher/advisees` | Advisees | Table: student, reg no, semester, CGPA, credits, standing, holds, attendance risk flag → advisee profile (academic summary, enrolled courses, notes) |
| T-08 | `/teacher/add-drop` | Add/drop approvals | Advisor queue: student, action, course, reason, impact (credits after) · Approve / Reject with comment |
| T-09 | `/teacher/supervisions` | Supervisions | Thesis/project students, title, milestones, status |
| T-10 | `/teacher/leave` | Leave | Balances (cards per leave type) · Apply (Drawer: type*, from*, to*, half day, reason*, attachment, substitute arrangement for classes in range — lists affected sections) · Requests history with status |
| T-11 | `/teacher/attendance-record` | My attendance | Month calendar of own staff attendance (present/late/leave/absent) |
| T-12 | `/teacher/payslips` | Payslips | List by month (gross, deductions, net) → payslip view + PDF download; annual tax summary |
| T-13 | `/teacher/appraisal` | Appraisal | Current cycle self-assessment form, past appraisals |
| T-14 | `/teacher/room-booking` | Room booking | Search free rooms (date, time, capacity, features) → request booking (extra class, makeup, meeting) → my requests |
| T-15 | `/teacher/announcements` · `/teacher/profile` | — | As student portal; profile shows employee no, department, designation, office room, qualifications (read-only, changes via HR) |

---

## Shared rules for both portals

- Mobile-first: every page must work at 375 px (attendance marking and timetable are primarily used on phones).
- Every list has empty, loading, error states (doc 10 §5.3).
- Closed term → read-only Banner and all editing disabled.
- Hold / window / lock states are explained in a Banner, never by a silently disabled button.
