import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { getApiErrorMessage } from '@/services/apiErrors';
import { ApiError } from '@/shared/api/errors';
import { apiEndpoints, endpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import {
  useAcademicStructureDelete,
  useAcademicStructureMutation,
  useAcademicStructureResources,
  type StructureKind,
  type StructureRecord,
  useCurrentAcademicWindows,
} from './hooks/useAcademicStructureResources';
import { ProgrammeGradingAssignmentsPanel } from './ProgrammeGradingAssignmentsPanel';

type FormValue = string | number | boolean | null;
type FormValues = Record<string, FormValue>;
type ReferenceKind = 'faculties' | 'departments' | 'degreeTypes' | 'degrees' | 'programmes' | 'academicYears' | 'semesters' | 'admissionSessions' | 'curriculumVersions' | 'rooms' | 'sectionInstructors' | 'cohorts' | 'cohortSections';
type FieldType = 'text' | 'number' | 'date' | 'datetime-local' | 'email' | 'select' | 'checkbox' | 'reference';
type Field = {
  name: string;
  label: string;
  type?: FieldType;
  referenceKind?: ReferenceKind;
  required?: boolean;
  options?: string[];
  defaultValue?: FormValue;
  nullable?: boolean;
};

const fields: Record<StructureKind, Field[]> = {
  institution: [
    { name: 'name', label: 'Institution name', required: true },
    { name: 'shortName', label: 'Short name', nullable: true },
    { name: 'code', label: 'Code', required: true },
    { name: 'institutionType', label: 'Institution type', type: 'select', options: ['UNIVERSITY', 'COLLEGE', 'INSTITUTE'], required: true, defaultValue: 'UNIVERSITY' },
    { name: 'email', label: 'Email', type: 'email', required: true },
    { name: 'phone', label: 'Phone', nullable: true },
    { name: 'website', label: 'Website', nullable: true },
    { name: 'address', label: 'Address', nullable: true },
    { name: 'city', label: 'City', nullable: true },
    { name: 'country', label: 'Country', nullable: true },
    { name: 'status', label: 'Status', type: 'select', options: ['ACTIVE', 'INACTIVE'], required: true, defaultValue: 'ACTIVE' },
  ],
  faculties: [
    { name: 'code', label: 'Faculty code', required: true },
    { name: 'name', label: 'Faculty name', required: true },
    { name: 'unitType', label: 'Unit type', type: 'select', options: ['FACULTY'], required: true, defaultValue: 'FACULTY' },
    { name: 'shortName', label: 'Short name', nullable: true },
    { name: 'description', label: 'Description', nullable: true },
    { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
  ],
  departments: [
    { name: 'code', label: 'Department code', required: true },
    { name: 'name', label: 'Department name', required: true },
    { name: 'academicUnitId', label: 'Faculty', type: 'reference', referenceKind: 'faculties', required: true },
    { name: 'shortName', label: 'Short name', nullable: true },
    { name: 'description', label: 'Description', nullable: true },
    { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
  ],
  degreeTypes: [
    { name: 'code', label: 'Degree type code', required: true },
    { name: 'name', label: 'Degree type name', required: true },
    { name: 'level', label: 'Level', nullable: true },
    { name: 'awardLevel', label: 'Award level', type: 'select', nullable: true, options: ['SHORT_COURSE', 'CERTIFICATE', 'DIPLOMA', 'ASSOCIATE_DEGREE', 'BACHELOR', 'POST_GRADUATE_DIPLOMA', 'MASTER', 'MPHIL', 'DOCTORATE'] },
    { name: 'isDegreeGranting', label: 'Degree granting', type: 'checkbox', defaultValue: false },
    { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
  ],
  degrees: [
    { name: 'name', label: 'Degree name', required: true },
    { name: 'abbreviation', label: 'Abbreviation', required: true },
    { name: 'degreeTypeId', label: 'Degree type', type: 'reference', referenceKind: 'degreeTypes', nullable: true },
    { name: 'typicalDuration', label: 'Typical duration (years)', nullable: true },
    { name: 'description', label: 'Description', nullable: true },
    { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
  ],
  programmes: [
    { name: 'code', label: 'Programme code', required: true },
    { name: 'name', label: 'Programme name', required: true },
    { name: 'departmentId', label: 'Department', type: 'reference', referenceKind: 'departments', required: true },
    { name: 'degreeId', label: 'Degree', type: 'reference', referenceKind: 'degrees', required: true },
    { name: 'shortName', label: 'Short name' },
    { name: 'hecCode', label: 'HEC code' },
    { name: 'academicLevel', label: 'Academic level' },
    { name: 'studyMode', label: 'Study mode', type: 'select', options: ['Regular', 'Morning', 'Evening', 'Weekend', 'Distance Learning', 'Online'] },
    { name: 'minimumPercentage', label: 'Minimum percentage', type: 'number' },
    { name: 'creditHours', label: 'Credit hours', type: 'number', nullable: true },
    { name: 'totalSemesters', label: 'Total semesters', type: 'number', nullable: true },
    { name: 'durationValue', label: 'Duration value', type: 'number', nullable: true },
    { name: 'durationUnit', label: 'Duration unit', type: 'select', options: ['YEARS', 'SEMESTERS', 'MONTHS', 'WEEKS', 'HOURS'], nullable: true },
    { name: 'approvedIntakeCapacity', label: 'Approved intake capacity', type: 'number', nullable: true },
    { name: 'entryRequirement', label: 'Entry requirement', nullable: true },
    { name: 'description', label: 'Description', nullable: true },
    { name: 'isPublic', label: 'Published on public site', type: 'checkbox', defaultValue: false },
  ],
  academicYears: [
    { name: 'code', label: 'Academic year code', required: true },
    { name: 'name', label: 'Academic year name', required: true },
    { name: 'startDate', label: 'Start date', type: 'date', required: true },
    { name: 'endDate', label: 'End date', type: 'date', required: true },
    { name: 'status', label: 'Status', type: 'select', options: ['DRAFT', 'UPCOMING', 'ACTIVE', 'COMPLETED', 'ARCHIVED'] },
    { name: 'isActive', label: 'Active', type: 'checkbox' },
    { name: 'description', label: 'Description', nullable: true },
  ],
  semesters: [
    { name: 'academicYearId', label: 'Academic year', type: 'reference', referenceKind: 'academicYears', required: true },
    { name: 'code', label: 'Semester code', required: true },
    { name: 'name', label: 'Semester name', required: true },
    { name: 'sequenceNumber', label: 'Sequence number', type: 'number', required: true },
    { name: 'termType', label: 'Term type', type: 'select', options: ['REGULAR', 'SUMMER'], defaultValue: 'REGULAR' },
    { name: 'season', label: 'Season', type: 'select', nullable: true, options: ['FALL', 'SPRING', 'SUMMER', 'WINTER'] },
    { name: 'startDate', label: 'Start date', type: 'date', required: true },
    { name: 'endDate', label: 'End date', type: 'date', required: true },
    { name: 'registrationStart', label: 'Registration opens', type: 'date', nullable: true },
    { name: 'registrationEnd', label: 'Registration closes', type: 'date', nullable: true },
    { name: 'teachingStart', label: 'Teaching starts', type: 'date', nullable: true },
    { name: 'teachingEnd', label: 'Teaching ends', type: 'date', nullable: true },
    { name: 'examinationStart', label: 'Examinations start', type: 'date', nullable: true },
    { name: 'examinationEnd', label: 'Examinations end', type: 'date', nullable: true },
    { name: 'status', label: 'Status', type: 'select', options: ['DRAFT', 'UPCOMING', 'ACTIVE', 'COMPLETED', 'ARCHIVED'] },
    { name: 'isActive', label: 'Active', type: 'checkbox' },
    { name: 'description', label: 'Description', nullable: true },
  ],
  calendarWindows: [
    { name: 'academicYearId', label: 'Academic year', type: 'reference', referenceKind: 'academicYears', required: true },
    { name: 'semesterId', label: 'Semester', type: 'reference', referenceKind: 'semesters', nullable: true },
    { name: 'title', label: 'Event title', required: true },
    { name: 'eventType', label: 'Event type', type: 'select', required: true, options: ['ADMISSION_DEADLINE', 'REGISTRATION', 'ORIENTATION', 'CLASSES_BEGIN', 'MIDTERM_EXAM', 'FINAL_EXAM', 'RESULT_ANNOUNCEMENT', 'HOLIDAY', 'UNIVERSITY_EVENT', 'OTHER'] },
    { name: 'windowType', label: 'Academic window type', type: 'select', nullable: true, options: ['ADMISSION', 'REGISTRATION', 'ADD_DROP', 'FEE_PAYMENT', 'CLASSES', 'MID_EXAMS', 'FINAL_EXAMS', 'RESULT_DECLARATION'] },
    { name: 'startsAt', label: 'Starts', type: 'datetime-local', required: true },
    { name: 'endsAt', label: 'Ends', type: 'datetime-local', required: true },
    { name: 'location', label: 'Location', nullable: true },
    { name: 'description', label: 'Description', nullable: true },
    { name: 'isAllDay', label: 'All day', type: 'checkbox', defaultValue: false },
    { name: 'isPublished', label: 'Published', type: 'checkbox', defaultValue: false },
    { name: 'visibility', label: 'Visibility', type: 'select', options: ['PUBLIC', 'STUDENTS', 'STAFF', 'ADMIN'] },
  ],
  rooms: [
    { name: 'code', label: 'Room code', required: true },
    { name: 'name', label: 'Room name', nullable: true },
    { name: 'block', label: 'Block', required: true },
    { name: 'floor', label: 'Floor', nullable: true },
    { name: 'type', label: 'Room type', required: true },
    { name: 'capacity', label: 'Capacity', type: 'number', required: true },
    { name: 'equipment', label: 'Equipment', nullable: true },
    { name: 'area', label: 'Area', type: 'number', nullable: true },
    { name: 'description', label: 'Description', nullable: true },
    { name: 'status', label: 'Status', type: 'select', options: ['AVAILABLE', 'UNDER_MAINTENANCE', 'INACTIVE'] },
  ],
  cohorts: [
    { name: 'code', label: 'Cohort code', required: true },
    { name: 'name', label: 'Cohort name', required: true },
    { name: 'programId', label: 'Programme', type: 'reference', referenceKind: 'programmes', required: true },
    { name: 'curriculumVersionId', label: 'Approved/published curriculum version', type: 'reference', referenceKind: 'curriculumVersions', required: true },
    { name: 'admissionSessionId', label: 'Admission session', type: 'reference', referenceKind: 'admissionSessions', nullable: true },
    { name: 'entrySemesterId', label: 'Entry semester', type: 'reference', referenceKind: 'semesters', nullable: true },
    { name: 'startDate', label: 'Start date (if no entry semester)', type: 'date', nullable: true },
    { name: 'endDate', label: 'End date (if no entry semester)', type: 'date', nullable: true },
    { name: 'expectedCompletionSemesterId', label: 'Expected completion semester', type: 'reference', referenceKind: 'semesters', nullable: true },
    { name: 'intakeCapacity', label: 'Intake capacity', type: 'number', nullable: true },
    { name: 'status', label: 'Status', type: 'select', options: ['PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED'] },
    { name: 'notes', label: 'Notes', nullable: true },
  ],
  admissionSessions: [
    { name: 'name', label: 'Session name', required: true },
    { name: 'academicYear', label: 'Academic year label', required: true },
    { name: 'sessionType', label: 'Session type', type: 'select', required: true, options: ['SPRING', 'FALL', 'SUMMER', 'OTHER'] },
    { name: 'applicationStartDate', label: 'Application opens', type: 'date', required: true },
    { name: 'applicationEndDate', label: 'Application closes', type: 'date', required: true },
    { name: 'academicYearId', label: 'Academic year', type: 'reference', referenceKind: 'academicYears', nullable: true },
    { name: 'intakeSemesterId', label: 'Intake semester', type: 'reference', referenceKind: 'semesters', nullable: true },
    { name: 'description', label: 'Description', nullable: true },
    { name: 'status', label: 'Status', type: 'select', required: true, options: ['DRAFT', 'UPCOMING', 'OPEN', 'CLOSED', 'ARCHIVED'], defaultValue: 'DRAFT' },
    { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
  ],
  sections: [],
};

const titles: Record<StructureKind, string> = {
  institution: 'Institution profile',
  faculties: 'Faculties',
  departments: 'Departments',
  degreeTypes: 'Degree types',
  degrees: 'Degrees',
  programmes: 'Programmes',
  academicYears: 'Academic years',
  semesters: 'Semesters',
  calendarWindows: 'Calendar events and windows',
  rooms: 'Rooms',
  cohorts: 'Batches and cohorts',
  admissionSessions: 'Admission sessions',
  sections: 'Sections',
};

const formValueSchema = z.union([z.string(), z.number().finite(), z.boolean(), z.null()]);

function schemaFor(kind: StructureKind): z.ZodType<FormValues> {
  return z.record(formValueSchema).superRefine((values, context) => {
    for (const field of fields[kind]) {
      const value = values[field.name];
      if (field.required && (value === undefined || value === null || value === '')) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: [field.name], message: `${field.label} is required.` });
      }
      if ((field.type === 'number' || field.type === 'reference') && value !== undefined && value !== null && value !== '' && (typeof value !== 'number' || !Number.isFinite(value))) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: [field.name], message: `${field.label} must be a valid number.` });
      }
      if (field.type === 'email' && typeof value === 'string' && value && !z.string().email().safeParse(value).success) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: [field.name], message: 'Enter a valid email address.' });
      }
      if (field.type === 'date' && typeof value === 'string' && value && !z.string().date().safeParse(value).success) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: [field.name], message: `${field.label} must be a valid date.` });
      }
      if (field.type === 'datetime-local' && typeof value === 'string' && value && !Number.isFinite(new Date(value).getTime())) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: [field.name], message: `${field.label} must be a valid date and time.` });
      }
      if (field.options && value !== undefined && value !== null && value !== '' && !field.options.includes(String(value))) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: [field.name], message: `Choose a valid ${field.label.toLowerCase()}.` });
      }
    }

    const startDate = values.startDate;
    const endDate = values.endDate;
    if ((kind === 'academicYears' || kind === 'semesters') && typeof startDate === 'string' && typeof endDate === 'string' && endDate < startDate) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['endDate'], message: 'End date must be on or after start date.' });
    }
    if (kind === 'calendarWindows' && typeof values.startsAt === 'string' && typeof values.endsAt === 'string' && values.endsAt < values.startsAt) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['endsAt'], message: 'End time must be on or after start time.' });
    }
    if (kind === 'admissionSessions' && typeof values.applicationStartDate === 'string' && typeof values.applicationEndDate === 'string' && values.applicationEndDate < values.applicationStartDate) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['applicationEndDate'], message: 'Application close date must be on or after the open date.' });
    }
    if (kind === 'cohorts') {
      const hasEntrySemester = typeof values.entrySemesterId === 'number' && values.entrySemesterId > 0;
      const hasDateRange = typeof values.startDate === 'string' && Boolean(values.startDate) && typeof values.endDate === 'string' && Boolean(values.endDate);
      if (!hasEntrySemester && !hasDateRange) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ['entrySemesterId'], message: 'Select an entry semester or provide both start and end dates.' });
      }
      if (typeof values.startDate === 'string' && typeof values.endDate === 'string' && values.startDate && values.endDate && values.endDate < values.startDate) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ['endDate'], message: 'Cohort end date must be on or after its start date.' });
      }
    }
  });
}

