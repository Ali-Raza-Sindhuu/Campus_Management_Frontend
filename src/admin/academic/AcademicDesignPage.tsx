import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarDays, ChevronRight, CircleAlert, ClipboardCheck, GraduationCap, Plus, RefreshCw, Search, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Select, Textarea } from '@/components/ui';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { academicRecordAction, createAcademicRecord, decideAcademicAdvisorApproval, getAcademicResource, getActiveDepartmentLookupOptions, listAcademicAdvisorApprovals, updateAcademicRecord, type AcademicLookupOption } from '@/services/academicModuleService';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getCurrentTermProgress } from '@/modules/academic/calendar/api/calendarApi';
import { ResultApprovalPage } from '@/modules/academic/assessment/components/ResultApprovalPage';
import { TranscriptDegreeAuditPage } from '@/modules/academic/assessment/components/TranscriptDegreeAuditPage';
import { InstructorAssignmentPanel } from '@/modules/academic/teaching/components/InstructorAssignmentPanel';
<<<<<<< HEAD
import { MarksProcessingPage } from '@/modules/academic/assessment/components/MarksProcessingPage';
import { OfferingGenerationPanel } from '@/modules/academic/teaching/components/OfferingGenerationPanel';
import { SectionRowActions } from '@/modules/academic/teaching/components/SectionRowActions';
import { WeeklyTimetableGrid } from '@/modules/academic/teaching/components/WeeklyTimetableGrid';
import { listAcademicRooms, listAcademicSections, listAcademicTimetableSlots, listCourseOfferings, listTeachingPrograms, listTeachingTerms } from '@/modules/academic/teaching/api/teachingApi';
import type { AcademicRecord } from '@/types/academicModule';
import { AcademicDashboardPage } from './AcademicDashboardPage';
=======
import { AssessmentResultsWorkspace } from '@/modules/academic/assessment/AssessmentResultsWorkspace';
import { OfferingGenerationPanel } from '@/modules/academic/teaching/components/OfferingGenerationPanel';
import { SectionRowActions } from '@/modules/academic/teaching/components/SectionRowActions';
import { WeeklyTimetableGrid } from '@/modules/academic/teaching/components/WeeklyTimetableGrid';
import { listAcademicRooms, listAcademicSections, listAcademicTimetableSlots, listCourseOfferings } from '@/modules/academic/teaching/api/teachingApi';
import { AddDropOperationsPanel, AdvisorAssignmentsPanel, BatchAdvancePanel, RegistrationWindowsPanel } from '@/modules/academic/registration/RegistrationOperationsPanels';
import type { AcademicDashboardData, AcademicRecord } from '@/types/academicModule';
>>>>>>> 93111e06d7c7f2b3999076f61635e4d170fdc483
import './academic-design.css';

type FieldOption = string | { value: string; label: string };

type FieldSpec = {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'datetime-local' | 'select';
  options?: FieldOption[];
  required?: boolean;
  defaultValue?: string;
};

type ColumnSpec = {
  key: string;
  label?: string;
  aliases?: string[];
};

type PageSpec = {
  title: string;
  group: string;
  description: string;
  action?: string;
  search: string;
  columns: ColumnSpec[];
  fields?: FieldSpec[];
  variant?: 'curricula' | 'prerequisites' | 'terms' | 'instructors' | 'timetable' | 'queue' | 'grading' | 'marks' | 'approval' | 'transcripts';
};

