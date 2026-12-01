import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { paths } from '@/routes/paths';
import { endpoints } from '@/services/endpoints';
import {
  getAcademicDegreeLookupOptions,
  getActiveDepartmentLookupOptions,
  getMinimumGraduationCgpaForDegree,
} from '@/services/academicModuleService';
import type { AcademicRecord } from '@/types/academicModule';
import type { AcademicCrudConfig, AcademicFormValues } from './types';
import { StatusBadge } from './StatusBadge';

interface ProgramRecord extends AcademicRecord {
  code: string;
  name: string;
  departmentId: number;
  degreeId: number;
  creditHours: number | null;
  totalSemesters: number | null;
  maximumSemesters: number | null;
  programmeStatus: string;
  isActive: boolean;
  department?: { id: number; code: string; name: string; academicUnit?: { name: string } | null };
  degree?: { id: number; abbreviation: string; name: string; degreeType?: { awardLevel: string | null; name?: string } | null };
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function numberValue(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? number : 0;
}

function nullableNumberValue(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function graduationCgpaField(values: AcademicFormValues) {
  return <MinimumGraduationCgpaField degreeId={Number(values.degreeId) || null} />;
}

function MinimumGraduationCgpaField({ degreeId }: { degreeId: number | null }) {
  const [cgpa, setCgpa] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setCgpa(null);
    setError('');
    if (!degreeId) {
      setLoading(false);
      return () => { active = false; };
    }
    setLoading(true);
    void getMinimumGraduationCgpaForDegree(degreeId).then((value) => {
      if (active) setCgpa(value);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Unable to load the published degree rule.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [attempt, degreeId]);

  return (
    <FormField label="Minimum Graduation CGPA" hint="Read-only value from the currently effective published degree-type rule.">
      <Input
        readOnly
        value={loading ? 'Loading…' : cgpa === null ? (degreeId ? 'Not defined' : 'Select a degree level') : cgpa.toFixed(2)}
        aria-invalid={Boolean(error)}
      />
      {error && (
        <p role="alert" className="mt-1 flex items-center gap-2 text-xs text-danger">
          <span>{error}</span>
          <button type="button" className="font-semibold underline" onClick={() => setAttempt((value) => value + 1)}>Retry</button>
        </p>
      )}
    </FormField>
  );
}

function displayStatus(row: ProgramRecord): string {
  if (!row.isActive || row.programmeStatus === 'PHASED_OUT') return 'Archived';
  if (row.programmeStatus === 'PLANNED') return 'Draft';
  return row.programmeStatus.charAt(0) + row.programmeStatus.slice(1).toLowerCase().replaceAll('_', ' ');
}

export const programsConfig: AcademicCrudConfig<ProgramRecord> = {
  title: 'Programs',
  singular: 'Program',
  description: 'Manage degree programs, their details and linked curricula.',
  resource: 'programs',
  permissionPath: paths.admin.academic.programs,
  permissionKeys: { view: 'view', create: 'create', edit: 'edit' },
  api: {
    endpoint: endpoints.admin.academicStructurePrograms,
    searchParam: 'q',
    statusParam: 'programmeStatus',
    statusValues: {
      PLANNED: 'PLANNED',
      ACTIVE: 'ACTIVE',
      SUSPENDED: 'SUSPENDED',
      PHASED_OUT: 'PHASED_OUT',
      CLOSED: 'CLOSED',
    },
  },
  defaultSort: 'name',
  selectable: true,
  columns: [
    { key: 'code', label: 'Code', sortable: true },
    { key: 'name', label: 'Program Name', sortable: true },
    { key: 'departmentId', label: 'Department', render: (_value, row) => row.department?.name ?? '—' },
    {
      key: 'degreeId',
      label: 'Level',
      render: (_value, row) => row.degree?.degreeType?.awardLevel?.replaceAll('_', ' ') ?? row.degree?.abbreviation ?? '—',
    },
    { key: 'creditHours', label: 'Credit Hours' },
    { key: 'programmeStatus', label: 'Status', render: (_value, row) => <StatusBadge status={displayStatus(row)} /> },
    {
      key: 'id',
      label: 'Links',
      render: (_value, row) => (
        <span className="flex items-center gap-3 whitespace-nowrap">
          <Link className="text-primary underline-offset-2 hover:underline" to={`${paths.admin.academic.curricula}?programId=${row.id}`}>Curricula</Link>
          <Link className="text-primary underline-offset-2 hover:underline" to={`${paths.admin.academic.programOfferings}?programId=${row.id}`}>Offerings</Link>
        </span>
      ),
    },
  ],
  fields: [
    { name: 'departmentId', label: 'Department', type: 'lookup', required: true, loadOptions: getActiveDepartmentLookupOptions, placeholder: 'Select department' },
    { name: 'code', label: 'Program Code', type: 'text', required: true, maxLength: 40, placeholder: 'e.g. BSCS' },
    { name: 'name', label: 'Program Name', type: 'text', required: true, maxLength: 180, placeholder: 'e.g. BS Computer Science' },
    { name: 'degreeId', label: 'Degree Level', type: 'lookup', required: true, loadOptions: getAcademicDegreeLookupOptions, placeholder: 'Select degree level' },
    { name: 'totalSemesters', label: 'Duration (Semesters)', type: 'number', required: true, min: 1, max: 60 },
    { name: 'creditHours', label: 'Total Credit Hours', type: 'number', min: 0, max: 500 },
    { name: 'maximumSemesters', label: 'Maximum Duration (Semesters)', type: 'number', min: 1, max: 60 },
    { name: 'programmeStatus', label: 'Status', type: 'enum', required: true, options: [
      { value: 'PLANNED', label: 'Draft' },
      { value: 'ACTIVE', label: 'Active' },
      { value: 'SUSPENDED', label: 'Suspended' },
      { value: 'PHASED_OUT', label: 'Phased Out' },
      { value: 'CLOSED', label: 'Closed' },
    ] },
    { name: 'description', label: 'Description', type: 'textarea', maxLength: 5000, className: 'sm:col-span-2' },
  ],
  filters: [
    { key: 'departmentId', label: 'Department', loadOptions: getActiveDepartmentLookupOptions },
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: 'ACTIVE', label: 'Active' },
        { value: 'PLANNED', label: 'Draft' },
        { value: 'SUSPENDED', label: 'Suspended' },
        { value: 'PHASED_OUT', label: 'Phased Out' },
        { value: 'CLOSED', label: 'Closed' },
      ],
    },
  ],
  rowActions: [{ kind: 'edit', label: 'Edit', permission: 'edit' }],
  initialValues: {
    departmentId: '',
    code: '',
    name: '',
    degreeId: '',
    totalSemesters: '',
    creditHours: '',
    maximumSemesters: '',
    programmeStatus: 'ACTIVE',
    description: '',
  },
  toFormValues: (record) => ({
    departmentId: String(record.departmentId),
    code: record.code,
    name: record.name,
    degreeId: String(record.degreeId),
    totalSemesters: record.totalSemesters ?? '',
    creditHours: record.creditHours ?? '',
    maximumSemesters: record.maximumSemesters ?? '',
    programmeStatus: record.programmeStatus,
    description: text(record.description),
  }),
  toPayload: (values) => ({
    departmentId: numberValue(values.departmentId),
    code: text(values.code).trim(),
    name: text(values.name).trim(),
    degreeId: numberValue(values.degreeId),
    totalSemesters: numberValue(values.totalSemesters),
    creditHours: nullableNumberValue(values.creditHours),
    maximumSemesters: nullableNumberValue(values.maximumSemesters),
    durationValue: numberValue(values.totalSemesters),
    durationUnit: 'SEMESTERS',
    programmeStatus: text(values.programmeStatus),
    isActive: true,
    description: text(values.description).trim() || null,
  }),
  renderFormExtras: graduationCgpaField,
};
