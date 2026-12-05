import type { ComponentType } from 'react';
import { ArrowRightLeft, Banknote, BarChart3, Award, BookOpen, BriefcaseBusiness, Bus, CalendarCheck, CalendarDays, ClipboardCheck, ClipboardList, CreditCard, DoorOpen, FileBarChart2, FileText, GraduationCap, Landmark, Layers, LayoutDashboard, Library, MessageSquare, Monitor, PencilLine, Presentation, Receipt, Route, School, Settings2, ShieldCheck, Target, UserCheck, UserCog, UserPlus, UserRound, Users, Wallet, Wrench, BedDouble, Building2 } from 'lucide-react';
import { paths } from '@/routes/paths';

export type NavIcon = ComponentType<{ className?: string }>;

export interface NavLink {
  id: string;
  kind: 'link';
  label: string;
  shortLabel?: string;
  path: string;
  icon?: NavIcon;
  count?: number;
  badge?: string;
  permission?: string;
}

export interface NavGroup {
  id: string;
  kind: 'group';
  label: string;
  shortLabel?: string;
  icon?: NavIcon;
  interactive?: boolean;
  children: NavItem[];
}

export interface AcademicNavItem {
  group: string;
  label: string;
  route: string;
  permission: string;
  icon?: NavIcon;
}

export type NavItem = NavLink | NavGroup;

export interface NavSection {
  key: string;
  groupLabel?: string;
  items: NavItem[];
}

export const academicSidebarConfig: AcademicNavItem[] = [
  { group: 'Academic Structure', label: 'Faculties', route: paths.admin.academic.faculties, permission: 'academic.faculty.view', icon: Building2 },
  { group: 'Academic Structure', label: 'Departments', route: paths.admin.academic.departments, permission: 'academic.department.view', icon: Building2 },
  { group: 'Academic Structure', label: 'Programs', route: '/admin/academic/programs', permission: 'academic.program.view', icon: GraduationCap },
  { group: 'Academic Structure', label: 'Specializations', route: paths.admin.academic.specializations, permission: 'academic.specialization.view', icon: Target },
  { group: 'Curriculum', label: 'Course Catalog', route: paths.admin.academic.courses, permission: 'academic.course.view', icon: BookOpen },
  { group: 'Curriculum', label: 'Curricula', route: paths.admin.academic.curricula, permission: 'academic.curriculum.view', icon: Library },
  { group: 'Curriculum', label: 'Prerequisites', route: paths.admin.academic.prerequisites, permission: 'academic.prerequisite.view', icon: Route },
  { group: 'Academic Calendar', label: 'Academic Years', route: paths.admin.academic.academicYears, permission: 'academic.academic_year.view', icon: CalendarDays },
  { group: 'Academic Calendar', label: 'Terms', route: paths.admin.academic.terms, permission: 'academic.term.view', icon: CalendarCheck },
  { group: 'Teaching Operations', label: 'Course Offerings', route: paths.admin.academic.offerings, permission: 'academic.offering.view', icon: BookOpen },
  { group: 'Teaching Operations', label: 'Sections', route: paths.admin.academic.sections, permission: 'academic.section.view', icon: Users },
  { group: 'Teaching Operations', label: 'Instructor Assignment', route: paths.admin.academic.instructors, permission: 'academic.section_instructor.view', icon: UserPlus },
  { group: 'Teaching Operations', label: 'Timetable and Rooms', route: paths.admin.academic.timetable, permission: 'academic.timetable.view', icon: CalendarDays },
  { group: 'Students and Registration', label: 'Batches', route: '/admin/academic/batches', permission: 'academic.batch.view', icon: Users },
  { group: 'Students and Registration', label: 'Registration Windows', route: paths.admin.academic.registrationWindows, permission: 'academic.registration_window.view', icon: CalendarCheck },
  { group: 'Students and Registration', label: 'Add/Drop Requests', route: paths.admin.academic.addDrop, permission: 'academic.add_drop.view', icon: ClipboardList },
  { group: 'Students and Registration', label: 'Advisor Approvals', route: paths.admin.academic.advisorApprovals, permission: 'academic.advisor_approval.view', icon: UserCheck },
  { group: 'Assessment and Results', label: 'Grading Scheme', route: '/admin/academic/grading-schemes', permission: 'academic.grading_scheme.view', icon: Award },
  { group: 'Assessment and Results', label: 'Marks and Result Processing', route: paths.admin.academic.results, permission: 'academic.result.view', icon: BarChart3 },
  { group: 'Assessment and Results', label: 'Result Approval and Publishing', route: paths.admin.academic.resultApproval, permission: 'academic.result_approval.view', icon: ClipboardCheck },
  { group: 'Assessment and Results', label: 'Transcripts and Degree Audit', route: paths.admin.academic.transcripts, permission: 'academic.transcript.view', icon: GraduationCap },
  { group: 'Public Catalog', label: 'Program Offerings', route: paths.admin.academic.programOfferings, permission: 'academic.program_offering.view', icon: ClipboardList },
  { group: 'Public Catalog', label: 'Program and Course Pages', route: paths.admin.academic.catalogPages, permission: 'academic.catalog_page.view', icon: BookOpen },
  { group: 'Public Catalog', label: 'Publishing Queue', route: paths.admin.academic.publishingQueue, permission: 'academic.publishing.view', icon: Receipt },
];

