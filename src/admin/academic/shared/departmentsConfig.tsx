import { useEffect, useState } from 'react';
import { paths } from '@/routes/paths';
import { endpoints } from '@/services/endpoints';
import { getAcademicProgramCountForDepartment, getActiveFacultyLookupOptions } from '@/services/academicModuleService';
import type { AcademicRecord } from '@/types/academicModule';
import type { AcademicCrudConfig } from './types';
import { StatusBadge } from './StatusBadge';

interface DepartmentRecord extends AcademicRecord {
  code: string;
  name: string;
  shortName: string | null;
  description: string | null;
  academicUnitId: number | null;
  headName: string | null;
  headEmployeeId: number | null;
  establishedOn: string | null;
  isActive: boolean;
  academicUnit?: { id: number; code: string; name: string } | null;
  programCount?: number;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function DepartmentProgramCount({ departmentId }: { departmentId: number }) {
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setError(false);
    void getAcademicProgramCountForDepartment(departmentId).then((value) => {
      if (active) setCount(value);
    }).catch(() => {
      if (active) setError(true);
    });
    return () => { active = false; };
  }, [attempt, departmentId]);

  if (error) {
    return <button type="button" className="text-danger underline" aria-label="Retry program count" onClick={() => setAttempt((value) => value + 1)}>Retry</button>;
  }
  return <span>{count ?? '—'}</span>;
}

export const departmentsConfig: AcademicCrudConfig<DepartmentRecord> = {
  title: 'Departments',
  singular: 'Department',
  description: 'Manage academic departments within faculties.',
  resource: 'departments',
  permissionPath: paths.admin.academic.departments,
  permissionKeys: { view: 'view', create: 'create', edit: 'edit', delete: 'delete' },
  api: {
    endpoint: endpoints.admin.academicDepartments,
    searchParam: 'q',
    statusParam: 'isActive',
    statusValues: { ACTIVE: true, ARCHIVED: false },
  },
  archive: {
    method: 'patch',
    path: (_resource, id) => endpoints.admin.academicDepartment(id),
    body: { isActive: false },
  },
  defaultSort: 'name',
  selectable: true,
  editFromList: true,
  columns: [
    { key: 'code', label: 'Code', sortable: true },
    { key: 'name', label: 'Department Name', sortable: true },
    { key: 'academicUnitId', label: 'Faculty', render: (_value, row) => row.academicUnit?.name ?? 'Unassigned' },
    { key: 'programCount', label: 'Programs', render: (_value, row) => <DepartmentProgramCount departmentId={row.id} /> },
    { key: 'headName', label: 'HOD' },
    { key: 'isActive', label: 'Status', render: (_value, row) => <StatusBadge status={row.isActive ? 'Active' : 'Archived'} /> },
  ],
  fields: [
    { name: 'code', label: 'Department Code', type: 'text', required: true, maxLength: 30, placeholder: 'e.g. CS' },
    { name: 'shortName', label: 'Short Name', type: 'text', required: true, maxLength: 80, placeholder: 'e.g. CS' },
    { name: 'name', label: 'Department Name', type: 'text', required: true, maxLength: 150, placeholder: 'e.g. Department of Computer Science' },
    { name: 'academicUnitId', label: 'Faculty', type: 'lookup', required: true, loadOptions: getActiveFacultyLookupOptions, placeholder: 'Select faculty' },
    { name: 'headName', label: 'Head of Department', type: 'text', maxLength: 150, placeholder: 'Enter academic lead name' },
    { name: 'establishedOn', label: 'Established On', type: 'date' },
    { name: 'isActive', label: 'Status', type: 'switch' },
    { name: 'description', label: 'Description', type: 'textarea', maxLength: 5000, className: 'sm:col-span-2' },
  ],
  filters: [
    { key: 'academicUnitId', label: 'Faculty', loadOptions: getActiveFacultyLookupOptions },
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: 'ACTIVE', label: 'Active' },
        { value: 'ARCHIVED', label: 'Archived' },
      ],
    },
  ],
  rowActions: [
    { kind: 'edit', label: 'Edit', permission: 'edit' },
    { kind: 'delete', label: 'Delete', permission: 'delete' },
  ],
  initialValues: {
    code: '',
    shortName: '',
    name: '',
    academicUnitId: '',
    headName: '',
    headEmployeeId: null,
    establishedOn: '',
    description: '',
    isActive: true,
  },
  toFormValues: (record) => ({
    code: record.code,
    shortName: record.shortName ?? '',
    name: record.name,
    academicUnitId: record.academicUnitId === null ? '' : String(record.academicUnitId),
    headName: record.headName ?? '',
    headEmployeeId: record.headEmployeeId,
    establishedOn: record.establishedOn ?? '',
    description: record.description ?? '',
    isActive: record.isActive,
  }),
  toPayload: (values) => ({
    code: text(values.code).trim(),
    shortName: text(values.shortName).trim(),
    name: text(values.name).trim(),
    academicUnitId: Number(values.academicUnitId),
    headName: text(values.headName).trim() || null,
    headEmployeeId: typeof values.headEmployeeId === 'number' ? values.headEmployeeId : null,
    establishedOn: text(values.establishedOn) || null,
    description: text(values.description).trim() || null,
    isActive: values.isActive === true,
  }),
};
