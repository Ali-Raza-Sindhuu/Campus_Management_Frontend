import { endpoints } from '@/services/endpoints';

export type HrmsReferenceKind = 'employees' | 'candidates' | 'designations' | 'departments' | 'requisitions' | 'sections' | 'semesters' | 'leaveTypes' | 'appointments' | 'appraisalTemplates' | 'appraisalScales';

export type HrmsField = {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'number-list' | 'date' | 'email' | 'textarea' | 'json' | 'boolean' | 'select';
  required?: boolean;
  options?: string[];
  referenceKind?: HrmsReferenceKind;
};

export type HrmsRowAction = {
  label: string;
  endpoint: (row: Record<string, unknown>) => string;
  method?: 'post' | 'patch';
  field?: { key: string; label: string; options?: string[]; type?: 'number'; min?: number; max?: number };
  body?: Record<string, unknown>;
};

export type HrmsPageResource = {
  title: string;
  endpoint?: string;
  params?: Record<string, string | number>;
  relatedEndpoint?: (employeeId: string) => string;
  relatedKind?: HrmsReferenceKind;
  note?: string;
  fields?: HrmsField[];
  createEndpoint?: string | ((relatedId: string) => string);
  createMethod?: 'post' | 'put' | 'patch';
  action?: HrmsRowAction;
};

const employeeIdField: HrmsField = { key: 'employeeId', label: 'Employee', type: 'number', required: true };
const employmentTypes = ['PERMANENT', 'TENURE_TRACK', 'CONTRACT', 'VISITING', 'ADJUNCT', 'PART_TIME', 'PROBATION', 'INTERN'];