function academicNavigation(): NavItem[] {
  const groups = new Map<string, NavGroup>();
  const groupIcons: Record<string, NavIcon> = {
    'Academic Structure': Layers,
    Curriculum: BookOpen,
    'Academic Calendar': CalendarDays,
    'Teaching Operations': Presentation,
    'Students and Registration': Users,
    'Assessment and Results': BarChart3,
    'Public Catalog': Monitor,
  };
  for (const item of academicSidebarConfig) {
    const group = groups.get(item.group) ?? { id: `academic-${item.group.toLowerCase().replaceAll(' ', '-')}`, kind: 'group' as const, label: item.group, icon: groupIcons[item.group], children: [] };
    group.children.push({ id: `academic-${item.route}`, kind: 'link', label: item.label, path: item.route, icon: item.icon, permission: item.permission });
    groups.set(item.group, group);
  }
  return [...groups.values()];
}

function admissionNavigation(): NavItem[] {
  const group = (id: string, label: string, icon: NavIcon, children: NavLink[]): NavGroup => ({ id, kind: 'group', label, icon, children });
  return [
    { id: 'admission-dashboard', kind: 'link', label: 'Admission Dashboard', path: paths.admin.admission.dashboard, icon: LayoutDashboard, permission: 'admission.dashboard.view' },
    group('admission-setup', 'Admission Setup', Settings2, [
      { id: 'admission-cycles', kind: 'link', label: 'Admission Cycles', path: paths.admin.admission.cycles, icon: CalendarDays, permission: 'admission.cycle.view' },
      { id: 'admission-program-seats', kind: 'link', label: 'Program Seats and Quotas', path: paths.admin.admission.programSeats, icon: Layers, permission: 'admission.program_seat.view' },
      { id: 'admission-eligibility-rules', kind: 'link', label: 'Eligibility Rules', path: paths.admin.admission.eligibilityRules, icon: ClipboardCheck, permission: 'admission.eligibility.view' },
      { id: 'admission-merit-formulas', kind: 'link', label: 'Merit Formulas', path: paths.admin.admission.meritFormulas, icon: Target, permission: 'admission.merit_formula.view' },
      { id: 'admission-document-checklists', kind: 'link', label: 'Document Checklists', path: paths.admin.admission.documentChecklists, icon: ClipboardList, permission: 'admission.document_checklist.view' },
      { id: 'admission-fee-setup', kind: 'link', label: 'Application Fee Setup', path: paths.admin.admission.feeSetup, icon: Wallet, permission: 'admission.fee_setup.view' },
    ]),
    group('admission-applications', 'Applications', Users, [
      { id: 'admission-applicants', kind: 'link', label: 'Applicants', path: paths.admin.admission.applicants, icon: UserRound, permission: 'admission.applicant.view' },
      { id: 'admission-applications-list', kind: 'link', label: 'Applications', path: paths.admin.admission.applications, icon: FileText, permission: 'admission.application.view' },
      { id: 'admission-scrutiny', kind: 'link', label: 'Document Scrutiny', path: paths.admin.admission.scrutiny, icon: ClipboardCheck, permission: 'admission.document.view' },
      { id: 'admission-leads', kind: 'link', label: 'Inquiries and Leads', path: paths.admin.admission.leads, icon: MessageSquare, permission: 'admission.lead.view' },
    ]),
    group('admission-tests-interviews', 'Tests and Interviews', Presentation, [
      { id: 'admission-tests', kind: 'link', label: 'Test Sessions and Venues', path: paths.admin.admission.tests, icon: CalendarCheck, permission: 'admission.test.view' },
      { id: 'admission-roll-slips', kind: 'link', label: 'Roll No. Slips', path: paths.admin.admission.rollSlips, icon: Receipt, permission: 'admission.test.view' },
      { id: 'admission-test-marks', kind: 'link', label: 'Test Marks Entry', path: paths.admin.admission.testMarks, icon: PencilLine, permission: 'admission.test_marks.view' },
      { id: 'admission-interviews', kind: 'link', label: 'Interviews', path: paths.admin.admission.interviews, icon: Users, permission: 'admission.interview.view' },
    ]),
    group('admission-merit-offers', 'Merit and Offers', Award, [
      { id: 'admission-merit-lists', kind: 'link', label: 'Merit Lists', path: paths.admin.admission.meritLists, icon: BarChart3, permission: 'admission.merit.view' },
      { id: 'admission-offers', kind: 'link', label: 'Offers and Letters', path: paths.admin.admission.offers, icon: FileText, permission: 'admission.offer.view' },
      { id: 'admission-waitlist', kind: 'link', label: 'Waitlist and Seat Movement', path: paths.admin.admission.waitlist, icon: ArrowRightLeft, permission: 'admission.waitlist.view' },
    ]),
    group('admission-fee-enrollment', 'Fee and Enrollment', Wallet, [
      { id: 'admission-payments', kind: 'link', label: 'Application Payments', path: paths.admin.admission.payments, icon: CreditCard, permission: 'admission.payment.view' },
      { id: 'admission-challans', kind: 'link', label: 'Fee Challans', path: paths.admin.admission.challans, icon: Banknote, permission: 'admission.challan.view' },
      { id: 'admission-enrollment', kind: 'link', label: 'Enrollment', path: paths.admin.admission.enrollment, icon: GraduationCap, permission: 'admission.enrollment.view' },
    ]),
    group('admission-support-reports', 'Support and Reports', FileBarChart2, [
      { id: 'admission-grievances', kind: 'link', label: 'Applicant Grievances', path: paths.admin.admission.grievances, icon: MessageSquare, permission: 'admission.grievance.view' },
      { id: 'admission-reports', kind: 'link', label: 'Admission Reports', path: paths.admin.admission.reports, icon: FileBarChart2, permission: 'admission.report.view' },
    ]),
  ];
}

