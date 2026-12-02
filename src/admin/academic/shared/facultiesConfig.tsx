import { paths } from '@/routes/paths';
import { endpoints } from '@/services/endpoints';
import type { AcademicRecord } from '@/types/academicModule';
import type { AcademicCrudConfig } from './types';
import { StatusBadge } from './StatusBadge';

interface FacultyRecord extends AcademicRecord {
  code: string;
  name: string;
  shortName: string | null;
  headName: string | null;
  establishedOn: string | null;
  description: string | null;
  unitType: string;
  isActive: boolean;
  departmentsCount?: number;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export const facultiesConfig: AcademicCrudConfig<FacultyRecord> = {
  title: 'Faculties',
  singular: 'Faculty',
  description: 'Manage university faculties and their academic information.',
  searchPlaceholder: 'Search by name, code or dean',
  resource: 'faculties',
  permissionPath: paths.admin.academic.faculties,
  permissionKeys: { view: 'view', create: 'create', edit: 'edit', delete: 'delete' },
  api: {
    endpoint: endpoints.admin.academicUnits,
    searchParam: 'q',
    statusParam: 'isActive',
    statusValues: { ACTIVE: true, ARCHIVED: false },
    fixedParams: { unitType: 'FACULTY' },
  },
  archive: {
    method: 'patch',
    path: (_resource, id) => endpoints.admin.academicUnit(id),
    body: { isActive: false },
  },
  defaultSort: 'name',
  selectable: true,
  columns: [
    { key: 'code', label: 'Code', sortable: true, render: (_value, row) => <span className="nb-academic-code-badge">{row.code}</span> },
    { key: 'name', label: 'Faculty Name', sortable: true },
    { key: 'headName', label: 'Dean' },
    { key: 'departmentsCount', label: 'Departments', render: (_value, row) => row.departmentsCount ?? 0 },
    { key: 'isActive', label: 'Status', render: (_value, row) => <StatusBadge status={row.isActive ? 'Active' : 'Archived'} /> },
  ],
  sections: [
    {
      title: 'Identity',
      gridClassName: 'grid grid-cols-1 gap-4 md:grid-cols-[120px_minmax(0,1fr)_minmax(0,2fr)]',
      fields: [
        { name: 'code', label: 'Faculty Code', type: 'text', required: true, maxLength: 40, placeholder: 'FCS' },
        { name: 'shortName', label: 'Short Name', type: 'text', required: true, maxLength: 80, placeholder: 'Computing' },
        { name: 'name', label: 'Faculty Name', type: 'text', required: true, maxLength: 180, placeholder: 'Faculty of Computing' },
      ],
    },
    {
      title: 'Administration',
      gridClassName: 'grid grid-cols-1 gap-4 md:grid-cols-3',
      fields: [
        { name: 'headName', label: 'Dean', type: 'text', maxLength: 150, placeholder: 'Dr. Sara Khan' },
        { name: 'establishedOn', label: 'Established On', type: 'date', placeholder: 'dd-mm-yyyy' },
        { name: 'isActive', label: 'Status', type: 'switch' },
      ],
    },
    {
      title: 'Details',
      gridClassName: 'grid grid-cols-1 gap-4',
      fields: [
        { name: 'description', label: 'Description', type: 'textarea', rows: 3, maxLength: 5000, placeholder: 'Faculty academic scope and focus' },
      ],
    },
  ],
  filters: [{
    key: 'status',
    label: 'Status',
    options: [
      { value: 'ACTIVE', label: 'Active' },
      { value: 'ARCHIVED', label: 'Inactive' },
    ],
  }],
  rowActions: [
    { kind: 'edit', label: 'Edit', permission: 'edit' },
    { kind: 'delete', label: 'Delete', permission: 'delete' },
  ],
  initialValues: {
    code: '',
    name: '',
    shortName: '',
    headName: '',
    establishedOn: '',
    description: '',
    isActive: true,
  },
  toFormValues: (record) => ({
    code: record.code,
    name: record.name,
    shortName: record.shortName ?? '',
    headName: record.headName ?? '',
    establishedOn: record.establishedOn ?? '',
    description: record.description ?? '',
    isActive: record.isActive,
  }),
  toPayload: (values) => ({
    code: text(values.code).trim(),
    name: text(values.name).trim(),
    shortName: text(values.shortName).trim() || null,
    unitType: 'FACULTY',
    parentId: null,
    description: text(values.description).trim() || null,
    headName: text(values.headName).trim() || null,
    establishedOn: text(values.establishedOn) || null,
    isActive: values.isActive === true,
  }),
};
