import { endpoints } from '@/services/endpoints';
import { paths } from '@/routes/paths';
import { getActiveProgramLookupOptions } from '@/services/academicModuleService';
import type { AcademicRecord } from '@/types/academicModule';
import type { AcademicCrudConfig } from './types';
import { LookupValue } from './LookupValue';
import { StatusBadge } from './StatusBadge';

interface SpecializationRecord extends AcademicRecord {
  code: string;
  name: string;
  program_id: number;
  min_credit_hours: number;
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function numericValue(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? number : 0;
}

export const specializationsConfig: AcademicCrudConfig<SpecializationRecord> = {
  title: 'Specializations',
  singular: 'Specialization',
  description: 'Manage program specializations and their details.',
  searchPlaceholder: 'Search by name, code or program',
  resource: 'specializations',
  permissionPath: paths.admin.academic.specializations,
  permissionKeys: { view: 'view', create: 'create', edit: 'edit', delete: 'delete' },
  api: {
    endpoint: endpoints.admin.academicSpecializations,
    statusParam: 'status',
    statusValues: { ACTIVE: 'ACTIVE', INACTIVE: 'INACTIVE', ARCHIVED: 'ARCHIVED' },
    clientSideProcessing: true,
  },
  archive: {
    method: 'delete',
    path: (_resource, id) => endpoints.admin.academicSpecialization(id),
  },
  editFromList: true,
  removeAsArchive: true,
  removeActionLabel: 'Archive',
  removeConfirmTitle: 'Archive specialization?',
  removeSuccessTitle: 'Specialization archived',
  selectable: true,
  defaultSort: 'name',
  columns: [
    { key: 'code', label: 'Code', sortable: true, render: (_value, row) => <span className="nb-academic-code-badge">{row.code}</span> },
    { key: 'name', label: 'Specialization Name', sortable: true },
    { key: 'program_id', label: 'Program', render: (_value, row) => <LookupValue resource="programs" id={row.program_id} /> },
    { key: 'min_credit_hours', label: 'Credits (Min)' },
    { key: 'status', label: 'Status', render: (_value, row) => <StatusBadge status={row.status.charAt(0) + row.status.slice(1).toLowerCase()} /> },
  ],
  sections: [
    {
      title: 'Identity',
      gridClassName: 'grid grid-cols-1 gap-4 md:grid-cols-[120px_minmax(0,1fr)]',
      fields: [
        { name: 'code', label: 'Specialization Code', type: 'text', required: true, maxLength: 60, placeholder: 'CYB' },
        { name: 'name', label: 'Specialization Name', type: 'text', required: true, maxLength: 180, placeholder: 'Cybersecurity' },
      ],
    },
    {
      title: 'Administration',
      gridClassName: 'grid grid-cols-1 gap-4 md:grid-cols-3',
      fields: [
        { name: 'programId', label: 'Program', type: 'lookup', required: true, loadOptions: getActiveProgramLookupOptions, placeholder: 'Select program' },
        { name: 'minCreditHours', label: 'Minimum Credit Hours', type: 'number', required: true, min: 0, max: 500 },
        { name: 'status', label: 'Status', type: 'enum', required: true, options: [
          { value: 'ACTIVE', label: 'Active' },
          { value: 'INACTIVE', label: 'Inactive' },
          { value: 'ARCHIVED', label: 'Archived' },
        ] },
      ],
    },
  ],
  filters: [
    { key: 'programId', label: 'Program', loadOptions: getActiveProgramLookupOptions },
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: 'ACTIVE', label: 'Active' },
        { value: 'INACTIVE', label: 'Inactive' },
        { value: 'ARCHIVED', label: 'Archived' },
      ],
    },
  ],
  rowActions: [{ kind: 'delete', label: 'Archive', permission: 'delete' }, { kind: 'edit', label: 'Edit', permission: 'edit' }],
  initialValues: { code: '', name: '', programId: '', minCreditHours: 0, status: 'ACTIVE' },
  toFormValues: (record) => ({
    code: record.code,
    name: record.name,
    programId: String(record.program_id),
    minCreditHours: record.min_credit_hours,
    status: record.status,
  }),
  toPayload: (values) => ({
    programId: numericValue(values.programId),
    code: text(values.code).trim(),
    name: text(values.name).trim(),
    minCreditHours: numericValue(values.minCreditHours),
    status: text(values.status),
  }),
};