function sisNavigation(): NavItem[] {
  const group = (id: string, label: string, icon: NavIcon, children: NavLink[]): NavGroup => ({ id, kind: 'group', label, icon, children });
  return [
    { id: 'sis-dashboard', kind: 'link', label: 'SIS Dashboard', path: paths.admin.sis.dashboard, icon: LayoutDashboard, permission: 'sis.dashboard.view' },
    group('sis-student-records', 'Student Records', Users, [
      { id: 'sis-students', kind: 'link', label: 'Students', path: paths.admin.sis.students, icon: UserRound, permission: 'sis.student.view' },
      { id: 'sis-guardians', kind: 'link', label: 'Guardians and Contacts', path: paths.admin.sis.guardians, icon: Users, permission: 'sis.guardian.view' },
      { id: 'sis-documents', kind: 'link', label: 'Student Documents', path: paths.admin.sis.documents, icon: FileText, permission: 'sis.document.view' },
      { id: 'sis-corrections', kind: 'link', label: 'Data Correction Requests', path: paths.admin.sis.corrections, icon: PencilLine, permission: 'sis.correction.view' },
    ]),
    group('sis-enrollment-setup', 'Enrollment Setup', Settings2, [
      { id: 'sis-number-rules', kind: 'link', label: 'Number and ID Rules', path: paths.admin.sis.numberRules, icon: Receipt, permission: 'sis.number_rule.view' },
      { id: 'sis-allocation', kind: 'link', label: 'Batch and Section Allocation', path: paths.admin.sis.allocation, icon: Layers, permission: 'sis.allocation.view' },
      { id: 'sis-imports', kind: 'link', label: 'Bulk Import and Update', path: paths.admin.sis.imports, icon: ClipboardList, permission: 'sis.import.view' },
    ]),
    group('sis-student-lifecycle', 'Student Lifecycle', ArrowRightLeft, [
      { id: 'sis-status-changes', kind: 'link', label: 'Status Changes', path: paths.admin.sis.statusChanges, icon: ArrowRightLeft, permission: 'sis.status_change.view' },
      { id: 'sis-transfers', kind: 'link', label: 'Program and Section Transfers', path: paths.admin.sis.transfers, icon: Route, permission: 'sis.transfer.view' },
      { id: 'sis-standing', kind: 'link', label: 'Academic Standing', path: paths.admin.sis.standing, icon: GraduationCap, permission: 'sis.standing.view' },
      { id: 'sis-clearance', kind: 'link', label: 'Graduation and Clearance', path: paths.admin.sis.clearance, icon: Award, permission: 'sis.clearance.view' },
    ]),
    group('sis-student-services', 'Student Services', ShieldCheck, [
      { id: 'sis-holds', kind: 'link', label: 'Student Holds', path: paths.admin.sis.holds, icon: ShieldCheck, permission: 'sis.hold.view' },
      { id: 'sis-id-cards', kind: 'link', label: 'ID Cards', path: paths.admin.sis.idCards, icon: CreditCard, permission: 'sis.id_card.view' },
      { id: 'sis-medical', kind: 'link', label: 'Medical Records', path: paths.admin.sis.medical, icon: FileText, permission: 'sis.medical.view' },
      { id: 'sis-discipline', kind: 'link', label: 'Disciplinary Cases', path: paths.admin.sis.discipline, icon: ShieldCheck, permission: 'sis.discipline.view' },
      { id: 'sis-scholarships', kind: 'link', label: 'Scholarship Records', path: paths.admin.sis.scholarships, icon: Award, permission: 'sis.scholarship.view' },
    ]),
    group('sis-access-reports', 'Access and Reports', FileBarChart2, [
      { id: 'sis-guardian-access', kind: 'link', label: 'Guardian Portal Access', path: paths.admin.sis.guardianAccess, icon: UserCheck, permission: 'sis.guardian_access.view' },
      { id: 'sis-reports', kind: 'link', label: 'SIS Reports', path: paths.admin.sis.reports, icon: FileBarChart2, permission: 'sis.report.view' },
      { id: 'sis-access-log', kind: 'link', label: 'Record Access Log', path: paths.admin.sis.accessLog, icon: ClipboardList, permission: 'sis.access_log.view' },
    ]),
  ];
}

