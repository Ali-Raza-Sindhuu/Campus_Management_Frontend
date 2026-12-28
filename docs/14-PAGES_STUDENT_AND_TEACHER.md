# 14 — Student Portal & Teacher Portal (page by page)

> Status: **FINAL v1.0** — 2026-12-13. Shells from `10-DESIGN_SYSTEM.md §12.6`.
> Data only from `/api/v1/student/*` and `/api/v1/teacher/*` (backend doc 03 §5.1–5.2). Identity always from the session — never put a student/employee id in the URL.

---

## What is built (v5.0, 2026-12-24)

This part is the current state. The tables below are the full plan; where they differ, this part is right. Each portal has its own shell (docs/10 §12.6): students a crimson top bar, teachers a navy rail; both share `PortalFrame` and have a bottom bar on phones.

**Student:** Dashboard, Timetable (.ics), Notices (*University* and *My courses*), My courses and course page, Attendance (class by class, leave requests), Assessments, Exam slip, Results, Library, Hostel, Transport, Course registration, Fees, My requests, Profile, Change password. Clearance is in My requests, scholarships are in Fees. **Not built:** S-16 support tickets.

**Teacher:** Dashboard, Timetable (.ics), Announcements, My sections and section workspace (roster, attendance, gradebook, notices), Attendance, Results, Advisees (with add/drop advice), Leave, My attendance, Payslips, Room booking, Library, Profile, Change password. Final projects are a tab of Advisees, Appraisal is under My work.

| Rule | |
|---|---|
| TR1 | A teacher sees and changes only sections where they are the instructor or co-instructor, and photos only of students they teach or advise. |
| TR2 | A class is opened not in the future, inside the teaching dates, and once for a date and time. |
| TR3 | Everyone starts present; approved leave starts as leave. |
| TR4 | Submitting counts the class and locks it. It can be opened again within 48 hours. |
| TR5 | Approved leave turns the marks of those days into leave, so they do not count against attendance. |
| TR6 | The advisor recommends on add/drop requests, with a reason when against. The Registrar decides. |
| TR7 | A room is offered and booked only when no class or booking uses it. |
| TR8 | Only the owner sees a payslip, and only after payroll is posted. |
| TR9 | An advisor works only with the students of their batch sections. |
| TR10 | Notices and materials reach the students of that section only; links must be http or https. |
| TR11 | A student asks for leave only for days inside the teaching dates of the term, and only once for the same days of a course (a refused request may be sent again). |
| TR12 | A student sees a class in their attendance only after the teacher submits it. A class that is open or reopened is not shown. |
| TR13 | The class average next to a student's GPA is the average of their batch in that term. It is shown only when at least 5 students of the batch have a result, so nobody's own GPA can be worked out from it. A results hold hides it with the results. |
| TR14 | Student and teacher pages open on the term that contains today, never on a later one. |
| TR15 | A class stays on the teacher's *To mark* list until its attendance is submitted. A sheet saved for later says *Not submitted* and its button says *Continue*. |
| TR16 | A hold that blocks results also hides the CGPA and the academic standing from the student, on the home, profile and registration pages. The server does not send them. |

### Home pages (S-01, T-01) in v5.0

Three figures, one chart, one table, and the day beside them. The student home opens with the campus and the student's own card (name, registration number, programme, photo; semester, batch, admission term and standing on the back). The teacher home is called *Today* and starts with the date and the classes to mark. Nothing is shown that the database does not hold: a change chip appears only when there is an earlier value to compare with.

| | Student S-01 | Teacher T-01 |
|---|---|---|
| Figures | Credits earned of required · CGPA of 4.00 · Attendance this term. Change against the last semester. | Classes marked of classes held · Average attendance (change against the week before) · Results submitted of sections |
| Chart | GPA per semester against the class average (TR13), switch between semester GPA and CGPA | Average attendance per week against the minimum |
| Table | Fee invoices: number, for, due date, amount, status, with the amount left to pay. *All fees* opens S-08 | My sections: students, attendance, marks published, result status |
| Beside | Class schedule with a day picker: time, teacher, room, credits · Attendance to watch · Next paper · University news | Class schedule with a day picker, *Mark attendance* on today's classes · Waiting for you · Exam duties · University news |
| Above | Hold banner | — |

**Phone and tablet:** the day (class schedule and what sits under it) comes before the figures, the chart and the table. On a day without classes the list opens on the next teaching day.

**Announcements panel** (bell in the top bar): tabs *All*, *For me* (notifications, docs/13 §13.3), *University* and *Courses* (student) or *To do* (teacher), a red dot while something is new, *Mark all as read*, and a link to the full page. There is no messages icon: the system has no messaging.

**Search** (`Ctrl K`) opens any page of the portal, and the person's own courses or sections.

**Wrong address:** an unknown page, or a course that is not the student's, says so and links back. It never shows another page in its place.

Library, hostel, transport and announcement rules: docs/13 §12.1–12.3 and §13.1.

---

# Student Portal `/student`