const pageSpecs: Record<string, PageSpec> = {
  courses: {
    title: 'Course Catalog', group: 'Curriculum', description: 'Master list of all courses offered across departments',
    action: 'New Course', search: 'Search courses…', columns: [
      { key: 'code', label: 'Code' }, { key: 'title', label: 'Title', aliases: ['name'] }, { key: 'departmentName', label: 'Dept.', aliases: ['department'] },
      { key: 'level', label: 'Level' }, { key: 'creditHours', label: 'Credit Hrs', aliases: ['credit_hours'] }, { key: 'status', label: 'Status', aliases: ['isActive'] },
    ], fields: [
      { key: 'code', label: 'Course code', required: true },
      { key: 'title', label: 'Course title', required: true },
      { key: 'departmentId', label: 'Department', type: 'select', required: true },
      { key: 'level', label: 'Level', type: 'select', options: ['Undergraduate', 'Graduate'] },
      { key: 'theoryCreditHours', label: 'Theory credit hours', type: 'number', required: true },
      { key: 'labCreditHours', label: 'Lab credit hours', type: 'number', required: true },
      { key: 'gradingType', label: 'Grading type', type: 'select', options: [{ value: 'graded', label: 'Graded' }, { value: 'pass_fail', label: 'Pass / fail' }], required: true, defaultValue: 'graded' },
    ],
  },
  curricula: {
    title: 'Curricula', group: 'Curriculum', description: 'Plan program requirements, semester sequences and credit buckets',
    action: 'New Curriculum', search: 'Search curricula…', variant: 'curricula', columns: [
      { key: 'name', label: 'Curriculum' }, { key: 'program', label: 'Program', aliases: ['programName'] }, { key: 'version', label: 'Version' },
      { key: 'totalCreditHours', label: 'Credit Hours', aliases: ['total_credit_hours'] }, { key: 'status', label: 'Status' },
    ], fields: [{ key: 'name', label: 'Curriculum name' }, { key: 'programId', label: 'Program', type: 'select', options: ['BS Computer Science', 'BBA Finance'] }, { key: 'version', label: 'Version' }],
  },
  prerequisites: {
    title: 'Prerequisites', group: 'Curriculum', description: 'Define prerequisite, corequisite and antirequisite relationships per course',
    action: 'Add Relationship', search: 'Search relationships…', variant: 'prerequisites', columns: [
      { key: 'courseCode', label: 'Course', aliases: ['course'] }, { key: 'relatedCourseCode', label: 'Related Course', aliases: ['prerequisiteCode', 'prerequisite'] },
      { key: 'relationshipType', label: 'Type', aliases: ['type'] }, { key: 'minimumGrade', label: 'Minimum Grade', aliases: ['minGrade'] },
    ], fields: [
      { key: 'courseCode', label: 'Course code' }, { key: 'relatedCourseCode', label: 'Related course code' },
      { key: 'relationshipType', label: 'Relationship', type: 'select', options: ['Prerequisite', 'Corequisite', 'Antirequisite'] }, { key: 'minimumGrade', label: 'Minimum grade' },
    ],
  },
  'academic-years': {
    title: 'Academic Years', group: 'Academic Calendar', description: 'Yearly containers that group terms and set the active academic session',
    action: 'New Academic Year', search: 'Search academic years…', columns: [
      { key: 'name', label: 'Year', aliases: ['label'] }, { key: 'startDate', label: 'Start', aliases: ['startsAt', 'start_date'] },
      { key: 'endDate', label: 'End', aliases: ['endsAt', 'end_date'] }, { key: 'termsCount', label: 'Terms' }, { key: 'status', label: 'Status', aliases: ['isActive'] },
    ], fields: [
      { key: 'name', label: 'Year label' }, { key: 'startDate', label: 'Start date', type: 'date' }, { key: 'endDate', label: 'End date', type: 'date' },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Planned', 'Closed'] },
    ],
  },
  terms: {
    title: 'Terms', group: 'Academic Calendar', description: 'Manage term dates and registration, examination and grading milestones',
    action: 'New Term', search: 'Search terms…', variant: 'terms', columns: [
      { key: 'name', label: 'Term', aliases: ['title'] }, { key: 'academicYear', label: 'Year', aliases: ['academicYearName'] },
      { key: 'startsAt', label: 'Starts', aliases: ['startDate'] }, { key: 'endsAt', label: 'Ends', aliases: ['endDate'] }, { key: 'status', label: 'Status' },
    ], fields: [
      { key: 'name', label: 'Term name' }, { key: 'academicYearId', label: 'Academic year', type: 'select', options: ['2026–2027', '2027–2028'] },
      { key: 'startsAt', label: 'Start date', type: 'date' }, { key: 'endsAt', label: 'End date', type: 'date' }, { key: 'status', label: 'Status', type: 'select', options: ['Planned', 'Registration Open', 'In Progress', 'Exams', 'Grading', 'Closed'] },
    ],
  },
  offerings: {
    title: 'Course Offerings', group: 'Teaching Operations', description: 'Courses opened for a specific term, before sections are created',
    search: 'Search offerings…', columns: [
      { key: 'course', label: 'Course', aliases: ['courseName', 'courseTitle'] }, { key: 'department', label: 'Dept.', aliases: ['departmentName'] },
      { key: 'sectionsCount', label: 'Sections' }, { key: 'enrolledCapacity', label: 'Enrolled / Capacity', aliases: ['capacity'] }, { key: 'status', label: 'Status' },
    ],
  },
  sections: {
    title: 'Sections', group: 'Teaching Operations', description: 'Manage class sections, capacity and instructor coverage for each offering',
    search: 'Search sections…', columns: [
      { key: 'name', label: 'Section', aliases: ['sectionCode', 'section'] }, { key: 'mode', label: 'Mode' }, { key: 'capacity', label: 'Capacity' },
      { key: 'enrolled', label: 'Enrolled' }, { key: 'instructor', label: 'Instructor', aliases: ['instructorName'] }, { key: 'status', label: 'Status' },
    ],
  },
  instructors: {
    title: 'Instructor Assignment', group: 'Teaching Operations', description: 'Assign instructors, co-instructors and teaching assistants to sections',
    search: 'Search assignments…', variant: 'instructors', columns: [
      { key: 'section', label: 'Section', aliases: ['sectionName', 'sectionCode'] }, { key: 'instructor', label: 'Instructor', aliases: ['instructorName'] },
      { key: 'role', label: 'Role' }, { key: 'sessions', label: 'Assigned Sessions' },
    ],
  },
  timetable: {
    title: 'Timetable and Rooms', group: 'Teaching Operations', description: 'Weekly class schedule and room inventory',
    search: 'Search rooms…', variant: 'timetable', columns: [
      { key: 'code', label: 'Room', aliases: ['name'] }, { key: 'building', label: 'Building' }, { key: 'capacity', label: 'Capacity' },
      { key: 'roomType', label: 'Type' }, { key: 'status', label: 'Status' },
    ],
  },
  batches: {
    title: 'Batches', group: 'Students & Registration', description: 'Student cohorts grouped by program and admission year',
    action: 'New Batch', search: 'Search batches…', columns: [
      { key: 'name', label: 'Batch', aliases: ['batchName'] }, { key: 'program', label: 'Program', aliases: ['programName'] },
      { key: 'admissionYear', label: 'Admission Year' }, { key: 'studentCount', label: 'Students' }, { key: 'status', label: 'Status' },
    ], fields: [
      { key: 'name', label: 'Batch name' }, { key: 'programId', label: 'Program', type: 'select', options: ['BS Computer Science', 'BBA Finance'] },
      { key: 'admissionYear', label: 'Admission year', type: 'number' }, { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Graduated'] },
    ],
  },
  'registration-windows': {
    title: 'Registration Windows', group: 'Students & Registration', description: 'Define when a program or batch can register, and their credit limits',
    action: 'New Window', search: 'Search registration windows…', columns: [
      { key: 'term', label: 'Term', aliases: ['termName'] }, { key: 'scope', label: 'Scope', aliases: ['programName'] },
      { key: 'opensAt', label: 'Opens', aliases: ['startDate'] }, { key: 'closesAt', label: 'Closes', aliases: ['endDate'] },
      { key: 'creditLimit', label: 'Credit Limit', aliases: ['maxCreditHours'] }, { key: 'status', label: 'Status' },
    ], fields: [
      { key: 'termId', label: 'Term', type: 'select', required: true },
      { key: 'programId', label: 'Program', type: 'select' },
      { key: 'opensAt', label: 'Opens', type: 'datetime-local', required: true },
      { key: 'closesAt', label: 'Closes', type: 'datetime-local', required: true },
      { key: 'addDropClosesAt', label: 'Add/drop closes', type: 'datetime-local', required: true },
      { key: 'maxCreditHours', label: 'Max credit hours', type: 'number' },
    ],
  },
  'add-drop': {
    title: 'Add/Drop Requests', group: 'Students & Registration', description: 'Review and action student add/drop requests for the current term',
    search: 'Search requests…', variant: 'queue', columns: [
      { key: 'student', label: 'Student', aliases: ['studentName'] }, { key: 'section', label: 'Section', aliases: ['sectionName'] },
      { key: 'type', label: 'Type', aliases: ['requestType'] }, { key: 'submittedAt', label: 'Submitted' }, { key: 'status', label: 'Status' },
    ],
  },
  'advisor-approvals': {
    title: 'Advisor Approvals', group: 'Students & Registration', description: 'Advisor sign-off required before add/drop requests reach the registrar',
    search: 'Search approvals…', variant: 'queue', columns: [
      { key: 'student', label: 'Student', aliases: ['studentName'] }, { key: 'advisor', label: 'Advisor', aliases: ['advisorName'] },
      { key: 'section', label: 'Section', aliases: ['sectionName'] }, { key: 'type', label: 'Type', aliases: ['requestType'] }, { key: 'status', label: 'Status' },
    ],
  },
  'grading-schemes': {
    title: 'Grading Scheme', group: 'Assessment & Results', description: 'Standard undergraduate scale — editable letter, mark and GPA mapping',
    action: 'Save Scheme', search: 'Search grades…', variant: 'grading', columns: [
      { key: 'letter', label: 'Letter', aliases: ['grade'] }, { key: 'minimumPercent', label: 'Min %', aliases: ['minPercent'] },
      { key: 'maximumPercent', label: 'Max %', aliases: ['maxPercent'] }, { key: 'gpa', label: 'GPA' }, { key: 'isPassing', label: 'Pass', aliases: ['pass'] },
      { key: 'isDefault', label: 'Default', aliases: ['default'] },
    ], fields: [
      { key: 'name', label: 'Scheme name' }, { key: 'gradingScale', label: 'Grading scale', type: 'select', options: ['Undergraduate', 'Graduate'] },
    ],
  },
  results: {
    title: 'Marks & Result Processing', group: 'Assessment & Results', description: 'Enter continuous assessment marks and calculate term totals',
    search: 'Search students…', variant: 'marks', columns: [
      { key: 'student', label: 'Student', aliases: ['studentName'] }, { key: 'quiz', label: 'Quiz (10%)' }, { key: 'assignment', label: 'Assignment (15%)' },
      { key: 'midterm', label: 'Midterm (25%)' }, { key: 'final', label: 'Final (40%)' }, { key: 'lab', label: 'Lab (10%)' },
      { key: 'total', label: 'Total' }, { key: 'grade', label: 'Grade' },
    ],
  },
  'result-approval': {
    title: 'Result Approval & Publishing', group: 'Assessment & Results', description: 'Submitted results awaiting approval before publication',
    search: 'Search results…', variant: 'approval', columns: [
      { key: 'sectionName', label: 'Section' }, { key: 'studentName', label: 'Student' },
      { key: 'termName', label: 'Term' }, { key: 'totalMarks', label: 'Total' },
      { key: 'letterGrade', label: 'Grade' }, { key: 'submittedAt', label: 'Submitted' }, { key: 'status', label: 'Status' },
    ],
  },
  transcripts: {
    title: 'Transcripts & Degree Audit', group: 'Assessment & Results', description: 'Review academic history, graduation progress and degree requirements',
    search: 'Search student by name or ID…', variant: 'transcripts', columns: [
      { key: 'student', label: 'Student', aliases: ['studentName'] }, { key: 'program', label: 'Program', aliases: ['programName'] },
      { key: 'cgpa', label: 'CGPA' }, { key: 'creditsEarned', label: 'Credits Earned' }, { key: 'status', label: 'Degree Status' },
    ],
  },
};

const breadcrumbsByGroup: Record<string, string> = {
  Curriculum: 'Curriculum',
  'Academic Calendar': 'Academic Calendar',
  'Teaching Operations': 'Teaching Operations',
  'Students & Registration': 'Students & Registration',
  'Assessment & Results': 'Assessment & Results',
};

function optionsForField(field: FieldSpec, departmentOptions: AcademicLookupOption[]): Array<{ value: string; label: string }> {
  if (field.key === 'departmentId') {
    return departmentOptions.map((option) => ({ value: String(option.id), label: option.label }));
  }
  return (field.options ?? []).map((option) => typeof option === 'string'
    ? { value: option, label: option }
    : option);
}

function dateTimeLocalInput(value: string): string {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function valueFor(record: AcademicRecord, column: ColumnSpec): unknown {
  const keys = [column.key, ...(column.aliases ?? [])];
  for (const key of keys) {
    const snake = key.replace(/[A-Z]/g, (letter) => `_${letter.toLocaleLowerCase()}`);
    const value = record[key] ?? record[snake];
    if (value !== undefined && value !== null) return value;
  }
  return undefined;
}

function displayValue(value: unknown): string {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value) ?? '—';
  return String(value);
}

function statusVariant(value: unknown): 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'primary' {
  const status = String(value ?? '').toLocaleLowerCase();
  if (['active', 'approved', 'open', 'published', 'passed', 'complete', 'completed'].includes(status)) return 'success';
  if (['pending', 'scheduled', 'planned', 'in progress', 'needs instructor'].includes(status)) return 'warning';
  if (['rejected', 'failed', 'full', 'closed', 'archived'].includes(status)) return 'danger';
  if (['draft', 'registration open'].includes(status)) return 'primary';
  if (['online', 'hybrid'].includes(status)) return 'info';
  return 'neutral';
}

function StatusTag({ value }: { value: unknown }) {
  const label = displayValue(value);
  return <Badge variant={statusVariant(value)} className="academic-status-tag">{label}</Badge>;
}

function AcademicPageHeader({ spec, onAction }: { spec: PageSpec; onAction?: () => void }) {
  return (
    <header className="academic-page-header">
      <nav aria-label="Breadcrumbs" className="academic-breadcrumbs">
        <Link to="/admin/academic/dashboard">Academic Dashboard</Link>
        <ChevronRight aria-hidden="true" />
        <span>{breadcrumbsByGroup[spec.group] ?? spec.group}</span>
        <ChevronRight aria-hidden="true" />
        <span aria-current="page">{spec.title}</span>
      </nav>
      <div className="academic-page-heading">
        <div>
          <h1>{spec.title}</h1>
          <p>{spec.description}</p>
        </div>
        {spec.action && onAction ? <Button size="sm" onClick={onAction}><Plus aria-hidden="true" />{spec.action}</Button> : null}
      </div>
    </header>
  );
}

function RecordsTable({
  rows, columns, emptyText, selectedId, onSelect, onEdit, onRowAction, sectionActions, onSectionChanged,
}: {
  rows: AcademicRecord[];
  columns: ColumnSpec[];
  emptyText: string;
  selectedId?: number;
  onSelect?: (record: AcademicRecord) => void;
  onEdit?: (record: AcademicRecord) => void;
  onRowAction?: (record: AcademicRecord, action: 'approve' | 'reject' | 'publish') => void;
  sectionActions?: boolean;
  onSectionChanged?: () => void;
}) {
  return (
    <div className="academic-table-scroll">
      <table className="academic-table">
        <thead><tr>{columns.map((column) => <th key={column.key}>{column.label ?? column.key}</th>)}{onEdit || onRowAction || sectionActions ? <th className="academic-actions-heading">Actions</th> : null}</tr></thead>
        <tbody>
          {rows.map((record) => (
            <tr key={record.id} className={`${selectedId === record.id ? 'is-selected' : ''} ${onSelect ? 'is-clickable' : ''}`} onClick={onSelect ? () => onSelect(record) : undefined}>
              {columns.map((column) => {
                const value = valueFor(record, column);
                return <td key={column.key}>{column.key.toLocaleLowerCase().includes('status') || column.key === 'isActive' ? <StatusTag value={typeof value === 'boolean' ? value ? 'Active' : 'Inactive' : value} /> : displayValue(value)}</td>;
              })}
              {onEdit || onRowAction || sectionActions ? (
                <td className="academic-row-actions">
                  <div className="academic-action-buttons">
                    {onEdit ? <Button size="xs" variant="outline" onClick={(event) => { event.stopPropagation(); onEdit(record); }}>Edit</Button> : null}
                    {onRowAction ? <><Button size="xs" variant="outline" onClick={(event) => { event.stopPropagation(); onRowAction(record, 'approve'); }}>Approve</Button><Button size="xs" variant="outline" onClick={(event) => { event.stopPropagation(); onRowAction(record, 'publish'); }}>Publish</Button></> : null}
                    {sectionActions ? <SectionRowActions id={Number(record.id)} status={String(valueFor(record, { key: 'status' }) ?? '')} onChanged={onSectionChanged ?? (() => undefined)} /> : null}
                  </div>
                </td>
              ) : null}
            </tr>
          ))}
          {rows.length === 0 ? <tr><td className="academic-empty-cell" colSpan={columns.length + (onEdit || onRowAction || sectionActions ? 1 : 0)}>{emptyText}</td></tr> : null}
        </tbody>
      </table>
    </div>
  );
}

function ResourceForm({
  open, onOpenChange, spec, record, busy, error, onSubmit, departmentOptions, canSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spec: PageSpec;
  record: AcademicRecord | null;
  busy: boolean;
  error: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  departmentOptions: AcademicLookupOption[];
  canSave: boolean;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const next: Record<string, string> = {};
    for (const field of spec.fields ?? []) {
      const value = record ? displayValue(valueFor(record, { key: field.key })) : field.defaultValue ?? '';
      next[field.key] = field.type === 'datetime-local' ? dateTimeLocalInput(value) : value;
    }
    setValues(next);
  }, [record, spec.fields, open]);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="academic-sheet">
        <SheetHeader className="academic-sheet-header">
          <SheetTitle>{record ? `Edit ${spec.title.replace(/s$/, '')}` : `Add ${spec.title.replace(/s$/, '')}`}</SheetTitle>
          <SheetDescription>Enter the academic details, then save your changes.</SheetDescription>
        </SheetHeader>
        <form className="academic-sheet-form" onSubmit={(event) => { event.preventDefault(); onSubmit(event); }}>
          {(spec.fields ?? []).map((field) => (
            <label className="academic-field" key={field.key}>
              <span>{field.label}</span>
              {field.type === 'select'
                ? <Select name={field.key} className="academic-control" required={field.required} disabled={field.key === 'departmentId' && !canSave} value={values[field.key] ?? ''} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}><option value="">Select {field.label.toLocaleLowerCase()}</option>{optionsForField(field, departmentOptions).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select>
                : <Input name={field.key} className="academic-control" type={field.type ?? 'text'} required={field.required} value={values[field.key] ?? ''} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} />}
            </label>
          ))}
          {error ? <p role="alert" className="academic-inline-error">{error}</p> : null}
          <div className="academic-sheet-actions"><Button type="submit" disabled={busy || !canSave}>{busy ? 'Saving…' : 'Save changes'}</Button><Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Cancel</Button></div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function MetricRow({ label, value }: { label: string; value: ReactNode }) {
  return <div className="academic-metric-row"><span>{label}</span><b>{value}</b></div>;
}