function inputValue(field: Field, value: unknown): FormValue {
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    if (field.type === 'datetime-local' && typeof value === 'string' && value) {
      const date = new Date(value);
      if (Number.isFinite(date.getTime())) {
        return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
      }
    }
    return value;
  }
  return field.defaultValue ?? '';
}

function requestValues(kind: StructureKind, values: FormValues): StructureRecord {
  const body: StructureRecord = {};
  for (const field of fields[kind]) {
    const value = values[field.name];
    if (value === undefined || value === '' || value === null) {
      if (field.nullable) body[field.name] = null;
      continue;
    }
    body[field.name] = field.type === 'datetime-local' && typeof value === 'string'
      ? new Date(value).toISOString()
      : value;
  }
  return body;
}

const deletableKinds = new Set<StructureKind>(['faculties', 'departments', 'academicYears']);

export default function AcademicStructureResourcePage({ kind }: { kind: StructureKind }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<StructureRecord | null>(null);
  const [gradingProgramme, setGradingProgramme] = useState<StructureRecord | null>(null);
  const [message, setMessage] = useState('');
  const query = useAcademicStructureResources(kind, page, search);
  const mutation = useAcademicStructureMutation(kind);
  const remove = useAcademicStructureDelete(kind);
  const form = useForm<FormValues>({ defaultValues: {} });
  const activeFields = fields[kind];
  const rows = query.data?.rows ?? [];
  const supportsServerSearch = kind !== 'institution';
  const openForm = (row?: StructureRecord) => {
    setEditing(row ?? {});
    form.reset(Object.fromEntries(activeFields.map((field) => [
      field.name,
      inputValue(field, row?.[field.name] ?? field.defaultValue ?? (field.type === 'checkbox' ? false : '')),
    ])));
    setMessage('');
  };
  const save = form.handleSubmit((values) => {
    const parsed = schemaFor(kind).safeParse(values);
    if (!parsed.success) {
      setMessage(parsed.error.issues[0]?.message ?? 'Enter valid values in all required fields.');
      return;
    }
    mutation.mutate(
      { id: editing?.id, values: requestValues(kind, parsed.data) },
      {
        onSuccess: () => { setEditing(null); setMessage('Saved to the academic API.'); },
        onError: (error) => {
          setMessage(error instanceof ApiError && error.status === 409
            ? 'changed by someone else, reload'
            : getApiErrorMessage(error, 'Unable to save this record.'));
          if (error instanceof ApiError && error.status === 409) void query.refetch();
        },
      },
    );
  });
  const removeRow = (row: StructureRecord) => {
    if (row.id == null || !window.confirm(`Delete ${String(row.name ?? row.code ?? row.id)}?`)) return;
    remove.mutate(row.id, {
      onError: (error) => setMessage(getApiErrorMessage(error, 'The API refused this action.')),
      onSuccess: () => setMessage('Record deleted.'),
    });
  };
  const columns = useMemo(() => activeFields.map((field) => field.name).slice(0, 7), [activeFields]);
  const columnLabels = useMemo(() => new Map(activeFields.map((field) => [field.name, field.label])), [activeFields]);

  if (kind === 'sections') return <SectionsResourcePage />;
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end gap-3">
        <div className="flex-1"><h2 className="text-xl font-semibold">{titles[kind]}</h2><p className="text-sm text-slate-600">Records are loaded from the backend; no browser persistence is used.</p></div>
        {supportsServerSearch && <input className="h-10 rounded-xl border px-3 text-sm" placeholder={`Search ${titles[kind].toLowerCase()}`} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />}
        {kind !== 'institution' && <button className="h-10 rounded-xl bg-slate-900 px-4 text-sm text-white" onClick={() => openForm()}>Add</button>}
        {kind === 'institution' && <button className="h-10 rounded-xl bg-slate-900 px-4 text-sm text-white" onClick={() => openForm(rows[0])}>{rows.length ? 'Edit profile' : 'Set up profile'}</button>}
      </header>
      {kind !== 'institution' && <p className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">Search and pagination use the academic API and its reported total.</p>}
      {message && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{message}</p>}
      {query.isLoading ? <div role="status" className="rounded-2xl border bg-white p-8 text-sm text-slate-600">Loading {titles[kind].toLowerCase()}…</div>
        : query.isError ? <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">Unable to load {titles[kind].toLowerCase()}. <button className="font-semibold underline" onClick={() => void query.refetch()}>Retry</button></div>
          : rows.length === 0 ? <div className="rounded-2xl border bg-white p-8 text-sm text-slate-600">No {titles[kind].toLowerCase()} found.</div>
            : <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr>{columns.map((column) => <th className="px-4 py-3" key={column}>{columnLabels.get(column) ?? column}</th>)}<th className="px-4 py-3">Actions</th></tr></thead><tbody>{rows.map((row, index) => <tr className="border-t" key={String(row.id ?? index)}>{columns.map((column) => <td className="px-4 py-3" key={column}>{row[column] != null && typeof row[column] === 'object' ? JSON.stringify(row[column]) : String(row[column] ?? '—')}</td>)}<td className="px-4 py-3">{kind === 'programmes' && row.id != null && <button className="mr-3 text-emerald-700" onClick={() => setGradingProgramme(row)}>Assigned grading system</button>}<button className="mr-3 text-sky-700" onClick={() => openForm(row)}>Edit</button>{deletableKinds.has(kind) && <button className="text-rose-700" onClick={() => removeRow(row)}>Delete</button>}</td></tr>)}</tbody></table></div>}
      {kind !== 'institution' && !query.isError && <div className="flex items-center justify-between text-sm text-slate-600">
        <span>Page {page} of {Math.max(1, Math.ceil((query.data?.total ?? 0) / 25))} · {query.data?.total ?? 0} records</span>
        <div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded border px-3 py-1.5 disabled:opacity-40">Previous</button><button type="button" disabled={!query.data || page >= Math.max(1, Math.ceil(query.data.total / 25))} onClick={() => setPage((value) => value + 1)} className="rounded border px-3 py-1.5 disabled:opacity-40">Next</button></div>
      </div>}
      {kind === 'programmes' && gradingProgramme && typeof gradingProgramme.id === 'number' && <div className="space-y-3"><div className="flex justify-end"><button className="rounded-lg border px-3 py-2 text-sm" onClick={() => setGradingProgramme(null)}>Close assignments</button></div><ProgrammeGradingAssignmentsPanel programId={gradingProgramme.id} programmeName={String(gradingProgramme.name ?? gradingProgramme.code ?? gradingProgramme.id)} /></div>}
      {editing && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><form onSubmit={save} className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6"><h3 className="text-lg font-semibold">{editing.id ? 'Edit' : 'Create'} {titles[kind].toLowerCase()}</h3><div className="mt-4 grid gap-3 sm:grid-cols-2">{activeFields.map((field) => <label className="text-sm" key={field.name}><span className="mb-1 block font-medium">{field.label}{field.required ? ' *' : ''}</span>{field.type === 'select' ? <select className="h-10 w-full rounded-xl border px-3" {...form.register(field.name, { required: field.required ? `${field.label} is required` : false })}><option value="">Select…</option>{field.options?.map((option) => <option key={option} value={option}>{option}</option>)}</select> : field.type === 'reference' && field.referenceKind ? <SearchableReferenceSelect kind={field.referenceKind} value={form.watch(field.name)} programId={Number(form.watch('programId')) || undefined} onChange={(value) => { form.setValue(field.name, value, { shouldDirty: true, shouldValidate: true }); if (kind === 'cohorts' && field.name === 'programId') form.setValue('curriculumVersionId', null, { shouldDirty: true, shouldValidate: true }); }} /> : field.type === 'checkbox' ? <input className="size-4" type="checkbox" {...form.register(field.name)} /> : <input className="h-10 w-full rounded-xl border px-3" type={field.type ?? 'text'} {...form.register(field.name, { required: field.required ? `${field.label} is required` : false, setValueAs: field.type === 'number' ? (value: string) => value === '' ? null : Number(value) : undefined })} />}{form.formState.errors[field.name] && <span className="text-xs text-rose-700">{String(form.formState.errors[field.name]?.message ?? 'Invalid value')}</span>}</label>)}</div>{message && <p role="alert" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm">{message}</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" className="rounded-xl border px-4 py-2" onClick={() => setEditing(null)}>Cancel</button><button className="rounded-xl bg-slate-900 px-4 py-2 text-white" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : 'Save'}</button></div></form></div>}
      {kind === 'calendarWindows' && <CalendarWindowsPanel />}
    </div>
  );
}

function SectionsResourcePage() {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const query = useAcademicStructureResources('sections', page, search);
  const rows = query.data?.rows ?? [];
  const action = useMutation({
    mutationFn: async ({ id, status }: { id: number | string; status: 'OPEN' | 'CLOSED' | 'CANCELLED' }) => status === 'OPEN'
      ? apiDataClient.patch(apiEndpoints.academic.teaching.section(id), { status })
      : apiDataClient.post(apiEndpoints.academic.teaching.sectionStatusAction(id, status === 'CLOSED' ? 'close' : 'cancel')),
    onSuccess: () => { setMessage('Section status updated.'); void client.invalidateQueries({ queryKey: ['academic-structure', 'sections'] }); },
    onError: (error) => {
      setMessage(error instanceof ApiError && error.status === 409
        ? 'changed by someone else, reload'
        : getApiErrorMessage(error, 'The backend refused this status change.'));
      if (error instanceof ApiError && error.status === 409) void query.refetch();
    },
  });
  if (query.isLoading) return <div role="status" className="rounded-2xl border bg-white p-8 text-sm">Loading sections…</div>;
  if (query.isError) return <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">Unable to load sections. <button className="font-semibold underline" onClick={() => void query.refetch()}>Retry</button></div>;
  const total = query.data?.total ?? rows.length;
  const pageSize = 25;
  return <div className="space-y-4"><header className="flex flex-wrap items-end gap-3"><div className="flex-1"><h2 className="text-xl font-semibold">Sections</h2><p className="text-sm text-slate-600">Capacity, enrollment, room, instructor, and backend-controlled status.</p></div><input className="h-10 rounded-xl border px-3 text-sm" placeholder="Search sections" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></header>{message && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm">{message}</p>}{rows.length === 0 ? <div className="rounded-2xl border bg-white p-8 text-sm text-slate-600">No sections found. Create one from a course offering.</div> : <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr>{['Section', 'Course', 'Capacity', 'Enrolled', 'Instructor', 'Room', 'Status', 'Actions'].map((heading) => <th className="px-4 py-3" key={heading}>{heading}</th>)}</tr></thead><tbody>{rows.map((row, index) => { const id = row.id; const status = String(row.status ?? ''); return <tr className="border-t" key={String(id ?? index)}><td className="px-4 py-3">{String(row.sectionCode ?? row.sectionName ?? '—')}</td><td className="px-4 py-3">{String(row.courseCode ?? row.courseTitle ?? '—')}</td><td className="px-4 py-3">{String(row.capacity ?? '—')}</td><td className="px-4 py-3">{String(row.enrolledCount ?? '0')}</td><td className="px-4 py-3">{typeof row.instructor === 'object' && row.instructor ? String((row.instructor as StructureRecord).fullName ?? '—') : '—'}</td><td className="px-4 py-3">{typeof row.room === 'object' && row.room ? String((row.room as StructureRecord).code ?? '—') : '—'}</td><td className="px-4 py-3">{status}</td><td className="px-4 py-3">{status === 'OPEN' && <button className="mr-2 text-amber-700" onClick={() => id != null && action.mutate({ id, status: 'CLOSED' })}>Close</button>}{status !== 'CANCELLED' && <button className="text-rose-700" onClick={() => id != null && window.confirm('Cancel this section?') && action.mutate({ id, status: 'CANCELLED' })}>Cancel</button>}</td></tr>; })}</tbody></table></div>}<div className="flex justify-between text-sm"><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {page} of {Math.max(1, Math.ceil(total / pageSize))} · {total} sections</span><button disabled={rows.length < pageSize || page * pageSize >= total} onClick={() => setPage((value) => value + 1)}>Next</button></div></div>;
}

function CalendarWindowsPanel() {
  const [semesterId, setSemesterId] = useState('');
  const query = useCurrentAcademicWindows(semesterId);
  const entries = Object.entries(query.data ?? {});
  return <section className="rounded-2xl border bg-white p-5"><h3 className="font-semibold">Windows open now</h3><div className="mt-3 flex flex-wrap items-center gap-2"><SearchableReferenceSelect kind="semesters" value={semesterId ? Number(semesterId) : null} onChange={(value) => setSemesterId(value == null ? '' : String(value))} /><span className="self-center text-sm text-slate-600">{query.isLoading ? 'Loading…' : query.isError ? 'Unable to load windows' : `${entries.filter(([, window]) => window.open).length} open window(s)`}</span></div>{query.isError && <p role="alert" className="mt-3 text-sm text-rose-700"><button className="underline" onClick={() => void query.refetch()}>Retry</button></p>}{entries.length === 0 && !query.isLoading && !query.isError && <p className="mt-3 text-sm text-slate-600">No academic windows are open now.</p>}{entries.length > 0 && <ul className="mt-3 grid gap-2 sm:grid-cols-2">{entries.map(([name, window]) => <li className="rounded-xl border p-3 text-sm" key={name}><span className="font-medium">{name}</span><span className="ml-2 text-slate-600">{window.open ? 'Open' : 'Closed'}</span><p className="mt-1 text-xs text-slate-500">{window.startsAt ?? 'No start'} – {window.endsAt ?? 'No end'}</p></li>)}</ul>}</section>;
}

type ReferenceOption = { id: number | string; label: string };
const referenceEndpoints: Partial<Record<ReferenceKind, string>> = {
  faculties: endpoints.admin.academicUnits,
  departments: endpoints.admin.academicDepartments,
  degreeTypes: endpoints.admin.degreeTypes,
  degrees: endpoints.admin.academicDegrees,
  programmes: endpoints.admin.academicPrograms,
  academicYears: endpoints.admin.academicYears,
  semesters: endpoints.admin.semesters,
  admissionSessions: endpoints.admin.admissionSessions,
};

async function loadReferenceOptions(kind: ReferenceKind, search: string, programId?: number, cohortId?: number): Promise<ReferenceOption[]> {
  if (kind === 'curriculumVersions') {
    if (!programId) return [];
    const response = await apiDataClient.get<{ data: Array<{ name?: string; versions?: Array<{ id: number; versionNumber: number; name: string; status: string }> }> }>(endpoints.admin.programCurricula(programId));
    return response.data.data.flatMap((curriculum) => (curriculum.versions ?? [])
      .filter((version) => ['APPROVED', 'PUBLISHED'].includes(version.status))
      .map((version) => ({ id: version.id, label: `${curriculum.name ?? 'Curriculum'} · v${version.versionNumber} ${version.name}` })))
      .filter((option) => option.label.toLowerCase().includes(search.toLowerCase()));
  }
  if (kind === 'cohortSections') {
    if (!cohortId) return [];
    const response = await apiDataClient.get<{ data: StructureRecord[] }>(apiEndpoints.academic.registration.cohortSections(cohortId));
    return response.data.data.map((row) => ({
      id: row.id as number | string,
      label: [row.sectionName, row.sectionCode, row.name, row.code].filter((part) => typeof part === 'string' && part.length > 0).join(' · ') || String(row.id),
    })).filter((option) => option.label.toLowerCase().includes(search.toLowerCase()));
  }
  if (kind === 'sectionInstructors') {
    const [assignmentsResponse, employeesResponse, sectionsResponse] = await Promise.all([
      apiDataClient.get<{ data: StructureRecord[] }>(apiEndpoints.academic.teaching.instructors, { params: { page: 1, pageSize: 100 } }),
      apiDataClient.get<{ data: StructureRecord[] }>(endpoints.admin.hrEmployees, { params: { page: 1, pageSize: 100 } }),
      apiDataClient.get<{ data: StructureRecord[] }>(apiEndpoints.academic.teaching.allSections, { params: { page: 1, pageSize: 100 } }),
    ]);
    const employees = employeesResponse.data.data ?? [];
    const sections = sectionsResponse.data.data ?? [];
    return (assignmentsResponse.data.data ?? []).map((assignment) => {
      const employee = employees.find((row) => String(row.id) === String(assignment.employeeId));
      const section = sections.find((row) => String(row.id) === String(assignment.sectionId));
      const instructor = employee?.fullName ?? employee?.full_name ?? `Employee ${assignment.employeeId}`;
      const sectionName = [section?.courseCode, section?.sectionCode].filter(Boolean).join(' · ') || `Section ${assignment.sectionId}`;
      return { id: assignment.id as number | string, label: `${instructor} · ${sectionName} · ${String(assignment.role ?? 'Instructor')}` };
    }).filter((option) => option.label.toLowerCase().includes(search.toLowerCase()));
  }
  const endpoint = kind === 'rooms' ? endpoints.admin.academicRooms : kind === 'cohorts' ? endpoints.admin.programmeCohorts : referenceEndpoints[kind];
  if (!endpoint) return [];
  const response = await apiDataClient.get<{ data: StructureRecord[] }>(endpoint, {
    params: { page: 1, pageSize: 100, q: search || undefined, sort: 'name', ...(kind === 'faculties' ? { unitType: 'FACULTY' } : {}) },
  });
  return response.data.data.map((row) => ({
    id: row.id as number | string,
    label: [row.name, row.code].filter((part) => typeof part === 'string' && part.length > 0).join(' · ') || String(row.id),
  }));
}

export function SearchableReferenceSelect({
  kind,
  value,
  programId,
  cohortId,
  onChange,
}: {
  kind: ReferenceKind;
  value: unknown;
  programId?: number;
  cohortId?: number;
  onChange: (value: number | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const query = useQuery({
    queryKey: ['academic-reference-options', kind, search, programId],
    queryFn: () => loadReferenceOptions(kind, search.trim(), programId, cohortId),
    enabled: open && (kind !== 'curriculumVersions' || Boolean(programId)) && (kind !== 'cohortSections' || Boolean(cohortId)),
    retry: false,
  });
  const selected = query.data?.find((option) => String(option.id) === String(value));

  useEffect(() => {
    if (!open) setSearch(selected?.label ?? '');
  }, [open, selected?.label]);

  return <div className="relative">
    <input
      role="combobox"
      aria-label={`Search ${kind.replace(/([A-Z])/g, ' $1').toLowerCase()}`}
      aria-expanded={open}
      aria-autocomplete="list"
      className="h-10 w-full rounded-xl border px-3"
      placeholder={kind === 'curriculumVersions' && !programId ? 'Select a programme first' : 'Search options…'}
      value={open ? search : selected?.label ?? ''}
      disabled={kind === 'curriculumVersions' && !programId}
      onFocus={() => { setOpen(true); setSearch(''); }}
      onChange={(event) => { setSearch(event.target.value); setOpen(true); }}
      onBlur={() => window.setTimeout(() => setOpen(false), 120)}
    />
    {open && <div role="listbox" className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border bg-white p-1 shadow-lg">
      {query.isLoading ? <p role="status" className="px-3 py-2 text-sm text-slate-500">Loading options…</p>
        : query.isError ? <p role="alert" className="px-3 py-2 text-sm text-rose-700">Unable to load options.</p>
          : !query.data?.length ? <p className="px-3 py-2 text-sm text-slate-500">{kind === 'curriculumVersions' && !programId ? 'Select a programme first.' : 'No matching options.'}</p>
            : query.data.map((option) => <button
              type="button"
              role="option"
              aria-selected={String(option.id) === String(value)}
              key={option.id}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => { onChange(Number(option.id)); setSearch(option.label); setOpen(false); }}
            >{option.label}</button>)}
      {value != null && <button type="button" className="w-full border-t px-3 py-2 text-left text-xs text-slate-500" onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(null); setSearch(''); setOpen(false); }}>Clear selection</button>}
    </div>}
  </div>;
}
