import {
  Activity, BadgeCheck, Banknote, BarChart3, BedDouble, BookMarked, BookOpen, Building2, Bus, CalendarDays, ClipboardList,
  FileText, GraduationCap, LayoutDashboard, Library, Megaphone, Newspaper, ScrollText, Settings, ShieldCheck, UserCog,
  Users, Wallet,
} from 'lucide-react';

/*
 * Admin sidebar — docs/13 §1. One config drives the sidebar, the command palette and the page previews.
 *
 *   section (overline)  →  link            (flat item, e.g. Dashboard)
 *                       →  module ▾        (dropdown) → children, optionally grouped by `section`
 *
 * `permission` is the view code from backend docs/03 §6 (hidden without it; a module with no visible child is hidden).
 * `status: 'live'` pages are built; the rest open a design preview of their spec page until their phase (docs/01 §8).
 * `workflow` (optional) lists the approval / lifecycle steps the page drives — shown on the preview.
 */
const page = (id, label, to, permission, phase, template, summary, extra = {}) => ({ id, label, to, permission, phase, template, summary, ...extra });

export const adminNav = [
  {
    title: 'Overview',
    items: [
      { id: 'A-001', label: 'Overview', to: '/admin', icon: LayoutDashboard, permission: 'dashboard.overview.view', status: 'live', end: true },
    ],
  },
  {
    title: 'Academic affairs',
    items: [
      {
        key: 'academics', label: 'Academics', icon: GraduationCap,
        children: [
          { ...page('A-200', 'Academics overview', '/admin/academic', 'academic.programs.view', 'P1', 'Dashboard', 'The academic year at a glance: structure, curriculum, term readiness and scheduling progress.'), status: 'live', end: true },
          page('A-211', 'Hierarchy', '/admin/academic/structure', 'academic.faculties.view', 'P1', 'Map', 'The whole academic structure on one page: faculty → department → programme, with status, counts and data checks.', { section: 'Structure', status: 'live' }),
          page('A-201', 'Faculties', '/admin/academic/faculties', 'academic.faculties.view', 'P1', 'List', 'Faculties (schools) with their dean, office, departments and programmes, and whether they appear on the public website.', { section: 'Structure', status: 'live' }),
          page('A-202', 'Departments', '/admin/academic/departments', 'academic.departments.view', 'P1', 'List', 'Departments with head of department, faculty members, programmes, courses, owned rooms and students.', { section: 'Structure', status: 'live' }),
          page('A-210', 'Degree levels', '/admin/academic/degree-levels', 'academic.programs.view', 'P1', 'List', 'Award levels (BS, MS, PhD…) with HEC level, duration window and minimum credit hours, and the programmes offered at each.', { section: 'Structure', status: 'live' }),
          page('A-203', 'Programmes', '/admin/academic/programs', 'academic.programs.view', 'P1', 'List', 'Degree programmes with level, duration, credit hours, mode, learning outcomes (PLOs), curricula and fee structures.', { section: 'Structure', status: 'live' }),
          page('A-206', 'Course catalogue', '/admin/academic/courses', 'academic.courses.view', 'P1', 'List', 'Every approved course: code, credit hours (theory + lab), type, learning outcomes (CLOs), prerequisites with minimum grades and equivalences.', { section: 'Curriculum', status: 'live' }),
          page('A-207', 'Curricula', '/admin/academic/curricula', 'academic.curricula.view', 'P1', 'Builder', 'Scheme of studies per programme and intake: drag courses into semesters, elective groups, credit and prerequisite checks, versioned per batch.', { section: 'Curriculum', status: 'live', workflow: ['Draft', 'Submitted', 'Dean approval', 'Approved', 'Active', 'Retired'] }),
          page('A-209', 'Grading & policies', '/admin/academic/grading', 'academic.policies.view', 'P1', 'Form', 'Grading schemes (letter, %, grade points) and academic rules: probation and dismissal CGPA, credit limits per term, attendance needed to sit exams, repeat rules.', { section: 'Curriculum', status: 'live' }),
          page('A-221', 'Years & terms', '/admin/academic/terms', 'academic.terms.view', 'P1', 'List', 'Academic years and terms with class, midterm, final and result dates, and a term lifecycle with a readiness checklist.', { section: 'Term planning', status: 'live', workflow: ['Planned', 'Registration', 'In progress', 'Exams', 'Result pending', 'Closed'] }),
          page('A-222', 'Academic calendar', '/admin/academic/calendar', 'academic.calendar.view', 'P1', 'Calendar', 'Teaching weeks, holidays, registration and exam windows — published to the website and every portal.', { section: 'Term planning', status: 'live' }),
          page('A-223', 'Batches', '/admin/academic/batches', 'academic.batches.view', 'P1', 'List', 'Intake cohorts per programme bound to a curriculum version, split into sections with advisors and shifts.', { section: 'Term planning', status: 'live' }),
          page('A-224', 'Course offerings', '/admin/academic/offerings', 'academic.course-offerings.view', 'P1', 'Wizard', 'Which courses run this term — generated from each batch’s curriculum semester, then adjusted by departments.', { section: 'Scheduling', status: 'live', workflow: ['Pick term', 'Pick batches', 'Preview offerings', 'Create'] }),
          page('A-225', 'Class sections', '/admin/academic/sections', 'academic.class-sections.view', 'P1', 'List', 'Sections of each offering with seat limits, instructor assignment (with current load) and delivery mode.', { section: 'Scheduling', status: 'live' }),
          page('A-226', 'Timetable', '/admin/academic/timetable', 'academic.timetable.view', 'P1', 'Calendar', 'Place sections into rooms and periods by batch, room, teacher or department — room, teacher and batch clashes blocked, then publish.', { section: 'Scheduling', status: 'live', workflow: ['Draft', 'Validated', 'Published'] }),
          page('A-227', 'Faculty workload', '/admin/academic/workload', 'academic.class-sections.view', 'P1', 'List', 'Teaching load per instructor this term (assigned vs allowed credit hours), over/under-load flags and unstaffed sections.', { section: 'Scheduling', status: 'live' }),
        ],
      },
      {
        key: 'registration', label: 'Registration', icon: ClipboardList,
        children: [
          { ...page('A-241', 'Registration windows', '/admin/registration/windows', 'registration.windows.view', 'P2', 'List', 'When each programme and batch may register, add or drop courses in a term.'), status: 'live' },
          { ...page('A-242', 'Enrollments', '/admin/registration/enrollments', 'registration.enrollments.view', 'P2', 'Wizard', 'Course registrations per term with seat and hold checks; bulk-register a batch.'), status: 'live' },
          { ...page('A-243', 'Change requests', '/admin/registration/add-drop', 'registration.add-drop.view', 'P2', 'List', 'Student add/drop requests with advisor decisions.', { workflow: ['Requested', 'Advisor review', 'Approved', 'Applied'] }), status: 'live' },
          { ...page('A-244', 'Attendance & eligibility', '/admin/registration/attendance', 'registration.attendance.view', 'P2', 'List', 'Attendance by section with students below the exam-eligibility threshold.'), status: 'live' },
        ],
      },
      {
        key: 'exams', label: 'Examinations', icon: ScrollText,
        children: [
          { ...page('A-501', 'Date sheet', '/admin/exams/schedule', 'exams.schedule.view', 'P4', 'Calendar', 'Midterm and final papers placed into exam rooms and slots without student clashes.'), status: 'live' },
          { ...page('A-508', 'Exam eligibility', '/admin/exams/eligibility', 'exams.schedule.view', 'P4', 'List', 'Who may sit the finals and who is barred by attendance or a hold; roll-number slips for a batch.'), status: 'live' },
          { ...page('A-502', 'Seating & invigilation', '/admin/exams/seating', 'exams.seating.view', 'P4', 'Grid', 'Seat plans per exam room and invigilator duties.'), status: 'live' },
          { ...page('A-503', 'Results', '/admin/exams/results', 'exams.section-results.view', 'P4', 'List', 'Section results submitted by instructors move through department and controller approval before publishing.', { workflow: ['Submitted', 'HOD review', 'Controller review', 'Published'] }), status: 'live' },
          { ...page('A-504', 'Grade changes', '/admin/exams/grade-changes', 'exams.grade-changes.view', 'P4', 'List', 'Post-publication grade change requests with reasons and approvals.'), status: 'live' },
          { ...page('A-505', 'Transcripts', '/admin/exams/transcripts', 'exams.transcripts.view', 'P4', 'List', 'Issue verifiable transcripts and result cards.'), status: 'live' },
          { ...page('A-506', 'Degree audit', '/admin/exams/degree-audit', 'exams.degree-audits.view', 'P4', 'Detail', 'Check each student’s completed courses and CGPA against their curriculum before graduation.'), status: 'live' },
          { ...page('A-507', 'Convocation', '/admin/exams/convocation', 'exams.convocation.view', 'P4', 'List', 'Graduating lists, degree numbers and convocation registration.'), status: 'live' },
        ],
      },
    ],
  },
  {
    title: 'Student lifecycle',
    items: [
      {
        key: 'admissions', label: 'Admissions', icon: BadgeCheck,
        children: [
          page('A-301', 'Admissions overview', '/admin/admissions', 'admissions.cycles.view', 'P2', 'Dashboard', 'Cycle funnel: applications, submitted, fee paid, verified, tested, offered and enrolled per programme.', { status: 'live', end: true }),
          page('A-304', 'Applications', '/admin/admissions/applications', 'admissions.applications.view', 'P2', 'List', 'Every application with documents, scrutiny, test scores, merit position and offer status.', { status: 'live' }),
          page('A-306', 'Scrutiny queue', '/admin/admissions/scrutiny', 'admissions.scrutiny.view', 'P2', 'List', 'Verify documents and eligibility, or return applications for correction.', { status: 'live' }),
          page('A-307', 'Admission tests', '/admin/admissions/tests', 'admissions.tests.view', 'P2', 'Calendar', 'Schedule test sessions, allocate rooms and candidates, publish roll slips, enter marks and publish results.', { status: 'live' }),
          page('A-308', 'Interviews', '/admin/admissions/interviews', 'admissions.interviews.view', 'P2', 'Calendar', 'Schedule programme panels, manage interview slots and record criterion scores.', { status: 'live' }),
          page('A-309', 'Merit lists', '/admin/admissions/merit-lists', 'admissions.merit-runs.view', 'P2', 'Wizard', 'Run merit per programme and quota, review score components and publish ranked lists.', { status: 'live' }),
          page('A-310', 'Offers & enrollment', '/admin/admissions/offers', 'admissions.offers.view', 'P2', 'List', 'Issue offers, track responses and hand confirmed, fee-paid seats to Academic.', { status: 'live' }),
          page('A-312', 'Grievances', '/admin/admissions/grievances', 'admissions.grievances.view', 'P2', 'List', 'Review applicant concerns, respond, record internal notes and resolve grievances.', { status: 'live' }),
          page('A-311', 'Leads', '/admin/admissions/leads', 'admissions.leads.view', 'P2', 'Board', 'Website inquiries on a pipeline board: new → contacted → interested → applied → lost.', { status: 'live' }),
          page('A-302', 'Cycles & seats', '/admin/admissions/cycles', 'admissions.cycles.view', 'P2', 'List', 'Admission cycles, programme seats and quotas.', { status: 'live' }),
          page('A-303', 'Admissions setup', '/admin/admissions/setup', 'admissions.setup.view', 'P2', 'Form', 'Quotas, eligibility rules, merit formulas and required documents.', { status: 'live' }),
        ],
      },
      {
        key: 'students', label: 'Students', icon: Users,
        children: [
          page('A-401', 'All students', '/admin/students', 'students.students.view', 'P2', 'List', 'Student records with a 360° profile: academics, attendance, results, fees, holds, requests and documents.', { end: true, status: 'live' }),
          page('A-412', 'Term activation', '/admin/students/term-activation', 'students.term-activation.view', 'P2', 'Workflow', 'Activate continuing students for a term before registration; numbers their semester.', { status: 'live' }),
          page('A-411', 'Import students', '/admin/students/import', 'students.imports.create', 'P2', 'Wizard', 'Bring existing students from the previous system with all-or-nothing validation.', { status: 'live' }),
          page('A-404', 'Requests', '/admin/students/status-requests', 'students.status-requests.view', 'P2', 'List', 'Freeze, withdrawal and readmission requests, and programme transfers.', { status: 'live' }),
          page('A-410', 'Letters', '/admin/students/letters', 'students.letters.view', 'P2', 'List', 'Bonafide, character and other letters: requests, fees, issue and the letter texts.', { status: 'live' }),
          page('A-406', 'Holds', '/admin/students/holds', 'students.holds.view', 'P2', 'List', 'Finance, library and discipline holds that block registration or results.', { status: 'live' }),
          page('A-407', 'Discipline cases', '/admin/students/discipline', 'students.discipline-cases.view', 'P2', 'List', 'Cases, hearings and outcomes.', { status: 'live' }),
          page('A-408', 'ID cards', '/admin/students/id-cards', 'students.id-cards.view', 'P2', 'List', 'Print and reissue student ID cards.', { status: 'live' }),
          page('A-413', 'Final projects', '/admin/students/projects', 'students.projects.view', 'P2', 'List', 'Final year projects and theses with their supervisors.', { status: 'live' }),
          page('A-409', 'Clearance', '/admin/students/clearance', 'students.clearance.view', 'P2', 'List', 'Departmental clearance before degree issue.', { status: 'live' }),
        ],
      },
    ],
  },
  {
    title: 'Operations',
    items: [
      {
        key: 'campus', label: 'Campus', icon: Building2,
        children: [
          page('A-101', 'Buildings', '/admin/campus/buildings', 'campus.buildings.view', 'P1', 'List', 'Every building on the single campus with photo, type, floors, rooms, seats and utilisation. Add new buildings as the university expands; floors are generated automatically.', { status: 'live' }),
          page('A-105', 'Rooms', '/admin/campus/rooms', 'campus.rooms.view', 'P1', 'List', 'All rooms across buildings with type, capacity, exam capacity, features and status. Bulk-add room ranges per floor with conflict preview.', { status: 'live' }),
          page('A-108', 'Room bookings', '/admin/campus/room-bookings', 'campus.room-bookings.view', 'P1', 'Calendar', 'One booking engine shared by timetable, exams, admission tests and events — clash detection, approvals and a room-by-day calendar.', { status: 'live' }),
          page('A-109', 'Maintenance', '/admin/campus/maintenance', 'campus.maintenance.view', 'P1', 'Board', 'Maintenance tickets on a board (open → in progress → resolved); rooms under maintenance are blocked from booking.', { status: 'live' }),
          page('A-110', 'Assets', '/admin/campus/assets', 'campus.assets.view', 'P1', 'List', 'Furniture and equipment per room with tags and condition.', { status: 'live' }),
        ],
      },
      {
        key: 'finance', label: 'Finance', icon: Wallet,
        children: [
          page('A-601', 'Finance overview', '/admin/finance', 'finance.invoices.view', 'P3', 'Dashboard', 'Billed, collected and outstanding this term, collection rate and receivables ageing.', { end: true, status: 'live' }),
          page('A-602', 'Fee setup', '/admin/finance/fee-setup', 'finance.fee-setup.view', 'P3', 'Form', 'Fee structures (versioned, approved by a second person), fee heads, policies, banks and voucher templates.', { status: 'live' }),
          page('A-603', 'Vouchers & invoices', '/admin/finance/invoices', 'finance.invoices.view', 'P3', 'List', 'Fee vouchers per term and Admissions challans; bill a term; print in five templates.', { status: 'live' }),
          page('A-614', 'Student accounts', '/admin/finance/accounts', 'finance.invoices.view', 'P3', 'Detail', 'Statement of account per student with open vouchers, holds and awards.', { status: 'live' }),
          page('A-604', 'Payments', '/admin/finance/payments', 'finance.payments.view', 'P3', 'List', 'Payments received with verification and receipts.', { status: 'live' }),
          page('A-605', 'Reconciliation', '/admin/finance/reconciliation', 'finance.reconciliation.view', 'P3', 'List', 'Import the bank / 1Bill / Kuickpay settlement file and match it to vouchers.', { status: 'live' }),
          page('A-606', 'Scholarships', '/admin/finance/scholarships', 'finance.scholarships.view', 'P3', 'List', 'Scholarship schemes, applications, awards and renewals.', { status: 'live' }),
          page('A-608', 'Refunds', '/admin/finance/refunds', 'finance.refunds.view', 'P3', 'List', 'Refunds on the HEC schedule: request, approve, pay — three people.', { status: 'live' }),
          page('A-607', 'Fines', '/admin/finance/fines', 'finance.fines.view', 'P3', 'List', 'Student fines and waivers.', { status: 'live' }),
          page('A-610', 'Budgets', '/admin/finance/budgets', 'finance.budgets.view', 'P3', 'List', 'Fiscal-year budgets and spending.', { status: 'live' }),
          page('A-611', 'Vendors', '/admin/finance/vendors', 'finance.vendors.view', 'P3', 'List', 'Vendor register with open payables.', { status: 'live' }),
          page('A-615', 'Purchase orders', '/admin/finance/purchase-orders', 'finance.vendors.view', 'P3', 'List', 'Orders to vendors: approve, receive goods, bill.', { status: 'live' }),
          page('A-613', 'Vendor bills', '/admin/finance/bills', 'finance.vendors.view', 'P3', 'List', 'Draft and approved vendor bills.', { status: 'live' }),
          page('A-609', 'Accounting', '/admin/finance/accounting', 'finance.journals.view', 'P3', 'List', 'Journals, chart of accounts and fiscal periods.', { status: 'live' }),
          page('A-612', 'Finance reports', '/admin/finance/reports', 'finance.reports.view', 'P3', 'List', 'Trial balance, statements, receivables aging, defaulters, collections and scholarship reports.', { status: 'live' }),
        ],
      },
      {
        key: 'hr', label: 'Human resources', icon: UserCog,
        children: [
          { ...page('A-701', 'HR dashboard', '/admin/hr', 'hr.employees.view', 'P3', 'Dashboard', 'Headcount, today’s attendance, alerts (contracts, leave, onboarding), cadres and last payroll.', { end: true }), status: 'live' },
          { ...page('A-702', 'Employees', '/admin/hr/employees', 'hr.employees.view', 'P3', 'List', 'Directory of faculty and staff; each row opens the service record (A-704).'), status: 'live' },
          { ...page('A-705', 'Recruitment', '/admin/hr/recruitment', 'hr.recruitment.view', 'P3', 'Board', 'Vacancies on the careers page and the selection pipeline through Hire.'), status: 'live' },
          { ...page('A-706', 'Onboarding', '/admin/hr/onboarding', 'hr.onboarding.view', 'P3', 'Board', 'Joining checklists with day count; activation after the joining gate.'), status: 'live' },
          { ...page('A-707', 'Contracts', '/admin/hr/contracts', 'hr.contracts.view', 'P3', 'List', 'Contract register with 60-day expiry warnings and renewal.'), status: 'live' },
          { ...page('A-708', 'Leave', '/admin/hr/leave', 'hr.leave-requests.view', 'P3', 'List', 'Requests with balance, department overlap and classes affected; balances grid.'), status: 'live' },
          { ...page('A-709', 'Attendance', '/admin/hr/attendance', 'hr.attendance.view', 'P3', 'Grid', 'Monthly register (employee × day), late after 09:15, holidays from the Academic calendar.'), status: 'live' },
          { ...page('A-710', 'Payroll', '/admin/hr/payroll', 'hr.payroll-runs.view', 'P3', 'Wizard', 'Monthly runs: calculate, review variances, second-person approval, post to Finance.'), status: 'live' },
          { ...page('A-711', 'Appraisals', '/admin/hr/appraisals', 'hr.appraisals.view', 'P3', 'List', 'Yearly reviews rated 1–5 on teaching, research, service and conduct.'), status: 'live' },
          { ...page('A-712', 'Training', '/admin/hr/training', 'hr.training.view', 'P3', 'List', 'Development programmes, seats and nominations.'), status: 'live' },
          { ...page('A-713', 'Separations', '/admin/hr/separations', 'hr.separations.view', 'P3', 'Workflow', 'Approval, office clearances, settlement and access revocation.'), status: 'live' },
          { ...page('A-714', 'HR setup', '/admin/hr/setup', 'hr.setup.view', 'P3', 'Form', 'Designations with BPS and teaching load; leave types.'), status: 'live' },
        ],
      },
      {
        key: 'services', label: 'Campus services', icon: Library,
        children: [
          page('A-801', 'Library catalogue', '/admin/library', 'library.catalogue.view', 'P5', 'List', 'Titles and copies with shelf locations.', { section: 'Library', end: true, status: 'live' }),
          page('A-802', 'Library desk', '/admin/library/circulation', 'library.circulation.view', 'P5', 'List', 'Issue, return, renew, reservations and fines.', { section: 'Library', status: 'live' }),
          page('A-811', 'Hostels & beds', '/admin/hostel', 'hostel.hostels.view', 'P5', 'Grid', 'Hostel buildings with a room and bed map.', { section: 'Hostel', end: true, icon: BedDouble, status: 'live' }),
          page('A-812', 'Residents', '/admin/hostel/applications', 'hostel.applications.view', 'P5', 'List', 'Applications and allocations.', { section: 'Hostel', icon: BedDouble, status: 'live' }),
          page('A-821', 'Transport', '/admin/transport', 'transport.routes.view', 'P5', 'List', 'Routes with stops, vehicles and student subscriptions.', { section: 'Transport', icon: Bus, status: 'live' }),
        ],
      },
    ],
  },
  {
    title: 'Engagement',
    items: [
      {
        key: 'website', label: 'Website', icon: Newspaper,
        children: [
          page('A-901', 'Pages', '/admin/website/pages', 'content.pages.view', 'P1', 'List', 'Static pages of the public website.', { status: 'live' }),
          page('A-902', 'News & events', '/admin/website/posts', 'content.posts.view', 'P1', 'List', 'News articles and events with publishing schedule.', { status: 'live' }),
          page('A-903', 'Banners, FAQs & people', '/admin/website/content', 'content.banners.view', 'P1', 'List', 'Home banners, FAQs, leadership profiles and the media library.', { status: 'live' }),
          page('A-904', 'Contact messages', '/admin/website/messages', 'content.contact-messages.view', 'P1', 'List', 'Messages sent from the website contact form, with status and reply tracking.', { status: 'live' }),
        ],
      },
      {
        key: 'comms', label: 'Communication', icon: Megaphone,
        children: [
          page('A-911', 'Announcements', '/admin/comms/announcements', 'comms.announcements.view', 'P5', 'Form', 'Announcements to students and employees, by department, programme and batch.', { status: 'live' }),
          page('A-913', 'Support tickets', '/admin/comms/tickets', 'comms.tickets.view', 'P5', 'Inbox', 'Questions of students to each office, with answers, internal notes and files.', { status: 'live' }),
        ],
      },
      { id: 'A-921', label: 'Reports', to: '/admin/reports', icon: BarChart3, permission: 'reports.catalogue.view', phase: 'P5', template: 'Catalogue', status: 'live', summary: 'Reports of every module with filters, a chart, Excel, CSV and print.' },
    ],
  },
  {
    title: 'Administration',
    items: [
      {
        key: 'settings', label: 'Settings', icon: Settings,
        children: [
          page('A-951', 'Institution', '/admin/settings', 'settings.institution.view', 'P1', 'Form', 'Name, logo, contacts, social links and public website settings.', { end: true, status: 'live' }),
          page('A-952', 'Numbers', '/admin/settings/sequences', 'settings.sequences.view', 'P1', 'List', 'Formats for registration numbers, invoice numbers and references.', { status: 'live' }),
          page('A-953', 'Documents', '/admin/settings/templates', 'settings.document-templates.view', 'P1', 'List', 'Email and document templates (offer letters, challans, transcripts).', { status: 'live' }),
          page('A-954', 'Academic rules', '/admin/settings/system', 'settings.system.view', 'P1', 'Form', 'Security, session and integration settings.', { status: 'live' }),
        ],
      },
      {
        key: 'access', label: 'Security & access', icon: ShieldCheck,
        children: [
          page('A-960', 'Security center', '/admin/access/security', 'access.audit-logs.view', 'P1', 'Dashboard', 'Security posture score, controls in force, sign-in activity, live sessions, locked accounts and security events — on one page.', { status: 'live' }),
          page('A-961', 'Users', '/admin/access/users', 'access.users.view', 'P1', 'List', 'Staff and admin accounts, scoped role assignments, lock/unlock and password resets.', { status: 'live' }),
          page('A-962', 'Roles', '/admin/access/roles', 'access.roles.view', 'P1', 'Editor', 'System and custom roles with a permission matrix by module, resource and action.', { status: 'live' }),
          page('A-963', 'Permissions', '/admin/access/permissions', 'access.permissions.view', 'P1', 'List', 'The permission catalogue (read-only) and which roles hold each code.', { status: 'live' }),
          page('A-964', 'Sessions', '/admin/access/sessions', 'access.sessions.view', 'P1', 'List', 'Active sessions across portals with device, IP and last seen — revoke any session.', { status: 'live' }),
          page('A-965', 'Audit log', '/admin/access/audit-log', 'access.audit-logs.view', 'P1', 'List', 'Append-only record of sign-ins, changes and approvals with before/after values.', { icon: Activity, status: 'live' }),
        ],
      },
    ],
  },
  {
    title: 'Help',
    items: [
      {
        key: 'manual', label: 'User manual', icon: BookMarked,
        children: [
          page('A-981', 'Software features', '/admin/manual/software-features', 'manual.software-features.view', 'P5', 'List', 'Every feature of the system, grouped by module.', { status: 'live' }),
          page('A-982', 'System flow', '/admin/manual/system-flow', 'manual.system-flow.view', 'P5', 'Map', 'How the modules connect.', { status: 'live' }),
          page('A-983', 'Modules flows', '/admin/manual/modules-flows', 'manual.modules-flows.view', 'P5', 'Map', 'The steps of each feature, with example forms.', { status: 'live' }),
          page('A-984', 'System features details', '/admin/manual/system-features-details', 'manual.system-features-details.view', 'P5', 'BookOpen', 'Illustrated guide to the system, its modules and common workflows.', { status: 'live' }),
          page('A-985', 'Database flow', '/admin/manual/database', 'manual.database.view', 'P5', 'Map', 'Every table and how the tables are joined.', { status: 'live' }),
        ],
      },
    ],
  },
];