function TimetableBoard() {
  const [tab, setTab] = useState<'Timetable' | 'Rooms'>('Timetable');
  const slotsQuery = useQuery({ queryKey: ['academic-timetable-slots'], queryFn: listAcademicTimetableSlots, enabled: tab === 'Timetable', retry: false });
  const roomsQuery = useQuery({ queryKey: ['academic-rooms'], queryFn: listAcademicRooms, enabled: tab === 'Rooms', retry: false });
  const slotRows: AcademicRecord[] = (slotsQuery.data?.items ?? []).map((slot) => ({
    id: slot.id,
    courseCode: slot.courseCode ?? '',
    courseName: slot.courseName ?? '',
    section: slot.offeringSectionCode ?? '',
    dayOfWeek: slot.dayOfWeek,
    startTime: slot.startTime,
    endTime: slot.endTime,
    roomCode: slot.roomCode ?? '',
    instructorName: slot.instructorName ?? '',
    status: slot.status ?? '',
  }));
  const roomRows: AcademicRecord[] = (roomsQuery.data?.items ?? []).map((room) => ({
    id: room.id,
    code: room.code ?? room.no ?? '',
    name: room.name ?? '',
    building: room.block ?? '',
    capacity: room.capacity ?? '',
    roomType: room.type ?? room.roomType ?? '',
    status: room.status ?? '',
  }));
  const slotColumns: ColumnSpec[] = [
    { key: 'courseCode', label: 'Course' }, { key: 'courseName', label: 'Title' },
    { key: 'section', label: 'Section' }, { key: 'dayOfWeek', label: 'Day' },
    { key: 'startTime', label: 'Start' }, { key: 'endTime', label: 'End' },
    { key: 'roomCode', label: 'Room' }, { key: 'instructorName', label: 'Instructor' },
    { key: 'status', label: 'Status' },
  ];
  const roomColumns: ColumnSpec[] = [
    { key: 'code', label: 'Room' }, { key: 'name', label: 'Name' }, { key: 'building', label: 'Building' },
    { key: 'capacity', label: 'Capacity' }, { key: 'roomType', label: 'Type' }, { key: 'status', label: 'Status' },
  ];
  return <div className="academic-page-body">
    <div className="academic-tabs" role="tablist">{(['Timetable', 'Rooms'] as const).map((item) => <button key={item} type="button" role="tab" aria-selected={tab === item} className={tab === item ? 'is-active' : ''} onClick={() => setTab(item)}>{item}</button>)}</div>
    {tab === 'Timetable' ? <div className="academic-stack"><WeeklyTimetableGrid /><Card className="academic-card"><CardHeader className="academic-card-heading"><CardTitle>Timetable slots</CardTitle></CardHeader><CardContent className="academic-card-content">{slotsQuery.isError && <div role="alert">{getApiErrorMessage(slotsQuery.error, 'Unable to load timetable slots.')} <Button size="xs" variant="outline" onClick={() => void slotsQuery.refetch()}>Retry</Button></div>}{slotsQuery.isPending && <p role="status">Loading timetable slots…</p>}<RecordsTable rows={slotRows} columns={slotColumns} emptyText="No timetable slots are available." /></CardContent></Card></div> : <Card className="academic-card"><CardHeader className="academic-card-heading"><CardTitle>Room Inventory</CardTitle></CardHeader><CardContent className="academic-card-content">{roomsQuery.isError && <div role="alert">{getApiErrorMessage(roomsQuery.error, 'Unable to load rooms.')} <Button size="xs" variant="outline" onClick={() => void roomsQuery.refetch()}>Retry</Button></div>}{roomsQuery.isPending && <p role="status">Loading rooms…</p>}<RecordsTable rows={roomRows} columns={roomColumns} emptyText="No rooms have been added yet." /></CardContent></Card>}</div>;
}

