import type { ReactNode } from 'react';
import type { PermissionAction } from '@/admin/access/adminAccess';
import type {
  AcademicArchiveRequest,
  AcademicLookupOption,
  AcademicQueryValue,
  AcademicResourceApiOptions,
} from '@/services/academicModuleService';
import type { AcademicRecord } from '@/types/academicModule';

export type AcademicFieldValue = string | number | boolean | null;
export type AcademicFormValues = Record<string, AcademicFieldValue>;

export type AcademicFormFieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'time'
  | 'select'
  | 'lookup'
  | 'textarea'
  | 'switch'
  | 'enum';

export interface AcademicFieldOption {
  value: string;
  label: string;
}

export interface AcademicFormField {
  name: string;
  label: string;
  type: AcademicFormFieldType;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: number;
  maxLength?: number;
  rows?: number;
  options?: AcademicFieldOption[];
  lookupResource?: string;
  loadOptions?: () => Promise<AcademicLookupOption[]>;
  className?: string;
  onValueChange?: (
    value: AcademicFieldValue,
    values: AcademicFormValues,
  ) => Promise<Partial<AcademicFormValues> | void>;
}

export interface AcademicFormSection {
  title: string;
  gridClassName?: string;
  fields: AcademicFormField[];
  renderExtras?: (values: AcademicFormValues) => ReactNode;
}

export interface AcademicColumn<T extends AcademicRecord> {
  key: keyof T & string;
  label: string;
  sortable?: boolean;
  render?: (value: unknown, row: T) => ReactNode;
}

export interface AcademicFilter {
  key: string;
  label: string;
  options?: AcademicFieldOption[];
  lookupResource?: string;
  loadOptions?: () => Promise<AcademicLookupOption[]>;
}

export type AcademicCrudAction = 'create' | 'edit' | 'delete';

export type AcademicRowAction<T extends AcademicRecord> =
  | { kind: 'edit'; label: string; permission: 'edit' }
  | { kind: 'delete'; label: string; permission: 'delete' }
  | {
      kind: 'action';
      label: string;
      permission: Exclude<PermissionAction, 'view'>;
      actionName: string;
      body?: (row: T) => unknown;
    };

export interface AcademicCrudConfig<T extends AcademicRecord> {
  title: string;
  singular?: string;
  description: string;
  searchPlaceholder?: string;
  resource: string;
  permissionPath: string;
  permissionKeys: Partial<Record<PermissionAction, PermissionAction>>;
  api?: AcademicResourceApiOptions;
  archive?: AcademicArchiveRequest | ((row: T) => AcademicArchiveRequest);
  editFromList?: boolean;
  removeAsArchive?: boolean;
  removeActionLabel?: string;
  removeConfirmTitle?: string;
  removeSuccessTitle?: string;
  selectable?: boolean;
  defaultSort?: string;
  columns: AcademicColumn<T>[];
  sections: AcademicFormSection[];
  filters?: AcademicFilter[];
  rowActions?: AcademicRowAction<T>[];
  initialValues: AcademicFormValues;
  toFormValues: (record: T) => AcademicFormValues;
  toPayload: (values: AcademicFormValues) => AcademicQueryValue | AcademicQueryValue[] | Record<string, unknown>;
  validateValues?: (values: AcademicFormValues) => Promise<Array<{ name: string; message: string }>>;
}