export function resolveHrmsPageResource(module: string, page: string): HrmsPageResource {
  if (module === 'employees') {
    if (page === 'designations-positions') return {
      title: 'Designations and positions',
      endpoint: endpoints.admin.hrPositions,
      note: 'Position capacity is read from the authoritative HR organization API. Filled positions count approved or active appointments; reserved positions count submitted, approved, and open requisitions less hired candidates.',
    };
    if (page === 'reporting-hierarchy') return { title: 'Reporting hierarchy', endpoint: endpoints.admin.hrOrgTree };
    if (page === 'employee-status') return {
      title: 'Employee status history',
      relatedEndpoint: (id) => `${endpoints.admin.hrEmployee(id)}/status-history`,
      createEndpoint: (id) => `${endpoints.admin.hrEmployee(id)}/status`,
      fields: [{ key: 'status', label: 'New lifecycle status', type: 'select', required: true, options: ['CANDIDATE', 'ONBOARDING', 'ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'NOTICE', 'SEPARATED', 'RETIRED', 'ARCHIVED'] }, { key: 'effectiveDate', label: 'Effective date', type: 'date', required: true }, { key: 'reason', label: 'Reason', type: 'textarea' }],
      note: 'Select an employee to review history or make an allowed lifecycle transition. The backend rejects invalid transitions.',
    };
    return { title: 'Employee records', endpoint: endpoints.admin.hrEmployees, params: { limit: 200 } };
  }

  if (module === 'recruitment') {
    if (page === 'employee-onboarding') return {
      title: 'Employee onboarding tasks',
      endpoint: endpoints.admin.hrOnboardingTasks,
      createEndpoint: endpoints.admin.hrOnboardingTasks,
      fields: [employeeIdField, { key: 'task', label: 'Task', required: true }, { key: 'ownerRole', label: 'Owner role', required: true }, { key: 'dueDate', label: 'Due date', type: 'date' }],
      action: { label: 'Update task status', endpoint: (row) => endpoints.admin.hrOnboardingTaskStatus(String(row.id)), field: { key: 'status', label: 'Task status', options: ['PENDING', 'DONE', 'WAIVED'] } },
      note: 'Track onboarding tasks against a real employee ID. Hiring a candidate creates the employee record.',
    };
    if (page === 'create-job-offer') return {
      title: 'Create recruitment offer',
      relatedEndpoint: (id) => `${endpoints.admin.hrCandidates}/${id}`,
      createEndpoint: (id) => `${endpoints.admin.hrCandidates}/${id}/offers`,
      fields: [{ key: 'designationId', label: 'Designation', type: 'number', required: true }, { key: 'startDate', label: 'Start date', type: 'date', required: true }, { key: 'expiresOn', label: 'Offer expiry', type: 'date', required: true }, { key: 'proposedSalary', label: 'Proposed salary', type: 'number' }],
      note: 'Select the candidate before creating an offer.',
    };
    if (page === 'schedule-interview') return {
      title: 'Schedule candidate interview',
      relatedEndpoint: (id) => `${endpoints.admin.hrCandidates}/${id}`,
      createEndpoint: (id) => endpoints.admin.hrCandidateInterviews(id),
      fields: [{ key: 'scheduledAt', label: 'Scheduled date/time', required: true }, { key: 'mode', label: 'Interview mode', type: 'select', options: ['IN_PERSON', 'ONLINE', 'HYBRID'] }, { key: 'panelistEmployeeIds', label: 'Panelists', type: 'number-list', required: true }],
      note: 'Select a candidate and one or more eligible panelists.',
    };
    if (page.includes('requisition')) return {
      title: 'Staffing requisitions',
      endpoint: endpoints.admin.hrRequisitions,
      createEndpoint: endpoints.admin.hrRequisitions,
      fields: [
        { key: 'designationId', label: 'Designation', type: 'number', required: true },
        { key: 'departmentId', label: 'Department', type: 'number' },
        { key: 'employmentType', label: 'Employment type', type: 'select', required: true, options: employmentTypes },
        { key: 'justification', label: 'Justification', type: 'textarea', required: true },
      ],
      action: { label: 'Approve requisition', endpoint: (row) => endpoints.admin.hrRequisitionApprove(String(row.id)), body: {} },
    };
    if (page.includes('offer')) return {
      title: 'Recruitment offers',
      endpoint: endpoints.admin.hrOffers,
      action: { label: 'Accept offer', endpoint: (row) => endpoints.admin.hrOfferAccept(String(row.id)), body: {} },
      note: 'Offer records are created from a selected candidate after review.',
    };
    if (page.includes('interview') || page.includes('evaluation') || page.includes('selection-board')) return {
      title: 'Interview rounds',
      endpoint: endpoints.admin.hrInterviewRounds,
      note: 'Rounds and scoring use the backend candidate and panelist workflow.',
    };
    return {
      title: 'Recruitment candidates',
      endpoint: endpoints.admin.hrCandidates,
      createEndpoint: endpoints.admin.hrCandidates,
      fields: [
        { key: 'requisitionId', label: 'Requisition', type: 'number', required: true },
        { key: 'firstName', label: 'First name', required: true },
        { key: 'lastName', label: 'Last name', required: true },
        { key: 'email', label: 'Email', type: 'email', required: true },
        { key: 'phone', label: 'Phone' },
      ],
      action: { label: 'Update status', endpoint: (row) => endpoints.admin.hrCandidateStatus(String(row.id)), method: 'patch', field: { key: 'status', label: 'Candidate status', options: ['APPLIED', 'SCREENED_OUT', 'SHORTLISTED', 'INTERVIEWING', 'SELECTED', 'OFFERED', 'OFFER_ACCEPTED', 'OFFER_DECLINED', 'REJECTED', 'WITHDRAWN'] } },
      note: 'Candidates must be attached to a valid, open requisition.',
    };
  }

  if (module === 'faculty') {
    if (page.includes('teaching-assignment')) return { title: 'Teaching assignments', endpoint: endpoints.admin.hrTeachingAssignments, createEndpoint: '/admin/hr/teaching/sections/assign', fields: [{ key: 'sectionId', label: 'Section', type: 'number', required: true }, employeeIdField, { key: 'role', label: 'Role', type: 'select', required: true, options: ['LEAD', 'CO_INSTRUCTOR', 'LAB_INSTRUCTOR', 'TEACHING_ASSISTANT'] }, { key: 'creditShare', label: 'Credit share', type: 'number', required: true }, { key: 'contactHoursPerWeek', label: 'Contact hours/week', type: 'number' }, { key: 'startDate', label: 'Start date', type: 'date', required: true }, { key: 'overrideReason', label: 'Override reason', type: 'textarea' }] };
    if (page.includes('workload')) return { title: 'Faculty workload', endpoint: endpoints.admin.hrTeachingWorkload, fields: [employeeIdField, { key: 'semesterId', label: 'Semester', type: 'number', required: true }] };
    if (page.includes('promotion')) return {
      title: 'Faculty promotions',
      relatedEndpoint: (id) => endpoints.admin.hrEmployeePromotions(id),
      createEndpoint: (id) => endpoints.admin.hrEmployeePromotions(id),
      fields: [{ key: 'fromRank', label: 'Current rank', required: true }, { key: 'toRank', label: 'Requested rank', required: true }, { key: 'effectiveDate', label: 'Effective date', type: 'date', required: true }, { key: 'committeeNotes', label: 'Committee notes', type: 'textarea' }],
      action: { label: 'Record decision', endpoint: (row) => endpoints.admin.hrPromotionDecision(String(row.id)), field: { key: 'decision', label: 'Decision', options: ['RECOMMENDED', 'APPROVED', 'REJECTED'] } },
      note: 'Select an employee to review or request a promotion. Approvers cannot approve their own request.',
    };
    if (page.includes('research-interest')) return {
      title: 'Faculty research profile',
      relatedEndpoint: (id) => endpoints.admin.hrEmployeeResearchProfile(id),
      createEndpoint: (id) => endpoints.admin.hrEmployeeResearchProfile(id),
      createMethod: 'put',
      fields: [{ key: 'orcid', label: 'ORCID (0000-0000-0000-0000)' }, { key: 'scholarUrl', label: 'Google Scholar profile URL' }, { key: 'scopusId', label: 'Scopus ID' }],
      note: 'Select an employee to view or update the research profile.',
    };
    if (page.includes('publication')) return { title: 'Faculty publications', relatedEndpoint: (id) => endpoints.admin.hrEmployeePublications(id), note: 'Select an employee to load backend publication records.' };
    if (page.includes('qualification')) return { title: 'Academic qualifications', relatedEndpoint: (id) => endpoints.admin.hrEmployeeQualifications(id), note: 'Select an employee to view its qualifications.' };
    if (page.includes('profile') || page.includes('form')) return { title: 'Faculty employee record', relatedEndpoint: (id) => endpoints.admin.hrEmployee(id), note: 'Select an employee to load the faculty record.' };
    return { title: 'Faculty directory', endpoint: endpoints.admin.hrEmployees, params: { category: 'FACULTY', limit: 200 } };
  }

  if (module === 'attendance') {
    if (page.includes('policy')) return { title: 'Leave policies', endpoint: endpoints.admin.hrLeavePolicies };
    if (page.includes('balance')) return {
      title: 'Leave balance',
      endpoint: endpoints.admin.hrLeaveBalance,
      params: {},
      note: 'Select an employee and leave type to retrieve an individual balance.',
      fields: [employeeIdField, { key: 'leaveTypeId', label: 'Leave type', type: 'number', required: true }],
    };
    if (page.includes('shift')) return {
      title: 'Shift management',
      endpoint: endpoints.admin.hrShifts,
      createEndpoint: endpoints.admin.hrShifts,
      fields: [{ key: 'code', label: 'Shift code', required: true }, { key: 'name', label: 'Shift name', required: true }, { key: 'startTime', label: 'Start time (HH:MM)', required: true }, { key: 'endTime', label: 'End time (HH:MM)', required: true }],
    };
    if (page.includes('holiday')) return {
      title: 'University holidays',
      endpoint: endpoints.admin.hrHolidays,
      createEndpoint: endpoints.admin.hrHolidays,
      fields: [{ key: 'holidayDate', label: 'Holiday date', type: 'date', required: true }, { key: 'name', label: 'Holiday name', required: true }, { key: 'holidayType', label: 'Type', type: 'select', options: ['PUBLIC', 'UNIVERSITY', 'RELIGIOUS'] }],
    };
    if (page.includes('leave-application') || page.includes('leave-request')) return {
      title: 'Leave requests',
      endpoint: endpoints.admin.hrLeaveRequests,
      createEndpoint: endpoints.admin.hrLeaveRequests,
      fields: [employeeIdField, { key: 'leaveTypeId', label: 'Leave type', type: 'number', required: true }, { key: 'startDate', label: 'Start date', type: 'date', required: true }, { key: 'endDate', label: 'End date', type: 'date', required: true }, { key: 'reason', label: 'Reason', type: 'textarea', required: true }],
      action: { label: 'Approve', endpoint: (row) => endpoints.admin.hrLeaveApprove(String(row.id)), body: {} },
    };
    if (page.includes('leave-type')) return {
      title: 'Leave types',
      endpoint: endpoints.admin.hrLeaveTypes,
      createEndpoint: endpoints.admin.hrLeaveTypes,
      fields: [{ key: 'code', label: 'Code', required: true }, { key: 'name', label: 'Name', required: true }],
    };
    if (page.includes('regularization')) return {
      title: 'Attendance regularization requests',
      endpoint: endpoints.admin.hrAttendanceRegularizations,
      createEndpoint: endpoints.admin.hrAttendanceRegularizations,
      fields: [employeeIdField, { key: 'attendanceDate', label: 'Attendance date', type: 'date', required: true }, { key: 'requestedCheckIn', label: 'Requested check-in (HH:MM)' }, { key: 'requestedCheckOut', label: 'Requested check-out (HH:MM)' }, { key: 'reason', label: 'Reason', type: 'textarea', required: true }],
      action: { label: 'Decide request', endpoint: (row) => endpoints.admin.hrAttendanceRegularizationDecision(String(row.id)), field: { key: 'decision', label: 'Decision', options: ['APPROVED', 'REJECTED'] } },
    };
    if (page.includes('record') || page.includes('daily')) return {
      title: 'Attendance records',
      endpoint: endpoints.admin.hrAttendance,
      createEndpoint: endpoints.admin.hrAttendanceRecord,
      fields: [employeeIdField, { key: 'attendanceDate', label: 'Attendance date', type: 'date', required: true }, { key: 'checkIn', label: 'Check-in (ISO date/time)' }, { key: 'checkOut', label: 'Check-out (ISO date/time)' }, { key: 'remarks', label: 'Remarks', type: 'textarea' }],
    };
    return { title: 'Attendance and leave overview', endpoint: endpoints.admin.hrAttendance };
  }

  if (module === 'payroll') {
    if (page.includes('tax-statutory')) return {
      title: 'Tax and statutory rules',
      endpoint: endpoints.admin.hrStatutoryRules,
      createEndpoint: endpoints.admin.hrStatutoryRules,
      fields: [{ key: 'ruleType', label: 'Rule type', type: 'select', required: true, options: ['INCOME_TAX', 'SOCIAL_SECURITY', 'EOBI', 'PROVIDENT_FUND', 'GRATUITY', 'MINIMUM_WAGE'] }, { key: 'name', label: 'Rule name', required: true }, { key: 'effectiveFrom', label: 'Effective from', type: 'date', required: true }, { key: 'enforcementMode', label: 'Enforcement', type: 'select', options: ['ADVISORY', 'STRICT'] }, { key: 'config', label: 'Configuration (JSON)', type: 'json', required: true }],
      note: 'Rule configuration is submitted to the backend for validation and audit.',
    };
    if (page.includes('component')) return {
      title: 'Payroll components',
      endpoint: endpoints.admin.hrPayrollComponents,
      createEndpoint: endpoints.admin.hrPayrollComponents,
      fields: [{ key: 'code', label: 'Component code', required: true }, { key: 'name', label: 'Name', required: true }, { key: 'componentType', label: 'Component type', type: 'select', required: true, options: ['EARNING', 'DEDUCTION', 'EMPLOYER_CONTRIBUTION'] }],
    };
    if (page.includes('structure')) return { title: 'Salary structures', endpoint: endpoints.admin.hrPayrollStructures };
    if (page.includes('compensation')) return { title: 'Employee compensation', relatedEndpoint: (id) => `${endpoints.admin.hrEmployees}/${id}/compensation`, note: 'Select an employee to load their compensation. Sensitive amounts require payroll access.' };
    if (page.includes('payslip')) return { title: 'Employee payslips', endpoint: endpoints.admin.hrPayrollPeriods, note: 'Payslips are retrieved per employee. Use an employee ID from Employee Management.' };
    if (page.includes('loan')) return {
      title: 'Employee loans and advances',
      endpoint: endpoints.admin.hrLoans,
      createEndpoint: endpoints.admin.hrLoans,
      fields: [employeeIdField, { key: 'loanType', label: 'Type', type: 'select', required: true, options: ['LOAN', 'ADVANCE'] }, { key: 'principal', label: 'Principal amount', type: 'number', required: true }, { key: 'installments', label: 'Installments', type: 'number', required: true }, { key: 'startPeriod', label: 'Start period', required: true }],
    };
    return {
      title: 'Payroll periods and runs',
      endpoint: endpoints.admin.hrPayrollPeriods,
      createEndpoint: endpoints.admin.hrPayrollPeriods,
      fields: [{ key: 'code', label: 'Period code', required: true }, { key: 'periodStart', label: 'Period start', type: 'date', required: true }, { key: 'periodEnd', label: 'Period end', type: 'date', required: true }, { key: 'payDate', label: 'Pay date', type: 'date', required: true }],
      action: { label: 'Calculate payroll', endpoint: (row) => endpoints.admin.hrPayrollCalculate(String(row.id)), body: {} },
    };
  }

  if (module === 'contracts') {
    if (page.includes('template')) return {
      title: 'Contract templates',
      endpoint: endpoints.admin.hrContractTemplates,
      createEndpoint: endpoints.admin.hrContractTemplates,
      fields: [{ key: 'code', label: 'Template code', required: true }, { key: 'name', label: 'Template name', required: true }, { key: 'employmentType', label: 'Employment type', type: 'select', options: employmentTypes }, { key: 'terms', label: 'Terms (JSON)', type: 'json', required: true }],
    };
    if (page.includes('document')) return { title: 'Employee appointment letters', relatedEndpoint: (id) => endpoints.admin.hrEmployeeLetters(id), note: 'Select an employee to load its generated appointment letters. Documents are not fabricated or browser-downloaded.' };
    if (page.includes('probation')) return {
      title: 'Probation reviews',
      endpoint: endpoints.admin.hrProbations,
      action: { label: 'Record decision', endpoint: (row) => endpoints.admin.hrProbationDecision(String(row.id)), field: { key: 'decision', label: 'Decision', options: ['CONFIRMED', 'EXTENDED', 'FAILED'] } },
    };
    if (page.includes('service-history')) return { title: 'Service and role history', endpoint: endpoints.admin.hrRoleAssignments };
    if (page.includes('contract')) return {
      title: 'Contracts',
      relatedEndpoint: (id) => endpoints.admin.hrAppointmentContracts(id),
      createEndpoint: (id) => endpoints.admin.hrAppointmentContracts(id),
      fields: [{ key: 'contractNumber', label: 'Contract number', required: true }, { key: 'startDate', label: 'Start date', type: 'date', required: true }, { key: 'endDate', label: 'End date', type: 'date', required: true }],
      note: 'Select an appointment to load its backend contracts.',
    };
    return {
      title: 'Appointments',
      endpoint: endpoints.admin.hrAppointments,
      createEndpoint: endpoints.admin.hrAppointments,
      fields: [employeeIdField, { key: 'designationId', label: 'Designation', type: 'number', required: true }, { key: 'employmentType', label: 'Employment type', type: 'select', required: true, options: employmentTypes }, { key: 'startDate', label: 'Start date', type: 'date', required: true }],
      action: { label: 'Approve appointment', endpoint: (row) => endpoints.admin.hrAppointmentApprove(String(row.id)), body: {} },
    };
  }

  if (module === 'performance') {
    if (page.includes('competenc')) return { title: 'Employee competencies', relatedEndpoint: (id) => endpoints.admin.hrEmployeeCompetencies(id), note: 'Select an employee to load verified teaching competencies.' };
    if (page.includes('tenure')) return { title: 'Tenure reviews', endpoint: endpoints.admin.hrTenureReviews };
    if (page.includes('goals')) return {
      title: 'Employee goals and objectives',
      endpoint: endpoints.admin.hrPerformanceGoals,
      createEndpoint: endpoints.admin.hrPerformanceGoals,
      fields: [employeeIdField, { key: 'title', label: 'Goal title', required: true }, { key: 'category', label: 'Category', required: true }, { key: 'target', label: 'Measurable target' }, { key: 'dueDate', label: 'Due date', type: 'date', required: true }],
      action: { label: 'Update progress', endpoint: (row) => endpoints.admin.hrGoalProgress(String(row.id)), method: 'patch', field: { key: 'progress', label: 'Progress (%)', type: 'number', min: 0, max: 100 } },
    };
    if (page.includes('development')) return {
      title: 'Individual development plans',
      endpoint: endpoints.admin.hrDevelopmentPlans,
      createEndpoint: endpoints.admin.hrDevelopmentPlans,
      fields: [employeeIdField, { key: 'objective', label: 'Objective', required: true }, { key: 'activity', label: 'Development activity', type: 'textarea', required: true }, { key: 'owner', label: 'Owner', required: true }, { key: 'targetDate', label: 'Target date', type: 'date', required: true }],
      action: { label: 'Advance status', endpoint: (row) => endpoints.admin.hrDevelopmentPlanStatus(String(row.id)), method: 'patch', field: { key: 'status', label: 'Status', options: ['PLANNED', 'IN_PROGRESS', 'COMPLETED'] } },
    };
    if (page.includes('feedback')) return {
      title: '360-degree feedback',
      endpoint: endpoints.admin.hrFeedback360,
      createEndpoint: endpoints.admin.hrFeedback360,
      fields: [employeeIdField, { key: 'reviewerEmployeeId', label: 'Reviewer employee', type: 'number' }, { key: 'relationship', label: 'Relationship', type: 'select', required: true, options: ['MANAGER', 'PEER', 'DIRECT_REPORT', 'SELF'] }, { key: 'strengths', label: 'Strengths', type: 'textarea', required: true }, { key: 'improvement', label: 'Development feedback', type: 'textarea', required: true }, { key: 'visibility', label: 'Visibility', type: 'select', options: ['PRIVATE', 'REVIEWERS', 'HR'] }],
      note: 'Visibility restrictions are enforced by the backend.',
    };
    if (page.includes('review')) return { title: 'Performance appraisals', endpoint: endpoints.admin.hrAppraisals };
    if (page.includes('scale')) return { title: 'Appraisal rating scales', endpoint: endpoints.admin.hrAppraisalScales };
    if (page.includes('template')) return { title: 'Appraisal templates', endpoint: endpoints.admin.hrAppraisalTemplates };
    return {
      title: 'Performance cycles',
      endpoint: endpoints.admin.hrAppraisalCycles,
      createEndpoint: endpoints.admin.hrAppraisalCycles,
      fields: [{ key: 'code', label: 'Cycle code', required: true }, { key: 'name', label: 'Cycle name', required: true }, { key: 'periodStart', label: 'Period start', type: 'date', required: true }, { key: 'periodEnd', label: 'Period end', type: 'date', required: true }, { key: 'templateId', label: 'Appraisal template', type: 'number', required: true }, { key: 'ratingScaleId', label: 'Rating scale', type: 'number', required: true }],
      action: { label: 'Open cycle', endpoint: (row) => endpoints.admin.hrAppraisalCycleOpen(String(row.id)), body: {} },
    };
  }

  if (module === 'reports-settings') {
    if (page.includes('audit')) return { title: 'HR audit log', endpoint: endpoints.admin.hrAuditLog, params: { limit: 200 } };
    if (page.includes('notification')) return {
      title: 'Notifications',
      endpoint: endpoints.admin.hrNotifications,
      action: { label: 'Mark as read', endpoint: (row) => endpoints.admin.hrNotificationRead(String(row.id)), body: {} },
      note: 'Notifications are loaded from the backend. Mark-read actions are audited.',
    };
    if (page.includes('role') || page.includes('permission')) return {
      title: 'HR roles and permissions',
      endpoint: endpoints.admin.hrAccessRoles,
      note: 'Select a role ID to load its permissions. Permission changes are saved by the HR role API.',
    };
    if (page.includes('organization')) return { title: 'Organization structure', endpoint: endpoints.admin.hrOrgTree };
    if (page.includes('report')) return {
      title: 'HR reports',
      endpoint: page.includes('catalog') ? endpoints.admin.hrReports : endpoints.admin.hrSavedReports,
      createEndpoint: page.includes('catalog') ? undefined : endpoints.admin.hrSavedReports,
      fields: page.includes('catalog') ? undefined : [{ key: 'code', label: 'Report code', required: true }, { key: 'name', label: 'Report name', required: true }, { key: 'queryType', label: 'Report type', required: true }, { key: 'params', label: 'Parameters (JSON)', type: 'json' }],
    };
    if (page.includes('workflow')) return {
      title: 'Notification and workflow rules',
      endpoint: endpoints.admin.hrNotificationRules,
      createEndpoint: endpoints.admin.hrNotificationRules,
      fields: [{ key: 'code', label: 'Rule code', required: true }, { key: 'triggerType', label: 'Trigger type', type: 'select', required: true, options: ['DOCUMENT_EXPIRY', 'CONTRACT_EXPIRY', 'PROBATION_DEADLINE', 'RETIREMENT_APPROACHING', 'TENURE_REVIEW_DUE'] }, { key: 'threshold', label: 'Threshold (JSON)', type: 'json' }, { key: 'recipients', label: 'Recipients (JSON)', type: 'json', required: true }],
    };
    if (page.includes('system-preferences')) return {
      title: 'HR system preferences',
      endpoint: endpoints.admin.hrSettings,
      createEndpoint: endpoints.admin.hrSettings,
      createMethod: 'patch',
      fields: [{ key: 'allowSelfApproval', label: 'Allow self approval', type: 'boolean' }, { key: 'documentExpiryWarningDays', label: 'Document expiry warning (days)', type: 'number' }, { key: 'contractExpiryWarningDays', label: 'Contract expiry warning (days)', type: 'number' }, { key: 'probationWarningDays', label: 'Probation warning (days)', type: 'number' }, { key: 'retirementAge', label: 'Retirement age', type: 'number' }, { key: 'defaultNoticePeriodDays', label: 'Default notice period (days)', type: 'number' }, { key: 'standardWeeklyHours', label: 'Standard weekly hours', type: 'number' }],
    };
    return { title: 'HR system settings', endpoint: endpoints.admin.hrSettings };
  }

  return { title: 'HRMS backend workspace', endpoint: endpoints.admin.hrEmployees };
}