function SpecializedBody({
  spec, rows, selected, onSelect, onAction, actionBusy,
}: {
  spec: PageSpec;
  rows: AcademicRecord[];
  selected: AcademicRecord | null;
  onSelect: (record: AcademicRecord) => void;
  onAction: (record: AcademicRecord, action: 'approve' | 'reject' | 'publish' | 'submit', note?: string) => void;
  actionBusy: number | null;
}) {
  const [tab, setTab] = useState('All');
  const [note, setNote] = useState('');
  const termProgressQuery = useQuery({
    queryKey: ['academic-current-term'],
    queryFn: getCurrentTermProgress,
    enabled: spec.variant === 'terms',
    retry: false,
  });
  const tabs = spec.variant === 'queue'
    ? spec.title === 'Advisor Approvals' ? ['Pending'] : ['Pending', 'Approved', 'Rejected']
    : spec.variant === 'approval' ? ['Approval Queue', 'Amendments'] : [];
  const filteredRows = tabs.length ? rows.filter((row) => tab === 'All' || tab === 'Approval Queue' || String(valueFor(row, { key: 'status' }) ?? 'Pending').toLocaleLowerCase().includes(tab.toLocaleLowerCase().split(' ')[0])) : rows;
  if (spec.variant === 'curricula') return <div className="academic-page-body academic-curriculum-layout">
    <div className="academic-curriculum-main">
      <div className="academic-curriculum-title"><div><p className="academic-breadcrumbs-inline">Curriculum › Curricula › {displayValue(rows[0] ? valueFor(rows[0], { key: 'name' }) : 'BS Computer Science v3')}</p><h2>{displayValue(rows[0] ? valueFor(rows[0], { key: 'name' }) : 'BS Computer Science — Curriculum v3')}</h2><p>132 credit hours · 8 semesters · <Badge variant="warning" className="academic-status-tag">Draft</Badge></p></div><div className="academic-button-row"><Button size="sm" variant="outline">Clone to New Version</Button><Button size="sm" variant="outline">Save Draft</Button><Button size="sm">Approve</Button></div></div>
      <div className="academic-tabs academic-semester-tabs">{Array.from({ length: 8 }, (_, index) => <button className={index === 0 ? 'is-active' : ''} key={index} type="button">Sem {index + 1}</button>)}</div>
      <Card className="academic-card"><CardHeader className="academic-card-heading"><CardTitle>Semester 1 — 16 credit hours</CardTitle><Button size="xs" variant="soft">+ Add Course</Button></CardHeader><CardContent className="academic-course-grid">{[['Core', 'CS-101', 'Intro to Programming', '3 cr'], ['Core', 'MATH-101', 'Calculus I', '3 cr'], ['Gen Ed', 'ENG-101', 'Composition I', '3 cr'], ['Core', 'PHY-101', 'Physics I', '3+1 cr'], ['Gen Ed', 'ISL-101', 'Islamic Studies', '2 cr']].map(([type, code, name, credits]) => <div className="academic-course-chip" key={code}><Badge variant={type === 'Core' ? 'primary' : 'info'} className="academic-status-tag">{type}</Badge><b>{code}</b><span>{name}</span><small>{credits}</small></div>)}</CardContent></Card>
    </div>
    <div className="academic-curriculum-side"><Card className="academic-card"><CardHeader className="academic-card-heading"><CardTitle>Credit Bucket Progress</CardTitle></CardHeader><CardContent className="academic-card-content academic-credit-list">{[['Core', '66 / 72', 92], ['General Education', '18 / 21', 86], ['Major Elective', '15 / 24', 62], ['Free Elective', '6 / 9', 67], ['Capstone / Internship', '0 / 6', 0]].map(([label, total, amount]) => <div key={String(label)}><span>{label}<small>{total}</small></span><i><b style={{ width: `${amount}%` }} /></i></div>)}<MetricRow label="Total" value="105 / 132 cr" /></CardContent></Card><Card className="academic-card academic-warning-card"><CardHeader className="academic-card-heading"><CardTitle>⚠ Validation Warnings</CardTitle></CardHeader><CardContent className="academic-card-content">Capstone bucket has no course assigned yet<br />Major Elective short by 9 credit hours</CardContent></Card></div>
  </div>;
  if (spec.variant === 'prerequisites') return <div className="academic-page-body academic-two-column"><div className="academic-stack">
    {['Prerequisites', 'Corequisites', 'Antirequisites'].map((title, index) => <Card className="academic-card" key={title}><CardHeader className="academic-card-heading"><CardTitle>{title}</CardTitle><Button size="xs" variant="soft">+ Add</Button></CardHeader><CardContent className="academic-relation-list">{(rows.length ? rows.filter((row) => String(valueFor(row, { key: 'relationshipType', aliases: ['type'] }) ?? '').toLocaleLowerCase().includes(title.slice(0, -1).toLocaleLowerCase()) || index === 0) : []).slice(0, 3).map((row) => <div key={row.id}><b>{displayValue(valueFor(row, { key: 'relatedCourseCode', aliases: ['prerequisiteCode', 'prerequisite'] }))}</b><span>{displayValue(valueFor(row, { key: 'minimumGrade', aliases: ['minGrade'] }) ?? 'Min grade: C')}</span><button type="button" aria-label="Remove relationship">×</button></div>)}{rows.length === 0 ? <span className="academic-muted">{index === 0 ? 'CS-201 — Data Structures · Min grade: C' : index === 1 ? 'CS-301L — Database Systems Lab · Same term' : 'CS-299 — Legacy Database Fundamentals · Not both'}</span> : null}</CardContent></Card>)}
  </div><Card className="academic-card"><CardHeader className="academic-card-heading"><CardTitle>Dependency Preview</CardTitle></CardHeader><CardContent className="academic-card-content"><svg className="academic-dependency-svg" viewBox="0 0 260 220" role="img" aria-label="Course dependency diagram"><rect x="20" y="10" width="100" height="30" rx="6" /><text x="70" y="29">CS-201</text><rect x="140" y="10" width="100" height="30" rx="6" /><text x="190" y="29">MATH-201</text><path d="M70 40 130 90M190 40 130 90M130 122v38" /><rect className="academic-dependency-current" x="80" y="90" width="100" height="32" rx="6" /><text className="is-inverse" x="130" y="110">CS-301</text><rect className="academic-dependency-coreq" x="75" y="160" width="110" height="30" rx="6" /><text className="is-muted" x="130" y="179">CS-301L (coreq)</text></svg><p className="academic-muted">Solid = prerequisite · dashed = corequisite</p></CardContent></Card></div>;
  if (spec.variant === 'terms') {
    const currentTerm = termProgressQuery.data?.term;
    const milestones = currentTerm ? [
      ['Registration', currentTerm.registrationStart, currentTerm.registrationEnd],
      ['Add / Drop', null, currentTerm.addDropEnd],
      ['Withdrawal', null, currentTerm.withdrawalDeadline],
      ['Teaching', currentTerm.startDate, currentTerm.endDate],
      ['Exams', currentTerm.examStart, currentTerm.examEnd],
      ['Results', null, currentTerm.resultPublishDate],
    ] as const : [];
    return <div className="academic-page-body">
      {termProgressQuery.isError && <p role="alert" className="academic-inline-error">{getApiErrorMessage(termProgressQuery.error, 'Unable to load current-term progress.')}</p>}
      {termProgressQuery.isPending && <p role="status" className="academic-muted">Loading current-term progress…</p>}
      <Card className="academic-card"><CardContent className="academic-card-content">
        {currentTerm ? <>
          <h2>{currentTerm.name}{currentTerm.academicYear?.name ? ` · ${currentTerm.academicYear.name}` : ''}</h2>
          <p className="academic-muted">Phase: {currentTerm.computedPhase ?? currentTerm.status} · {termProgressQuery.data?.progressPercent ?? 0}% elapsed</p>
          <div className="academic-term-progress" role="progressbar" aria-label="Current term elapsed percentage" aria-valuenow={termProgressQuery.data?.progressPercent ?? 0} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${termProgressQuery.data?.progressPercent ?? 0}%` }} /></div>
          {termProgressQuery.data?.nextImportantDate && <p>Next important date: {termProgressQuery.data.nextImportantDate.name} · {termProgressQuery.data.nextImportantDate.date} ({termProgressQuery.data.nextImportantDate.daysRemaining} days)</p>}
        </> : !termProgressQuery.isPending && <p className="academic-muted">No current term has been selected.</p>}
      </CardContent></Card>
      {currentTerm && <div className="academic-term-milestones">{milestones.map(([name, first, second]) => <Card className="academic-card" key={name}><CardHeader className="academic-card-heading"><CardTitle>{name}</CardTitle></CardHeader><CardContent className="academic-card-content"><MetricRow label="Starts / opens" value={first ?? '—'} /><MetricRow label="Ends / closes" value={second ?? '—'} /></CardContent></Card>)}</div>}
      <Card className="academic-card"><CardHeader className="academic-card-heading"><CardTitle>All Terms</CardTitle></CardHeader><RecordsTable rows={rows} columns={spec.columns} emptyText="No terms have been added yet." /></Card>
    </div>;
  }
  if (spec.variant === 'timetable') return <TimetableBoard />;
  if (spec.variant === 'queue') return <div className="academic-page-body">
    <div className="academic-two-column academic-queue-layout"><Card className="academic-card"><CardHeader className="academic-card-heading"><CardTitle>Request Queue</CardTitle><div className="academic-tabs">{['Pending', 'Approved', 'Rejected'].map((item) => <button key={item} type="button" className={tab === item ? 'is-active' : ''} onClick={() => setTab(item)}>{item}</button>)}</div></CardHeader><RecordsTable rows={filteredRows} columns={spec.columns} emptyText="No requests in this queue." selectedId={selected?.id} onSelect={onSelect} /></Card>
      <Card className="academic-card"><CardHeader className="academic-card-heading"><CardTitle>Request Detail</CardTitle></CardHeader><CardContent className="academic-card-content">{selected ? <><MetricRow label="Student" value={displayValue(valueFor(selected, { key: 'student', aliases: ['studentName'] }))} /><MetricRow label="Section" value={displayValue(valueFor(selected, { key: 'section', aliases: ['sectionName'] }))} /><MetricRow label="Reason" value={displayValue(valueFor(selected, { key: 'reason' }) ?? 'Student request submitted for review')} /><MetricRow label="Seat availability" value={<StatusTag value="4 seats left" />} /><MetricRow label="Prerequisite check" value={<StatusTag value="Passed" />} /><label className="academic-field academic-note-field"><span>Note (required)</span><Textarea className="academic-control" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a note for this decision…" /></label><div className="academic-button-row"><Button size="sm" disabled={actionBusy === selected.id || !note.trim()} onClick={() => onAction(selected, 'approve', note)}>Approve</Button><Button size="sm" variant="outline" disabled={actionBusy === selected.id || !note.trim()} onClick={() => onAction(selected, 'reject', note)}>Reject</Button></div></> : <p className="academic-muted">Select a request to review its details.</p>}</CardContent></Card></div>
  </div>;
  if (spec.variant === 'instructors') return <div className="academic-page-body academic-stack"><InstructorAssignmentPanel /></div>;
  if (spec.variant === 'grading') return <div className="academic-page-body academic-two-column"><Card className="academic-card"><CardHeader className="academic-card-heading"><CardTitle>Grade Scale — live validation</CardTitle><Button size="sm">Save Scheme</Button></CardHeader><RecordsTable rows={rows} columns={spec.columns} emptyText="No grade bands are configured." /><CardContent className="academic-card-content"><div className="academic-warning-note">⚠ Grade boundaries must be continuous and must not overlap.</div></CardContent></Card><Card className="academic-card"><CardHeader className="academic-card-heading"><CardTitle>Visual Range</CardTitle></CardHeader><CardContent className="academic-grade-range">{['A', 'B+', 'B', 'C+', 'C', 'D', 'F'].map((grade, index) => <div key={grade}><i style={{ height: `${18 + index * 7}px` }} /><span>{grade}</span></div>)}</CardContent></Card></div>;
<<<<<<< HEAD
  if (spec.variant === 'marks') return <MarksProcessingPage />;
  if (spec.variant === 'approval') return <ResultApprovalPage />;
  if (spec.variant === 'transcripts') return <TranscriptDegreeAuditPage />;
=======
  if (spec.variant === 'marks') return <div className="academic-page-body"><AssessmentResultsWorkspace mode="marks" /></div>;
  if (spec.variant === 'approval') return <div className="academic-page-body"><AssessmentResultsWorkspace mode="approval" /></div>;
  if (spec.variant === 'transcripts') return <div className="academic-page-body"><AssessmentResultsWorkspace mode="transcripts" /></div>;
>>>>>>> 93111e06d7c7f2b3999076f61635e4d170fdc483
  return <Card className="academic-card"><RecordsTable rows={rows} columns={spec.columns} emptyText="No records found." /></Card>;
}

export function AcademicDesignPage({ resourceOverride }: { resourceOverride?: string } = {}) {
  const params = useParams<{ resource?: string }>();
  const location = useLocation();
  const resource = resourceOverride ?? params.resource ?? '';
  const isDashboard = location.pathname.endsWith('/dashboard') || !resource;
  const spec = pageSpecs[resource];
  const [rows, setRows] = useState<AcademicRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = resource === 'courses' || resource === 'registration-windows' || resource === 'advisor-approvals' ? 100 : 4;
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [mutationError, setMutationError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<AcademicRecord | null>(null);
  const [actionBusy, setActionBusy] = useState<number | null>(null);
  const debouncedSearch = useDebouncedValue(search, 250);
  const requestSearch = resource === 'registration-windows' ? '' : debouncedSearch;
  const departmentsQuery = useQuery({
    queryKey: ['academic-course-departments'],
    queryFn: getActiveDepartmentLookupOptions,
    enabled: resource === 'courses',
    retry: false,
  });
  const registrationTermsQuery = useQuery({
    queryKey: ['registration-window-terms'],
    queryFn: listTeachingTerms,
    enabled: resource === 'registration-windows',
    retry: false,
  });
  const registrationProgramsQuery = useQuery({
    queryKey: ['registration-window-programs'],
    queryFn: listTeachingPrograms,
    enabled: resource === 'registration-windows',
    retry: false,
  });
  const formFields = useMemo(() => {
    if (resource !== 'registration-windows' || !spec?.fields) return spec?.fields;
    return spec.fields.map((field) => {
      if (field.key === 'termId') {
        return {
          ...field,
          options: (registrationTermsQuery.data?.items ?? []).map((term) => ({
            value: String(term.id),
            label: term.name,
          })),
        };
      }
      if (field.key === 'programId') {
        return {
          ...field,
          options: (registrationProgramsQuery.data?.items ?? [])
            .filter((program) => program.isActive !== false)
            .map((program) => ({
              value: String(program.id),
              label: program.code ? `${program.code} · ${program.name}` : program.name,
            })),
        };
      }
      return field;
    });
  }, [resource, registrationProgramsQuery.data, registrationTermsQuery.data, spec]);
  const formSpec = useMemo(
    () => spec && formFields ? { ...spec, fields: formFields } : spec,
    [formFields, spec],
  );
  const departmentOptions = departmentsQuery.data ?? [];
  const canSave = resource === 'courses'
    ? !departmentsQuery.isPending && !departmentsQuery.isError && departmentOptions.length > 0
    : resource === 'registration-windows'
      ? !registrationTermsQuery.isPending
        && !registrationTermsQuery.isError
        && !registrationProgramsQuery.isPending
        && !registrationProgramsQuery.isError
        && (registrationTermsQuery.data?.items.length ?? 0) > 0
      : true;
  const departmentLookupError = resource !== 'courses'
    ? ''
    : departmentsQuery.isError
      ? getApiErrorMessage(departmentsQuery.error, 'Unable to load active departments.')
      : !departmentsQuery.isPending && departmentOptions.length === 0
        ? 'No active departments are available for new courses.'
        : '';
  const registrationLookupError = resource !== 'registration-windows'
    ? ''
    : registrationTermsQuery.isError
      ? getApiErrorMessage(registrationTermsQuery.error, 'Unable to load terms for registration windows.')
      : registrationProgramsQuery.isError
        ? getApiErrorMessage(registrationProgramsQuery.error, 'Unable to load programs for registration windows.')
        : !registrationTermsQuery.isPending && (registrationTermsQuery.data?.items.length ?? 0) === 0
          ? 'No terms are available for registration windows.'
          : '';
  const lookupError = departmentLookupError || registrationLookupError;
  const load = useCallback(async () => {
    if (!spec) return;
    setLoading(true);
    setLoadError('');
    try {
      if (resource === 'timetable' || resource === 'instructors' || resource === 'results' || resource === 'result-approval' || resource === 'transcripts') {
        setRows([]);
        setTotal(0);
        setSelected(null);
        return;
      }
      if (resource === 'offerings') {
        const result = await listCourseOfferings(debouncedSearch, page, pageSize);
        const records: AcademicRecord[] = result.items.map((offering) => ({
          id: offering.id,
          course: offering.course.title,
          courseName: offering.course.title,
          courseTitle: offering.course.title,
          department: offering.department?.name ?? '—',
          departmentName: offering.department?.name ?? '—',
          sectionsCount: offering.sectionCount,
          enrolledCapacity: `${offering.totalEnrolled} / ${offering.totalCapacity}`,
          status: offering.status,
        }));
        setRows(records);
        setTotal(result.total);
        setSelected(records[0] ?? null);
        return;
      }
      if (resource === 'sections') {
        const result = await listAcademicSections(debouncedSearch, page, pageSize);
        const records: AcademicRecord[] = result.items.map((section) => ({
          id: section.id,
          name: section.sectionCode,
          sectionCode: section.sectionCode,
          mode: section.mode ?? '',
          capacity: section.capacity ?? '',
          enrolled: section.enrolledCount ?? 0,
          instructor: section.instructor?.fullName ?? 'Unassigned',
          status: section.status,
        }));
        setRows(records);
        setTotal(result.total);
        setSelected(records[0] ?? null);
        return;
      }
      if (resource === 'advisor-approvals') {
        const result = await listAcademicAdvisorApprovals(page, pageSize);
        const records: AcademicRecord[] = result.items.map((approval) => {
          const studentId = approval.student_user_id ?? approval.studentId;
          const advisorId = approval.advisor_employee_id ?? approval.advisorEmployeeId;
          const sectionId = approval.section_id ?? approval.sectionId;
          return {
            ...approval,
            student: approval.studentName ?? (studentId == null ? 'Student details unavailable' : `Student #${String(studentId)}`),
            advisor: approval.advisorName ?? (advisorId == null ? 'Advisor details unavailable' : `Advisor #${String(advisorId)}`),
            section: approval.sectionName ?? (sectionId == null ? 'Section details unavailable' : `Section #${String(sectionId)}`),
            type: approval.requestType ?? approval.request_type ?? 'Add/drop',
            submittedAt: approval.submittedAt ?? approval.created_at ?? approval.createdAt,
          };
        });
        setRows(records);
        setTotal(result.meta.total);
        setSelected(records[0] ?? null);
        return;
      }
      const result = await getAcademicResource(resource, { page, pageSize, search: requestSearch, status: statusFilter || undefined });
      const records = resource === 'courses'
        ? result.items.map((record) => {
          const department = record.department;
          const departmentName = typeof record.departmentName === 'string'
            ? record.departmentName
            : typeof department === 'object' && department !== null && 'name' in department && typeof department.name === 'string'
              ? department.name
              : '';
          return { ...record, departmentName };
        })
        : resource === 'registration-windows'
          ? result.items.map((record) => {
            const termId = Number(record.termId);
            const programId = record.programId == null ? null : Number(record.programId);
            const term = registrationTermsQuery.data?.items.find((item) => item.id === termId);
            const program = programId == null
              ? null
              : registrationProgramsQuery.data?.items.find((item) => item.id === programId);
            return {
              ...record,
              termName: term?.name ?? `Term ${termId}`,
              programName: programId == null ? 'All programs' : program?.name ?? `Program ${programId}`,
              creditLimit: record.maxCreditHours ?? record.effectiveMaxCreditHours ?? '—',
              status: record.computedState ?? record.status,
            };
          })
          : result.items;
      setRows(records);
      setTotal(result.meta.total);
      setSelected((current) => current ? records.find((item) => item.id === current.id) ?? null : records[0] ?? null);
    } catch (cause) {
      setLoadError(getApiErrorMessage(cause, `Unable to load ${spec.title.toLocaleLowerCase()}.`));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, registrationProgramsQuery.data, registrationTermsQuery.data, requestSearch, resource, spec, statusFilter]);
  useEffect(() => { void load(); }, [load, retry]);
  const filteredRows = useMemo(() => {
    if (!search.trim() || spec?.variant === 'queue') return rows;
    const term = search.trim().toLocaleLowerCase();
    return rows.filter((row) => JSON.stringify(row).toLocaleLowerCase().includes(term));
  }, [rows, search, spec?.variant]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formSpec?.fields) return;
    const form = new FormData(event.currentTarget);
    const payload: Record<string, string | number> = {};
    for (const field of formSpec.fields) {
      const value = String(form.get(field.key) ?? '').trim();
      if (!value) continue;
      if (field.type === 'datetime-local') {
        const parsedDate = new Date(value);
        if (!Number.isFinite(parsedDate.getTime())) {
          setMutationError(`${field.label} must be a valid date and time.`);
          return;
        }
        payload[field.key] = parsedDate.toISOString();
      } else if (field.type === 'number' || (resource === 'registration-windows' && ['termId', 'programId'].includes(field.key))) {
        payload[field.key] = Number(value);
      } else {
        payload[field.key] = value;
      }
    }
    if (resource === 'courses' && !canSave) {
      setMutationError(departmentLookupError || 'Select an active department before saving the course.');
      return;
    }
    setSaving(true);
    setMutationError('');
    setNotice('');
    try {
      if (editing) {
        if (resource === 'courses') {
          const version = Number(editing.version);
          if (!Number.isInteger(version) || version < 0) throw new Error('The course version is unavailable. Refresh the catalog and try again.');
          payload.version = version;
        }
        await updateAcademicRecord(resource, editing.id, payload);
      }
      else await createAcademicRecord(resource, payload);
      setFormOpen(false);
      setEditing(null);
      setNotice(`${spec.title.replace(/s$/, '')} saved.`);
      await load();
    } catch (cause) {
      setMutationError(getApiErrorMessage(cause, `Unable to save ${spec.title.toLocaleLowerCase()}.`));
    } finally {
      setSaving(false);
    }
  };
  const runAction = async (record: AcademicRecord, action: 'approve' | 'reject' | 'publish' | 'submit', note?: string) => {
    setActionBusy(record.id);
    setMutationError('');
    setNotice('');
    try {
      if (resource === 'advisor-approvals' && (action === 'approve' || action === 'reject')) {
        await decideAcademicAdvisorApproval(record.id, action, note ?? '');
      } else {
        await academicRecordAction(resource, record.id, action, note ? { note } : undefined);
      }
      const outcome = action === 'submit' ? 'submitted' : action === 'publish' ? 'published' : action === 'reject' ? 'rejected' : 'approved';
      setNotice(`Record ${outcome}.`);
      await load();
    } catch (cause) {
      setMutationError(getApiErrorMessage(cause, `Unable to ${action} this record.`));
    } finally {
      setActionBusy(null);
    }
  };

  if (isDashboard) return <AcademicDashboardPage />;
  if (!spec) return <div role="alert" className="academic-error-banner">This academic page is not configured.</div>;
  if (resource === 'registration-windows') return (
    <div className="academic-page">
      <AcademicPageHeader spec={spec} />
      <RegistrationWindowsPanel />
    </div>
  );
  if (resource === 'add-drop') return (
    <div className="academic-page">
      <AcademicPageHeader spec={spec} />
      <AddDropOperationsPanel />
    </div>
  );
  if (resource === 'advisor-approvals') return (
    <div className="academic-page">
      <AcademicPageHeader spec={spec} />
      <AdvisorAssignmentsPanel />
    </div>
  );
  if (resource === 'batches') return (
    <div className="academic-page">
      <AcademicPageHeader spec={spec} />
      <BatchAdvancePanel />
    </div>
  );
  const onOpenForm = () => {
    setEditing(null);
    setMutationError('');
    setFormOpen(true);
  };
  const onEdit = (record: AcademicRecord) => {
    setEditing(record);
    setMutationError('');
    setFormOpen(true);
  };

  return (
    <div className="academic-page">
      <AcademicPageHeader spec={spec} onAction={spec.variant === 'grading' ? undefined : onOpenForm} />
      {notice ? <p role="status" className="academic-success-banner">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss message">×</button></p> : null}
      {loadError ? <div role="alert" className="academic-error-banner"><CircleAlert />{loadError}<Button size="xs" variant="outline" onClick={() => setRetry((value) => value + 1)}><RefreshCw />Retry</Button></div> : null}
      {mutationError && !formOpen ? <p role="alert" className="academic-inline-error">{mutationError}</p> : null}
      {resource === 'offerings' ? <OfferingGenerationPanel onGenerated={load} /> : null}
      {spec.variant !== 'timetable' && spec.variant !== 'queue' && spec.variant !== 'terms' && spec.variant !== 'curricula' && spec.variant !== 'prerequisites' && spec.variant !== 'instructors' && spec.variant !== 'grading' && spec.variant !== 'marks' && spec.variant !== 'approval' && spec.variant !== 'transcripts' ? (
        <div className="academic-page-body">
          {spec.fields ? (
            <Card className="academic-card">
              <CardHeader className="academic-card-heading"><CardTitle>Add / Edit {spec.title.replace(/s$/, '')}</CardTitle></CardHeader>
              <CardContent className="academic-card-content">
                {lookupError && <p role="alert" className="academic-inline-error">{lookupError}{departmentsQuery.isError && <Button size="xs" variant="outline" onClick={() => void departmentsQuery.refetch()}>Retry departments</Button>}{resource === 'registration-windows' && (registrationTermsQuery.isError || registrationProgramsQuery.isError) && <Button size="xs" variant="outline" onClick={() => { void registrationTermsQuery.refetch(); void registrationProgramsQuery.refetch(); }}>Retry options</Button>}</p>}
                {resource === 'registration-windows' && (registrationTermsQuery.isPending || registrationProgramsQuery.isPending) && <p role="status">Loading terms and programs…</p>}
                <form className="academic-resource-form" onSubmit={(event) => void onSubmit(event)}>
                  <div className="academic-form-preview">
                    {(formSpec?.fields ?? []).map((field) => (
                      <label className="academic-field" key={field.key}>
                        <span>{field.label}</span>
                        {field.type === 'select'
                          ? <Select name={field.key} className="academic-control" defaultValue={field.defaultValue ?? ''} required={field.required} disabled={['departmentId', 'termId', 'programId'].includes(field.key) && !canSave}>
                            <option value="">Select {field.label.toLocaleLowerCase()}</option>
                            {optionsForField(field, departmentOptions).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                          </Select>
                          : <Input name={field.key} className="academic-control" placeholder={field.label} type={field.type ?? 'text'} required={field.required} />}
                      </label>
                    ))}
                  </div>
                  <div className="academic-button-row">
                    <Button size="sm" type="submit" disabled={saving || !canSave}>Save</Button>
                    <Button size="sm" type="reset" variant="outline" disabled={saving}>Reset</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}
          <Card className="academic-card"><CardContent className="academic-card-content">
            <div className="academic-toolbar"><div className="academic-search"><Search aria-hidden="true" /><Input className="academic-control" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={spec.search} /></div>{resource !== 'offerings' && resource !== 'sections' ? <Select aria-label="Filter by status" className="academic-control" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option value="">All statuses</option>{resource === 'registration-windows' ? <><option value="draft">Draft</option><option value="scheduled">Scheduled</option><option value="open">Open</option><option value="closed">Closed</option></> : <><option value="ACTIVE">Active</option><option value="DRAFT">Draft</option><option value="ARCHIVED">Archived</option></>}</Select> : null}</div>
            <RecordsTable rows={filteredRows} columns={spec.columns} emptyText={loading ? 'Loading records…' : 'No records found.'} onEdit={spec.fields ? onEdit : undefined} sectionActions={resource === 'sections'} onSectionChanged={() => void load()} />
            <div className="academic-table-footer"><span>Showing {total ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)}` : '0'} of {total} {spec.title.toLocaleLowerCase()}</span><div className="academic-pagination"><Button size="xs" variant="outline" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>‹</Button><span>{page}</span><Button size="xs" variant="outline" disabled={page * pageSize >= total} onClick={() => setPage((current) => current + 1)}>›</Button></div></div>
          </CardContent></Card>
        </div>
      ) : <SpecializedBody spec={spec} rows={filteredRows} selected={selected} onSelect={setSelected} onAction={(record, action, note) => void runAction(record, action, note)} actionBusy={actionBusy} />}
      {spec.fields ? <ResourceForm open={formOpen} onOpenChange={setFormOpen} spec={formSpec ?? spec} record={editing} busy={saving} error={mutationError || lookupError} onSubmit={(event) => void onSubmit(event)} departmentOptions={departmentOptions} canSave={canSave} /> : null}
    </div>
  );
}

function useDebouncedValue(value: string, delay: number): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value.trim()), delay);
    return () => window.clearTimeout(timer);
  }, [delay, value]);
  return debounced;
}