const isModule = (entry) => Array.isArray(entry.children);

/*
 * Page groups (docs/13 §1, v2.1). A module shows its GROUPS as the top tab bar; a group with several pages becomes ONE
 * page whose header carries segmented tabs (e.g. Academics → Structure → Faculties | Departments | Programmes).
 * Pages not listed here form a group of their own. `tab: false` pages (forms) belong to a group but get no tab.
 */
const GROUPS = {
  'Course registration': ['A-241', 'A-242', 'A-243'], Attendance: ['A-244'],
  'Exam conduct': ['A-501', 'A-508', 'A-502'], Results: ['A-503', 'A-504'], 'Records & graduation': ['A-505', 'A-506', 'A-507'],
  Intake: ['A-304', 'A-306'], Assessment: ['A-307', 'A-308', 'A-309'], Decisions: ['A-310', 'A-312'], 'Admissions setup': ['A-302', 'A-303'],
  'Student records': ['A-401', 'A-412', 'A-411', 'A-408'], Requests: ['A-404', 'A-409'], 'Holds & discipline': ['A-406', 'A-407'],
  Facilities: ['A-101', 'A-105', 'A-110'], 'Campus operations': ['A-108', 'A-109'],
  Billing: ['A-602', 'A-603', 'A-604', 'A-614', 'A-605'], 'Student aid': ['A-606', 'A-608', 'A-607'], Accounting: ['A-609', 'A-610', 'A-611', 'A-615', 'A-613'],
  People: ['A-702', 'A-703', 'A-706', 'A-707', 'A-713'], 'Time & leave': ['A-708', 'A-709'], Development: ['A-711', 'A-712'],
  Content: ['A-901', 'A-902', 'A-903'],
  Settings: ['A-951', 'A-952', 'A-953', 'A-954'], Accounts: ['A-961', 'A-964'], 'Roles & permissions': ['A-962', 'A-963'],
};
const groupOfPage = Object.fromEntries(Object.entries(GROUPS).flatMap(([label, ids]) => ids.map((id) => [id, label])));
for (const section of adminNav) for (const entry of section.items) {
  if (!isModule(entry)) continue;
  for (const child of entry.children) {
    child.section ??= groupOfPage[child.id];
    if (child.id === 'A-703') child.tab = false;
  }
}

