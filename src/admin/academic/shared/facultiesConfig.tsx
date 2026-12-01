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
    { key: 'code', label: 'Code', sortable: true },
    { key: 'name', label: 'Faculty Name', sortable: true },
    { key: 'headName', label: 'Dean' },
    { key: 'departmentsCount', label: 'Departments', render: (_value, row) => row.departmentsCount ?? 0 },
    { key: 'isActive', label: 'Status', render: (_value, row) => <StatusBadge status={row.isActive ? 'Active' : 'Archived'} /> },
  ],
  fields: [
    { name: 'code', label: 'Faculty Code', type: 'text', required: true, maxLength: 40, placeholder: 'e.g. FCS' },
    { name: 'shortName', label: 'Short Name', type: 'text', required: true, maxLength: 80, placeholder: 'e.g. Computing' },
    { name: 'name', label: 'Faculty Name', type: 'text', required: true, maxLength: 180, placeholder: 'e.g. Faculty of Computing' },
    { name: 'headName', label: 'Dean', type: 'text', maxLength: 150, placeholder: 'Dean name' },
    { name: 'establishedOn', label: 'Established On', type: 'date' },
    { name: 'isActive', label: 'Status', type: 'switch' },
    { name: 'description', label: 'Description', type: 'textarea', maxLength: 5000, className: 'sm:col-span-2' },
  ],
  filters: [{
    key: 'status',
    label: 'Status',
    options: [
      { value: 'ACTIVE', label: 'Active' },
      { value: 'ARCHIVED', label: 'Archived' },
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
