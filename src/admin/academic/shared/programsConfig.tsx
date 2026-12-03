import { useEffect, useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { Link } from 'react-router-dom';
import { paths } from '@/routes/paths';
import { endpoints } from '@/services/endpoints';
import {
  getActiveDegreeLevelLookupOptions,
  getActiveDegreeLevelRule,
  getActiveDepartmentLookupOptions,
} from '@/services/academicModuleService';
import type { AcademicRecord } from '@/types/academicModule';
import type { AcademicCrudConfig, AcademicFormValues } from './types';
import { StatusBadge } from './StatusBadge';

interface ProgramRecord extends AcademicRecord {
  code: string;
  shortName: string;
  name: string;
  departmentId: number;
  departmentName: string | null;
  degreeLevelId: number;
  degreeLevelName: string | null;
  launchedOn: string | null;
  durationSemesters: number;
  maxDurationSemesters: number;
  totalCreditHours: number;
  minGraduationCgpa: number | null;
  isActive: boolean;
  description: string | null;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function numberValue(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? number : 0;
}

function graduationCgpaField(values: AcademicFormValues) {
  return <MinimumGraduationCgpaField degreeLevelId={Number(values.degreeLevelId) || null} />;
}

function MinimumGraduationCgpaField({ degreeLevelId }: { degreeLevelId: number | null }) {
  const [cgpa, setCgpa] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setCgpa(null);
    setError('');
    if (!degreeLevelId) {
      setLoading(false);
      return () => { active = false; };
    }
    setLoading(true);
    void getActiveDegreeLevelRule(degreeLevelId).then((rule) => {
      if (active) setCgpa(rule.minCgpa);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Unable to load the active degree-level rule.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [attempt, degreeLevelId]);

  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-medium text-ink-muted">Minimum CGPA</span>
      <div
        role="status"
        aria-label={`Minimum CGPA: ${loading ? 'Loading' : cgpa === null ? 'not set' : cgpa.toFixed(2)}`}
        className="flex h-9 items-center gap-2 rounded-md border border-line bg-neutral-soft px-3 text-sm text-ink-muted"
      >
        <LockKeyhole className="size-3.5 shrink-0" aria-hidden="true" />
        <span>{loading ? 'Loading…' : cgpa === null ? '—' : cgpa.toFixed(2)}</span>
      </div>
      <p className="text-[11px] text-ink-muted">Set by degree level rule</p>
      {error && (
        <p role="alert" className="mt-1 flex items-center gap-2 text-xs text-danger">
          <span>{error}</span>
          <button type="button" className="font-semibold underline" onClick={() => setAttempt((value) => value + 1)}>Retry</button>
        </p>
      )}
    </div>
  );
}

export const programsConfig: AcademicCrudConfig<ProgramRecord> = {
  title: 'Programs',
  singular: 'Program',
  description: 'Manage degree programs, their details and linked curricula.',
  searchPlaceholder: 'Search by name, code or degree',
  resource: 'programs',
  permissionPath: paths.admin.academic.programs,
  permissionKeys: { view: 'view', create: 'create', edit: 'edit' },
  api: {
    endpoint: endpoints.admin.academicStructurePrograms,
    searchParam: 'q',
    statusParam: 'status',
    statusValues: {
      ACTIVE: 'active',
      INACTIVE: 'inactive',
    },
  },
  defaultSort: 'name',
  selectable: true,
  columns: [
    { key: 'code', label: 'Code', sortable: true, render: (_value, row) => <span className="nb-academic-code-badge">{row.code}</span> },
    { key: 'name', label: 'Program Name', sortable: true },
    { key: 'departmentName', label: 'Department', render: (_value, row) => row.departmentName ?? '—' },
    { key: 'degreeLevelName', label: 'Degree Level', render: (_value, row) => row.degreeLevelName ?? '—' },
    { key: 'totalCreditHours', label: 'Credit Hours' },
    { key: 'isActive', label: 'Status', render: (_value, row) => <StatusBadge status={row.isActive ? 'Active' : 'Inactive'} /> },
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
  sections: [
    {
      title: 'Identity',
      gridClassName: 'grid grid-cols-1 gap-4 md:grid-cols-[120px_minmax(0,1fr)_minmax(0,2fr)_110px]',
      fields: [
        { name: 'code', label: 'Program Code', type: 'text', required: true, maxLength: 10, placeholder: 'BSCS' },
        { name: 'shortName', label: 'Short Name', type: 'text', required: true, maxLength: 60, placeholder: 'BS Computer Science' },
        { name: 'name', label: 'Program Name', type: 'text', required: true, maxLength: 150, placeholder: 'Bachelor of Science in Computer Science' },
        { name: 'isActive', label: 'Status', type: 'switch' },
      ],
    },
    {
      title: 'Academic structure',
      gridClassName: 'grid grid-cols-1 gap-4 md:grid-cols-3',
      fields: [
        { name: 'departmentId', label: 'Department', type: 'lookup', required: true, loadOptions: getActiveDepartmentLookupOptions, placeholder: 'Select department' },
        {
          name: 'degreeLevelId',
          label: 'Degree Level',
          type: 'lookup',
          required: true,
          loadOptions: getActiveDegreeLevelLookupOptions,
          placeholder: 'Select degree level',
          onValueChange: async (value) => {
            const degreeLevelId = Number(value);
            if (!degreeLevelId) return;
            const rule = await getActiveDegreeLevelRule(degreeLevelId);
            return {
              durationSemesters: rule.defaultDurationSemesters,
              maxDurationSemesters: rule.defaultMaxDurationSemesters,
              totalCreditHours: rule.defaultTotalCreditHours,
              minGraduationCgpa: rule.minCgpa,
            };
          },
        },
        { name: 'launchedOn', label: 'Launched On', type: 'date', placeholder: 'dd-mm-yyyy' },
      ],
    },
    {
      title: 'Graduation requirements',
      gridClassName: 'grid grid-cols-1 gap-4 md:grid-cols-4',
      fields: [
        { name: 'durationSemesters', label: 'Duration (semesters)', type: 'number', required: true, min: 1, step: 1, placeholder: '8' },
        { name: 'maxDurationSemesters', label: 'Max duration (semesters)', type: 'number', required: true, min: 1, step: 1, placeholder: '14' },
        { name: 'totalCreditHours', label: 'Total credit hours', type: 'number', required: true, min: 1, step: 1, placeholder: '133' },
        { name: 'minGraduationCgpa', label: 'Program minimum graduation CGPA', type: 'number', min: 0, max: 4, step: 0.01, placeholder: 'Use degree-level minimum' },
      ],
      renderExtras: graduationCgpaField,
    },
    {
      title: 'Details',
      gridClassName: 'grid grid-cols-1 gap-4',
      fields: [
        { name: 'description', label: 'Description', type: 'textarea', rows: 3, maxLength: 5000, placeholder: 'Program overview and learning outcomes' },
      ],
    },
  ],
  filters: [
    { key: 'departmentId', label: 'Department', loadOptions: getActiveDepartmentLookupOptions },
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: 'ACTIVE', label: 'Active' },
        { value: 'INACTIVE', label: 'Inactive' },
      ],
    },
  ],
  rowActions: [{ kind: 'edit', label: 'Edit', permission: 'edit' }],
  initialValues: {
    departmentId: '',
    degreeLevelId: '',
    code: '',
    shortName: '',
    name: '',
    launchedOn: '',
    durationSemesters: '',
    maxDurationSemesters: '',
    totalCreditHours: '',
    minGraduationCgpa: '',
    description: '',
    isActive: true,
  },
  toFormValues: (record) => ({
    departmentId: String(record.departmentId),
    degreeLevelId: String(record.degreeLevelId),
    code: record.code,
    shortName: record.shortName,
    name: record.name,
    launchedOn: record.launchedOn ?? '',
    durationSemesters: record.durationSemesters,
    maxDurationSemesters: record.maxDurationSemesters,
    totalCreditHours: record.totalCreditHours,
    minGraduationCgpa: record.minGraduationCgpa ?? '',
    isActive: record.isActive,
    description: text(record.description),
  }),
  toPayload: (values) => ({
    departmentId: numberValue(values.departmentId),
    code: text(values.code).trim(),
    shortName: text(values.shortName).trim(),
    name: text(values.name).trim(),
    degreeLevelId: numberValue(values.degreeLevelId),
    launchedOn: text(values.launchedOn) || null,
    durationSemesters: numberValue(values.durationSemesters),
    maxDurationSemesters: numberValue(values.maxDurationSemesters),
    totalCreditHours: numberValue(values.totalCreditHours),
    minGraduationCgpa: values.minGraduationCgpa === '' || values.minGraduationCgpa === null
      ? null
      : numberValue(values.minGraduationCgpa),
    isActive: values.isActive === true,
    description: text(values.description).trim() || null,
  }),
  validateValues: async (values) => {
    const degreeLevelId = numberValue(values.degreeLevelId);
    if (!degreeLevelId || values.minGraduationCgpa === '' || values.minGraduationCgpa === null) return [];
    const rule = await getActiveDegreeLevelRule(degreeLevelId);
    const programMinimum = numberValue(values.minGraduationCgpa);
    if (rule.minCgpa !== null && programMinimum < rule.minCgpa) {
      return [{
        name: 'minGraduationCgpa',
        message: `Program minimum CGPA cannot be below the degree-level minimum of ${rule.minCgpa.toFixed(2)}.`,
      }];
    }
    return [];
  },
};