### Sidebar
```
Dashboard
ACADEMICS   My courses · Timetable · Course registration · Attendance · Assessments · Exam slip · Results & transcript
FINANCE     Fees & challans · Scholarships
SERVICES    Requests & letters · Library · Hostel · Transport · Clearance
            Announcements · Support · Profile
```
Global: term selector in top bar; **hold banner** (danger Banner under top bar) whenever an active hold exists: "Finance hold — registration and results are blocked. Outstanding PKR 45,000. [Pay now]".

| ID | Route | Page | Content |
|---|---|---|---|
| S-01 | `/student` | **Dashboard** | See *Home pages* above. |
| S-02 | `/student/courses` | My courses | Cards per enrolled section: course code/title, credit hrs, instructor (avatar), schedule chips, attendance % bar, current marks % → `/student/courses/:enrollmentPublicId` detail tabs: Overview (CLOs, instructor contact, room) · Attendance (session list with status dots) · Assessments (components with marks/total, weight, class average after publish) |
| S-03 | `/student/timetable` | Timetable | TimetableGrid week view (mobile: day list with day tabs), click block → course details; Export .ics / PDF |
| S-04 | `/student/registration` | **Course registration** (v3.3, rules docs/13 RG1–RG16) | **Remove** on a registered course while the window is open (RG11a) · while add/drop is open, *Ask to add* on an offered course (RG11), *Swap* only where another section exists, and no tick boxes or Selection card outside a registration window · reasons are written for the student, without rule numbers · a closed window says when the next one opens · Term picker · status strip: window (open until … / closed), term activated, holds, standing · **credit meter** (selected + registered vs. min 12 / max allowed, overload or probation note) · left: **Offered for me** — my batch's semester sections, then repeat / improvement / backlog courses from my curriculum (course, credits, type chip, schedule, instructor, seats left, prerequisite ✓/✗/provisional) · right: **Selection** with **Check** (per-rule result from the API) and **Register** (all or nothing) · below: My registered courses with Request drop/swap (add-drop window) or Request withdrawal (W, until week 10) · My change requests with status. |
| S-05 | `/student/attendance` | Attendance | Table per course: sessions held, present, late, absent, leave, % bar with the exam-eligibility chip (eligible ≥ 75 %, condonable 70–74.9 %, SA < 70 %, condoned) and what it means · drill-down sessions list · Apply leave. Rules docs/13 RG13–RG14. |
| S-06 | `/student/assessments` | Assessments | Course selector → components table (type, title, total, obtained, weight, weighted score), running total; unpublished components show "Pending" |
| S-07 | `/student/results` | Results & transcript | Term accordion: courses (code, title, cr, grade, GP), SGPA, CGPA, standing badge · CGPA trend chart · Download unofficial transcript (PDF) · degree progress (requirements completed vs remaining from degree audit) — blocked by result hold Banner |
| S-08 | `/student/fees` | Fees & challans | Finance-hold alert (what is blocked, overdue amount) · tiles: total charged, paid, balance (+ overdue / late-fee note), active scholarships · **Vouchers to pay** (amount left, instalment n of m, consumer number, due date) each with *Print voucher* → choose one of the 5 templates (`/print/voucher/:consumerNo?as=student`) · Invoices list · Receipts (verified ones print `/print/receipt/:id?as=student`; pending shows *Being checked*) · Statement of account with running balance · Scholarships: apply (scheme + statement ≥10 chars) and own applications. No proof upload: banks settle by consumer number and Finance imports the statement (rule F15). API `GET /student/finance/account`. |
| S-09 | `/student/scholarships` | Scholarships | Active awards (scheme, value, valid terms, renewal criteria with "on track" check) · Available schemes (eligible ones highlighted) · Apply (form: scheme, documents, statement) · Applications status |
| S-10 | `/student/letters` | Letters (v5.9, 2026-12-28) | Rules docs/13 ST21–ST25. One paper card for each letter the student may have, with its fee; a card that is stopped says why · request: purpose, addressed to · my letters: number, status, voucher while unpaid, Print when issued (`/print/letter/:id?as=student`), Take back · an ID card reissue or a data correction is asked in Support |
| S-11 | `/student/library` | Library | Current loans (title, due date countdown, renew button), history, reservations, fines; OPAC search shortcut |
| S-12 | `/student/hostel` | Hostel | Current allocation (building, room, bed, roommates first names) or Apply form (term, preferred hostel, room type, special needs) · fee plan · incident report |
| S-13 | `/student/transport` | Transport | Current subscription (route, stop, pickup time) or subscribe (route → stop select with map) |
| S-14 | `/student/clearance` | Clearance | Start clearance (graduation/withdrawal) → office checklist with statuses and remarks |
| S-15 | `/student/announcements` | Announcements | Feed with unread dots, filters by category |
| S-16 | `/student/support` · `/student/support/:id` | Support (v5.9, 2026-12-28) | Rules docs/13 §13.2. My tickets · new ticket (subject area, title, message, file) · conversation with answer, file and *Close* |
| S-17 | `/student/profile` | Profile | Read-only academic identity (reg no, programme, batch, advisor) · editable contact (phone, personal email, current address, emergency contact) · guardians (read-only) · change password · sessions. Initial release shows SIS identity and read-only guardian data; contact editing and security controls use shared account workflows when available. |
| S-20 | `/student/change-password` · `/teacher/change-password` | Change password | Current, new and repeated password. A first sign-in with a temporary password comes here and cannot go further until it is changed; the person stays in their own portal. Also in the account menu. Other sessions are signed out. |
| S-18 | `/student/requests` | My requests (v3.2, 2026-12-22) | Rules docs/13 ST7, ST8, ST10, ST14, ST18. Status request card: only the requests the current status allows (freeze needs `active` and a current/upcoming term; withdraw needs `active`/`on_leave`; readmit needs `on_leave`/`withdrawn`), reason ≥ 10 chars, one pending request per type · Programme transfer card (active students; target programme + reason) · Clearance card (start once; office items with status) · History list with the Registrar’s decision and note. The dashboard (S-01) links here instead of embedding the forms. |
| S-19 | `/student/exams` | Exam slip (v3.4, 2026-12-23) | Rules docs/13 EX2, EX3. Tiles: term, next paper, barred papers · per course: attendance, midterm and final date, time, room and seat, **Allowed** or **Barred** with the reason · Print slip (`/print/slip`) once the final date sheet is published. |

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
| T-01 | `/teacher` | **Dashboard** | See *Home pages* above. |
| T-02 | `/teacher/sections` | My sections | Cards per section: course, section, batch, students count, room/schedule, attendance avg, marks progress (components entered / total) → section workspace |
| T-03 | `/teacher/sections/:id` | **Section workspace** | Header (course, section, term, room, schedule) · tabs: **Roster** (photo, reg no, name, attendance %, current total %, flags; export) · **Attendance** (session list; "New session" → mark) · **Assessment scheme** (components GRID: name, type, total, weight, CLO; weights must total 100; Lock scheme) · **Gradebook** (GRID students × components, keyboard entry, absent toggle, autosave, totals & projected grade live, import CSV) · **Results** (preview grades with distribution chart → Submit to HOD, status timeline, returned comments) · **Materials** (phase 5) |
| T-04 | `/teacher/attendance/:sessionId` | Mark attendance | Session header (date, time, topic input) · roster list with large P / A / L toggle chips per student (default Present, "Mark all present"), search, counts summary sticky · Save draft / Submit (locks after submit; edits within 48 h via request) — mobile-optimised |
| T-05 | `/teacher/timetable` | Timetable | Week TimetableGrid of own sections; export .ics |
| T-06 | `/teacher/results` | Result submission | Table of own sections: status (draft/submitted/returned/approved/published), deadline countdown, action |
| T-07 | `/teacher/advisees` | Advisees | Table: student, reg no, semester, CGPA, credits, standing, holds, attendance risk flag → advisee profile (academic summary, enrolled courses, notes) |
| T-08 | `/teacher/add-drop` | Add/drop approvals | Advisor queue: student, action, course, reason, impact (credits after) · Approve / Reject with comment |
| T-09 | `/teacher/advisees?view=projects` | Final projects | Projects and theses the teacher supervises: title, student, main or second supervisor, status (docs/13 ST20) |
| T-10 | `/teacher/leave` | Leave | Balances (cards per leave type) · Apply (Drawer: type*, from*, to*, half day, reason*, attachment, substitute arrangement for classes in range — lists affected sections) · Requests history with status |
| T-11 | `/teacher/attendance-record` | My attendance | Month calendar of own staff attendance (present/late/leave/absent) |
| T-12 | `/teacher/payslips` | Payslips | List by month (gross, deductions, net) → payslip view + PDF download; annual tax summary |
| T-13 | `/teacher/appraisal` | Appraisal | Self-assessment for the open cycle (editable until the review is written), approved reviews with scores and comments (docs/13 HR18) |
| T-14 | `/teacher/room-booking` | Room booking | Search free rooms (date, time, capacity, features) → request booking (extra class, makeup, meeting) → my requests |
| T-15 | `/teacher/announcements` · `/teacher/profile` | — | As student portal; profile shows employee no, department, designation, office room, qualifications (read-only, changes via HR) |

---

## Shared rules for both portals

- Mobile-first: every page must work at 375 px (attendance marking and timetable are primarily used on phones).
- Every list has empty, loading, error states (doc 10 §5.3).
- Closed term → read-only Banner and all editing disabled.
- Hold / window / lock states are explained in a Banner, never by a silently disabled button.

## v4.0 changes

- Both portals use the shared sidebar (docs/10 §7.1b). The top bar shows the page title; "Welcome back" appears only on the dashboard, and pages no longer repeat their title below it (detail pages with breadcrumbs keep theirs).
- Sign-in and password pages use the shared `AuthShell` (docs/10 §7.3).
- Page headings have no explanation text.