/** A module's pages as ordered groups: [{ key, label, to, items }] — groups appear in the order of their first page. */
export function groupsOf(module) {
  const groups = new Map();
  for (const child of module.children) {
    const label = child.section ?? child.label;
    if (groups.has(label)) groups.get(label).items.push(child);
    else groups.set(label, { key: `${module.key}:${label}`, label, to: child.to, items: [child] });
  }
  return [...groups.values()];
}

/** Every page, flattened: `group` is the module (or section) it belongs to; children inherit their module's icon. */
export const allNavItems = adminNav.flatMap((section) => section.items.flatMap((entry) => (isModule(entry)
  ? entry.children.map((child) => ({ ...child, icon: child.icon ?? entry.icon, group: entry.label, moduleKey: entry.key }))
  : [{ ...entry, group: section.title }])));

/** The nav item a path belongs to (exact match first, then longest prefix). */
export function findNavItem(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/admin';
  return allNavItems.find((item) => item.to === path)
    ?? allNavItems.filter((item) => item.to !== '/admin' && path.startsWith(`${item.to}/`)).sort((a, b) => b.to.length - a.to.length)[0];
}

/** Sidebar the signed-in user may see: hidden pages dropped, then empty modules, then empty sections. */
export const navFor = (me, can) => adminNav
  .map((section) => ({
    ...section,
    items: section.items
      .map((entry) => (isModule(entry) ? { ...entry, children: entry.children.filter((child) => can(me, child.permission)) } : entry))
      .filter((entry) => (isModule(entry) ? entry.children.length > 0 : can(me, entry.permission))),
  }))
  .filter((section) => section.items.length > 0);

export { isModule };