export const sidebarCatalog: NavSection[] = [
  {
    key: 'workspace',
    groupLabel: 'APPLICATION WORKSPACES',
    items: [
      { id: 'dashboard', kind: 'link', label: 'Application Workspace', shortLabel: 'Overview', path: paths.admin.dashboard, icon: LayoutDashboard },
      { id: 'academic-module', kind: 'group', label: 'Academic Module', shortLabel: 'Academics', icon: School, children: [{ id: 'academic-dashboard', kind: 'link', label: 'Academic Dashboard', path: paths.admin.academic.dashboard, icon: LayoutDashboard }, ...academicNavigation()] },
      {
        id: 'admission-module', kind: 'group', label: 'Admission Module', shortLabel: 'Admission', icon: ClipboardList, children: admissionNavigation(),
      },
      { id: 'administration', kind: 'group', label: 'Campus Administration', shortLabel: 'Admin', icon: Building2, children: [
        { id: 'administration-dashboard', kind: 'link', label: 'Administration Dashboard', path: '/admin/administration', icon: LayoutDashboard },
        { id: 'administration-buildings', kind: 'link', label: 'Buildings & Blocks', path: '/admin/administration/buildings', icon: Building2 },
        { id: 'administration-rooms', kind: 'link', label: 'Rooms & Spaces', path: '/admin/administration/rooms', icon: DoorOpen },
        { id: 'administration-assets', kind: 'link', label: 'Campus Assets', path: '/admin/administration/assets', icon: ClipboardList },
        { id: 'administration-maintenance', kind: 'link', label: 'Maintenance Requests', path: '/admin/administration/maintenance', icon: Wrench },
        { id: 'administration-security', kind: 'link', label: 'Security & Incidents', path: '/admin/administration/security', icon: ShieldCheck },
        { id: 'administration-utilities', kind: 'link', label: 'Utilities & Services', path: '/admin/administration/utilities', icon: Settings2 },
      ] },
      { id: 'library-management', kind: 'group', label: 'Library Management', shortLabel: 'Library', icon: Library, children: [
        { id: 'library-dashboard', kind: 'link', label: 'Library Dashboard', path: '/admin/library', icon: LayoutDashboard },
        { id: 'library-catalogue', kind: 'link', label: 'Book Catalogue', path: '/admin/library/catalogue', icon: BookOpen },
        { id: 'library-circulation', kind: 'link', label: 'Issue & Returns', path: '/admin/library/circulation', icon: ClipboardCheck },
        { id: 'library-members', kind: 'link', label: 'Library Members', path: '/admin/library/members', icon: Users },
        { id: 'library-fines', kind: 'link', label: 'Fines & Overdues', path: '/admin/library/fines', icon: Receipt },
        { id: 'library-inventory', kind: 'link', label: 'Inventory & Acquisitions', path: '/admin/library/inventory', icon: ClipboardList },
      ] },
      { id: 'hostel-management', kind: 'group', label: 'Hostel Management', shortLabel: 'Hostels', icon: BedDouble, children: [
        { id: 'hostel-dashboard', kind: 'link', label: 'Hostel Dashboard', path: '/admin/hostel', icon: LayoutDashboard },
        { id: 'hostel-buildings', kind: 'link', label: 'Hostel Buildings', path: '/admin/hostel/buildings', icon: Building2 },
        { id: 'hostel-rooms', kind: 'link', label: 'Room Allocation', path: '/admin/hostel/rooms', icon: BedDouble },
        { id: 'hostel-residents', kind: 'link', label: 'Resident Records', path: '/admin/hostel/residents', icon: Users },
        { id: 'hostel-requests', kind: 'link', label: 'Complaints & Requests', path: '/admin/hostel/requests', icon: ClipboardList },
        { id: 'hostel-fees', kind: 'link', label: 'Hostel Charges', path: '/admin/hostel/fees', icon: CreditCard },
      ] },
      { id: 'transport-management', kind: 'group', label: 'Transport Management', shortLabel: 'Transport', icon: Bus, children: [
        { id: 'transport-dashboard', kind: 'link', label: 'Transport Dashboard', path: '/admin/transport', icon: LayoutDashboard },
        { id: 'transport-fleet', kind: 'link', label: 'Fleet & Vehicles', path: '/admin/transport/fleet', icon: Bus },
        { id: 'transport-routes', kind: 'link', label: 'Routes & Stops', path: '/admin/transport/routes', icon: Route },
        { id: 'transport-assignments', kind: 'link', label: 'Student Assignments', path: '/admin/transport/assignments', icon: Users },
        { id: 'transport-maintenance', kind: 'link', label: 'Vehicle Maintenance', path: '/admin/transport/maintenance', icon: Wrench },
        { id: 'transport-fuel', kind: 'link', label: 'Fuel & Expenses', path: '/admin/transport/fuel', icon: Receipt },
      ] },
      { id: 'finance', kind: 'group', label: 'Finance', shortLabel: 'Finance', icon: Landmark, children: [
        { id: 'finance-dashboard', kind: 'link', label: 'Finance Dashboard', path: paths.admin.finance, icon: LayoutDashboard },
        { id: 'finance-fees', kind: 'link', label: 'Fee Management', path: '/admin/finance/fees', icon: Receipt },
        { id: 'finance-billing', kind: 'link', label: 'Billing & Vouchers', path: '/admin/finance/billing', icon: FileText },
        { id: 'finance-payments', kind: 'link', label: 'Payments & Receipts', path: '/admin/finance/payments', icon: CreditCard },
        { id: 'finance-student-accounts', kind: 'link', label: 'Student Accounts', path: '/admin/finance/student-accounts', icon: Users },
        { id: 'finance-scholarships', kind: 'link', label: 'Scholarships & Concessions', path: '/admin/finance/scholarships', icon: GraduationCap },
        { id: 'finance-receivables', kind: 'link', label: 'Receivables', path: '/admin/finance/receivables', icon: Banknote },
        { id: 'finance-expenses', kind: 'link', label: 'Expenses & Procurement', path: '/admin/finance/expenses', icon: ClipboardList },
        { id: 'finance-vendors', kind: 'link', label: 'Vendor Management', path: '/admin/finance/vendors', icon: BriefcaseBusiness },
        { id: 'finance-payroll', kind: 'link', label: 'Payroll Disbursement', path: '/admin/finance/payroll', icon: Wallet },
        { id: 'finance-chart-of-accounts', kind: 'link', label: 'Chart of Accounts', path: '/admin/finance/chart-of-accounts', icon: BookOpen },
        { id: 'finance-general-ledger', kind: 'link', label: 'General Ledger', path: '/admin/finance/general-ledger', icon: BookOpen },
        { id: 'finance-journal-entries', kind: 'link', label: 'Journal Entries', path: '/admin/finance/journal-entries', icon: FileText },
        { id: 'finance-bank-accounts', kind: 'link', label: 'Bank & Cash Accounts', path: '/admin/finance/bank-accounts', icon: Landmark },
        { id: 'finance-financial-periods', kind: 'link', label: 'Financial Periods', path: '/admin/finance/financial-periods', icon: CalendarDays },
        { id: 'finance-reports', kind: 'link', label: 'Financial Reports', path: '/admin/finance/reports', icon: BarChart3 },
        { id: 'finance-audit-trail', kind: 'link', label: 'Audit Trail', path: '/admin/finance/audit-trail', icon: ShieldCheck },
        { id: 'finance-settings', kind: 'link', label: 'Finance Settings', path: '/admin/finance/settings', icon: Settings2 },
      ] },
      { id: 'hrms', kind: 'group', label: 'HRMS', icon: BriefcaseBusiness, children: [
        { id: 'hrms-dashboard', kind: 'link', label: 'Overview', path: paths.admin.hrms, icon: LayoutDashboard },
      { id: 'hrms-employees', kind: 'link', label: 'Employees', path: '/admin/hrms/employees/employee-directory', icon: Users },
      { id: 'hrms-employee-administration', kind: 'group', label: 'Employee Records', icon: UserCog, children: [
        { id: 'hrms-employees-designations-positions', kind: 'link', label: 'Positions & Designations', path: '/admin/hrms/employees/designations-positions' },
        { id: 'hrms-employees-employee-status', kind: 'link', label: 'Employment Status', path: '/admin/hrms/employees/employee-status' },
        { id: 'hrms-employees-reporting-hierarchy', kind: 'link', label: 'Reporting Lines', path: '/admin/hrms/employees/reporting-hierarchy' },
      ] },
      { id: 'hrms-recruitment', kind: 'group', label: 'Recruitment', icon: UserPlus, children: [
        { id: 'hrms-recruitment-approval-inbox', kind: 'link', label: 'HR Approval Inbox', path: '/admin/hrms/recruitment/approval-inbox' },
        { id: 'hrms-recruitment-requisitions', kind: 'link', label: 'Staffing Requisitions', path: '/admin/hrms/recruitment/staffing-requisitions' },
        { id: 'hrms-recruitment-candidate-shortlisting', kind: 'link', label: 'Candidate Pipeline', path: '/admin/hrms/recruitment/candidate-shortlisting' },
        { id: 'hrms-recruitment-interview-dashboard', kind: 'link', label: 'Assessments', path: '/admin/hrms/recruitment/interview-dashboard' },
        { id: 'hrms-recruitment-selection-board', kind: 'link', label: 'Selection Board', path: '/admin/hrms/recruitment/selection-board' },
        { id: 'hrms-recruitment-job-offers', kind: 'link', label: 'Job Offers', path: '/admin/hrms/recruitment/job-offers' },
        { id: 'hrms-recruitment-employee-onboarding', kind: 'link', label: 'Candidate Onboarding', path: '/admin/hrms/recruitment/employee-onboarding' },
      ] },
      { id: 'hrms-faculty', kind: 'group', label: 'Faculty & Academic Staff', icon: GraduationCap, children: [
        { id: 'hrms-faculty-faculty-directory', kind: 'link', label: 'Faculty Directory', path: '/admin/hrms/faculty/faculty-directory' },
        { id: 'hrms-faculty-faculty-form', kind: 'link', label: 'Create Faculty Record', path: '/admin/hrms/faculty/faculty-form' },
        { id: 'hrms-faculty-faculty-profile', kind: 'link', label: 'Faculty Profiles', path: '/admin/hrms/faculty/faculty-profile' },
        { id: 'hrms-faculty-academic-qualifications', kind: 'link', label: 'Academic Qualifications', path: '/admin/hrms/faculty/academic-qualifications' },
        { id: 'hrms-faculty-faculty-promotions', kind: 'link', label: 'Faculty Promotions', path: '/admin/hrms/faculty/faculty-promotions' },
        { id: 'hrms-faculty-faculty-workload', kind: 'link', label: 'Faculty Workload', path: '/admin/hrms/faculty/faculty-workload' },
        { id: 'hrms-faculty-publications-research', kind: 'link', label: 'Publications & Research', path: '/admin/hrms/faculty/publications-research' },
        { id: 'hrms-faculty-research-interests', kind: 'link', label: 'Research Interests', path: '/admin/hrms/faculty/research-interests' },
        { id: 'hrms-faculty-teaching-assignments', kind: 'link', label: 'Teaching Assignments', path: '/admin/hrms/faculty/teaching-assignments' },
      ] },
      { id: 'hrms-attendance', kind: 'group', label: 'Time & Leave', icon: CalendarCheck, children: [
        { id: 'hrms-attendance-attendance-dashboard', kind: 'link', label: 'Attendance Dashboard', path: '/admin/hrms/attendance/attendance-dashboard' },
        { id: 'hrms-attendance-attendance-leave-reports', kind: 'link', label: 'Attendance Leave Reports', path: '/admin/hrms/attendance/attendance-leave-reports' },
        { id: 'hrms-attendance-attendance-records', kind: 'link', label: 'Attendance Records', path: '/admin/hrms/attendance/attendance-records' },
        { id: 'hrms-attendance-attendance-regularization', kind: 'link', label: 'Attendance Regularization', path: '/admin/hrms/attendance/attendance-regularization' },
        { id: 'hrms-attendance-daily-attendance', kind: 'link', label: 'Daily Attendance', path: '/admin/hrms/attendance/daily-attendance' },
        { id: 'hrms-attendance-leave-application-details', kind: 'link', label: 'Leave Application Details', path: '/admin/hrms/attendance/leave-application-details' },
        { id: 'hrms-attendance-leave-applications', kind: 'link', label: 'Leave Applications', path: '/admin/hrms/attendance/leave-applications' },
        { id: 'hrms-attendance-leave-balances', kind: 'link', label: 'Leave Balances', path: '/admin/hrms/attendance/leave-balances' },
        { id: 'hrms-attendance-leave-policies', kind: 'link', label: 'Leave Policies', path: '/admin/hrms/attendance/leave-policies' },
        { id: 'hrms-attendance-shift-management', kind: 'link', label: 'Shift Management', path: '/admin/hrms/attendance/shift-management' },
      ] },
      { id: 'hrms-payroll', kind: 'group', label: 'Payroll', icon: Wallet, children: [
        { id: 'hrms-payroll-create-payroll-run', kind: 'link', label: 'Create Payroll Run', path: '/admin/hrms/payroll/create-payroll-run' },
        { id: 'hrms-payroll-employee-compensation', kind: 'link', label: 'Employee Compensation', path: '/admin/hrms/payroll/employee-compensation' },
        { id: 'hrms-payroll-payroll-components', kind: 'link', label: 'Payroll Components', path: '/admin/hrms/payroll/payroll-components' },
        { id: 'hrms-payroll-payroll-dashboard', kind: 'link', label: 'Payroll Dashboard', path: '/admin/hrms/payroll/payroll-dashboard' },
        { id: 'hrms-payroll-payroll-reports', kind: 'link', label: 'Payroll Reports', path: '/admin/hrms/payroll/payroll-reports' },
        { id: 'hrms-payroll-payroll-run-details', kind: 'link', label: 'Payroll Run Details', path: '/admin/hrms/payroll/payroll-run-details' },
        { id: 'hrms-payroll-payroll-runs', kind: 'link', label: 'Payroll Runs', path: '/admin/hrms/payroll/payroll-runs' },
        { id: 'hrms-payroll-payslips', kind: 'link', label: 'Payslips', path: '/admin/hrms/payroll/payslips' },
        { id: 'hrms-payroll-salary-structures', kind: 'link', label: 'Salary Structures', path: '/admin/hrms/payroll/salary-structures' },
        { id: 'hrms-payroll-tax-statutory', kind: 'link', label: 'Tax & Statutory', path: '/admin/hrms/payroll/tax-statutory' },
      ] },
      { id: 'hrms-contracts', kind: 'group', label: 'Contracts & Appointments', icon: FileText, children: [
        { id: 'hrms-contracts-contract-details', kind: 'link', label: 'Contract Details', path: '/admin/hrms/contracts/contract-details' },
        { id: 'hrms-contracts-contract-documents', kind: 'link', label: 'Contract Documents', path: '/admin/hrms/contracts/contract-documents' },
        { id: 'hrms-contracts-contract-renewals', kind: 'link', label: 'Contract Renewals', path: '/admin/hrms/contracts/contract-renewals' },
        { id: 'hrms-contracts-contract-reports', kind: 'link', label: 'Contract Reports', path: '/admin/hrms/contracts/contract-reports' },
        { id: 'hrms-contracts-contract-templates', kind: 'link', label: 'Contract Templates', path: '/admin/hrms/contracts/contract-templates' },
        { id: 'hrms-contracts-contracts-dashboard', kind: 'link', label: 'Contracts Dashboard', path: '/admin/hrms/contracts/contracts-dashboard' },
        { id: 'hrms-contracts-contracts-list', kind: 'link', label: 'Contracts List', path: '/admin/hrms/contracts/contracts-list' },
        { id: 'hrms-contracts-create-contract', kind: 'link', label: 'Create Contract', path: '/admin/hrms/contracts/create-contract' },
        { id: 'hrms-contracts-probation-reviews', kind: 'link', label: 'Probation Reviews', path: '/admin/hrms/contracts/probation-reviews' },
        { id: 'hrms-contracts-service-history', kind: 'link', label: 'Service History', path: '/admin/hrms/contracts/service-history' },
      ] },
      { id: 'hrms-performance', kind: 'group', label: 'Performance Management', icon: Target, children: [
        { id: 'hrms-performance-competencies', kind: 'link', label: 'Competencies', path: '/admin/hrms/performance/competencies' },
        { id: 'hrms-performance-create-performance-cycle', kind: 'link', label: 'Create Performance Cycle', path: '/admin/hrms/performance/create-performance-cycle' },
        { id: 'hrms-performance-development-plans', kind: 'link', label: 'Development Plans', path: '/admin/hrms/performance/development-plans' },
        { id: 'hrms-performance-feedback360', kind: 'link', label: '360 Feedback', path: '/admin/hrms/performance/feedback360' },
        { id: 'hrms-performance-goals-management', kind: 'link', label: 'Goals Management', path: '/admin/hrms/performance/goals-management' },
        { id: 'hrms-performance-performance-cycles', kind: 'link', label: 'Performance Cycles', path: '/admin/hrms/performance/performance-cycles' },
        { id: 'hrms-performance-performance-dashboard', kind: 'link', label: 'Performance Dashboard', path: '/admin/hrms/performance/performance-dashboard' },
        { id: 'hrms-performance-performance-reports', kind: 'link', label: 'Performance Reports', path: '/admin/hrms/performance/performance-reports' },
        { id: 'hrms-performance-performance-review-details', kind: 'link', label: 'Performance Review Details', path: '/admin/hrms/performance/performance-review-details' },
        { id: 'hrms-performance-performance-reviews', kind: 'link', label: 'Performance Reviews', path: '/admin/hrms/performance/performance-reviews' },
      ] },
      { id: 'hrms-reports-settings', kind: 'group', label: 'Reports & Administration', icon: Settings2, children: [
        { id: 'hrms-reports-settings-audit-logs', kind: 'link', label: 'Audit Logs', path: '/admin/hrms/reports-settings/audit-logs' },
        { id: 'hrms-reports-settings-notification-settings', kind: 'link', label: 'Notification Settings', path: '/admin/hrms/reports-settings/notification-settings' },
        { id: 'hrms-reports-settings-organization-settings', kind: 'link', label: 'Organization Settings', path: '/admin/hrms/reports-settings/organization-settings' },
        { id: 'hrms-reports-settings-report-builder', kind: 'link', label: 'Report Builder', path: '/admin/hrms/reports-settings/report-builder' },
        { id: 'hrms-reports-settings-report-catalog', kind: 'link', label: 'Report Catalog', path: '/admin/hrms/reports-settings/report-catalog' },
        { id: 'hrms-reports-settings-reports-dashboard', kind: 'link', label: 'Reports Dashboard', path: '/admin/hrms/reports-settings/reports-dashboard' },
        { id: 'hrms-reports-settings-roles-permissions', kind: 'link', label: 'Roles Permissions', path: '/admin/hrms/reports-settings/roles-permissions' },
        { id: 'hrms-reports-settings-scheduled-reports', kind: 'link', label: 'Scheduled Reports', path: '/admin/hrms/reports-settings/scheduled-reports' },
        { id: 'hrms-reports-settings-system-preferences', kind: 'link', label: 'System Preferences', path: '/admin/hrms/reports-settings/system-preferences' },
        { id: 'hrms-reports-settings-workflow-settings', kind: 'link', label: 'Workflow Settings', path: '/admin/hrms/reports-settings/workflow-settings' },
      ] },
      ] },
      { id: 'sis', kind: 'group', label: 'SIS Module', shortLabel: 'SIS', icon: Users, children: sisNavigation() },
      {
        id: 'student-portal', kind: 'group', label: 'Student Portal & LMS', shortLabel: 'Students', icon: GraduationCap, children: [
          { id: 'student-lms-dashboard', kind: 'link', label: 'Dashboard', path: '/admin/student-lms', icon: LayoutDashboard },
          { id: 'student-lms-courses', kind: 'link', label: 'Course Management', path: '/admin/student-lms/courses', icon: BookOpen },
          { id: 'student-lms-assignments', kind: 'link', label: 'Assignments', path: '/admin/student-lms/assignments', icon: ClipboardCheck },
          { id: 'student-lms-materials', kind: 'link', label: 'Learning Materials', path: '/admin/student-lms/learning-materials', icon: Library },
          { id: 'student-lms-attendance', kind: 'link', label: 'Attendance', path: '/admin/student-lms/attendance', icon: CalendarCheck },
          { id: 'student-lms-results', kind: 'link', label: 'Results & Grades', path: '/admin/student-lms/results', icon: BarChart3 },
          { id: 'student-lms-timetable', kind: 'link', label: 'Timetable', path: '/admin/student-lms/timetable', icon: CalendarDays },
          { id: 'student-lms-fees', kind: 'link', label: 'Fees & Payments', path: '/admin/student-lms/fees', icon: CreditCard },
          { id: 'student-lms-profile', kind: 'link', label: 'Student Records & Profiles', path: '/admin/student-lms/student-records', icon: UserRound },
        ]
      },
      {
        id: 'teacher-portal', kind: 'group', label: 'Teacher Portal & LMS', shortLabel: 'Faculty', icon: Presentation, children: [
          { id: 'teacher-lms-dashboard', kind: 'link', label: 'Dashboard', path: '/admin/teacher-lms', icon: LayoutDashboard },
          { id: 'teacher-lms-courses', kind: 'link', label: 'Course Management', path: '/admin/teacher-lms/courses', icon: BookOpen },
          { id: 'teacher-lms-roster', kind: 'link', label: 'Class & Student Roster', path: '/admin/teacher-lms/class-roster', icon: Users },
          { id: 'teacher-lms-timetable', kind: 'link', label: 'Teaching Timetable', path: '/admin/teacher-lms/timetable', icon: CalendarDays },
          { id: 'teacher-lms-attendance', kind: 'link', label: 'Attendance Management', path: '/admin/teacher-lms/attendance', icon: CalendarCheck },
          { id: 'teacher-lms-assignments', kind: 'link', label: 'Assignment Management', path: '/admin/teacher-lms/assignments', icon: ClipboardCheck },
          { id: 'teacher-lms-submissions', kind: 'link', label: 'Submission Review', path: '/admin/teacher-lms/submissions', icon: FileText },
          { id: 'teacher-lms-assessments', kind: 'link', label: 'Quizzes & Examinations', path: '/admin/teacher-lms/assessments', icon: Award },
          { id: 'teacher-lms-gradebook', kind: 'link', label: 'Gradebook & Marks', path: '/admin/teacher-lms/gradebook', icon: BarChart3 },
          { id: 'teacher-lms-materials', kind: 'link', label: 'Learning Materials', path: '/admin/teacher-lms/learning-materials', icon: Library },
          { id: 'teacher-lms-progress', kind: 'link', label: 'Student Progress', path: '/admin/teacher-lms/student-progress', icon: BarChart3 },
          { id: 'teacher-lms-messages', kind: 'link', label: 'Announcements & Messages', path: '/admin/teacher-lms/communications', icon: MessageSquare },
          { id: 'teacher-lms-profile', kind: 'link', label: 'Faculty & Teacher Records', path: '/admin/teacher-lms/teacher-records', icon: UserRound },
        ]
      },
      { id: 'reports', kind: 'link', label: 'Reports & Insights', shortLabel: 'Reports', path: paths.admin.reports, icon: FileBarChart2 },
      { id: 'access-control', kind: 'group', label: 'Security & Access', shortLabel: 'Security', icon: ShieldCheck, children: [
        { id: 'access-control-overview', kind: 'link', label: 'Groups & Permissions', path: paths.admin.accessControl, icon: ShieldCheck },
        { id: 'access-control-users', kind: 'link', label: 'Users & Group Assignment', path: '/admin/access-control/users', icon: Users },
        { id: 'access-control-pages', kind: 'link', label: 'Page Registry', path: '/admin/access-control/pages', icon: ClipboardList },
        { id: 'access-control-audit-log', kind: 'link', label: 'Audit Log', path: '/admin/access-control/audit-log', icon: FileText },
      ] },
    ],
  },
];
