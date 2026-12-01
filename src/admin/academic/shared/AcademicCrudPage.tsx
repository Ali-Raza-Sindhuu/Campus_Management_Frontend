import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Ellipsis, Landmark, LoaderCircle, Plus, RotateCcw, Save, Search, Trash2 } from 'lucide-react';
import { canAccessAdminPath } from '@/admin/access/adminAccess';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DateInput } from '@/components/ui/date-input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/data-table/Pagination';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Toast } from '@/components/ui/toast';
import { ApiError } from '@/services/apiClient';
import {
  academicRecordAction,
  archiveAcademicRecord,
  createAcademicRecord,
  getAcademicRecordById,
  listAcademicRecords,
  removeAcademicRecord,
  updateAcademicRecord,
} from '@/services/academicModuleService';
import { getApiErrorMessage } from '@/services/apiErrors';
import type { AcademicRecord } from '@/types/academicModule';
import { ConfirmDialog } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LookupSelect } from './LookupSelect';
import { StatusBadge } from './StatusBadge';
import { TableSkeleton } from './TableSkeleton';
import { useApiFieldErrors } from './useApiFieldErrors';
import type { AcademicCrudAction, AcademicCrudConfig, AcademicFieldValue, AcademicFormField, AcademicFormValues, AcademicRowAction } from './types';

interface ToastMessage {
  title: string;
  description: string;
  variant: 'success' | 'danger';
}

function showValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value) ?? '—';
  return String(value);
}

function formFieldError(errors: Record<string, string>, name: string): string | undefined {
  return errors[name] ?? errors[name.split('.').at(-1) ?? name];
}

export function AcademicCrudPage<T extends AcademicRecord>({ config }: { config: AcademicCrudConfig<T> }) {
  const [records, setRecords] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [sort, setSort] = useState(config.defaultSort ?? '');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [values, setValues] = useState<AcademicFormValues>(config.initialValues);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [recordLoading, setRecordLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleteConflict, setDeleteConflict] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
  const { fieldErrors, setApiErrors, clearFieldError, clearAllFieldErrors } = useApiFieldErrors();

  const can = useCallback((action: AcademicCrudAction) => {
    const permission = config.permissionKeys[action];
    return permission ? canAccessAdminPath(config.permissionPath, permission) : false;
  }, [config.permissionKeys, config.permissionPath]);
  const canCreate = can('create');
  const canEdit = can('edit');
  const canDelete = can('delete');
  const singular = config.singular ?? config.title.replace(/ies$/, 'y').replace(/s$/, '');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const filters = useMemo(() => {
    const extra: Record<string, string> = {};
    for (const [key, value] of Object.entries(filterValues)) {
      if (key !== 'status' && value) extra[key] = value;
    }
    return extra;
  }, [filterValues]);
  const status = filterValues.status || undefined;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    void listAcademicRecords<T>(config.resource, {
      page,
      pageSize,
      search: debouncedSearch,
      status,
      sort: sort || undefined,
      filters,
    }, config.api).then((result) => {
      if (!active) return;
      setRecords(result.items);
      setTotal(result.meta.total);
      if (result.items.length === 0 && result.meta.total > 0 && page > 1) setPage(page - 1);
    }).catch((cause: unknown) => {
      if (active) setLoadError(getApiErrorMessage(cause, `Unable to load ${config.title.toLowerCase()}.`));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [config.api, config.resource, config.title, debouncedSearch, filters, page, pageSize, retryCount, sort, status, refreshVersion]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const resetForm = useCallback(() => {
    setValues(config.initialValues);
    setEditingId(null);
    clearAllFieldErrors();
  }, [clearAllFieldErrors, config.initialValues]);

  const updateValue = (name: string, value: AcademicFieldValue) => {
    setValues((current) => ({ ...current, [name]: value }));
    clearFieldError(name);
  };

  const editRecord = async (record: T) => {
    setRecordLoading(true);
    setToast(null);
    try {
      const current = config.editFromList
        ? record
        : await getAcademicRecordById<T>(config.resource, record.id, config.api);
      setEditingId(current.id);
      setValues(config.toFormValues(current));
      clearAllFieldErrors();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (cause) {
      setToast({ title: 'Unable to load record', description: getApiErrorMessage(cause), variant: 'danger' });
    } finally {
      setRecordLoading(false);
    }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || recordLoading) return;
    setSaving(true);
    clearAllFieldErrors();
    setToast(null);
    try {
      const payload = config.toPayload(values);
      if (editingId === null) {
        await createAcademicRecord<T, typeof payload>(config.resource, payload, config.api);
        setToast({ title: `${singular} created`, description: 'The record was saved successfully.', variant: 'success' });
      } else {
        await updateAcademicRecord<T, typeof payload>(config.resource, editingId, payload, config.api);
        setToast({ title: `${singular} updated`, description: 'The record was saved successfully.', variant: 'success' });
      }
      resetForm();
      setPage(1);
      setRefreshVersion((current) => current + 1);
    } catch (cause) {
      if (cause instanceof ApiError) setApiErrors(cause.errors);
      setToast({ title: 'Unable to save record', description: getApiErrorMessage(cause, 'The record could not be saved.'), variant: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  const closeDelete = () => {
    if (deleteBusy) return;
    setDeleteTarget(null);
    setDeleteError('');
    setDeleteConflict(false);
  };

  const remove = async () => {
    if (!deleteTarget || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError('');
    try {
      if (config.removeAsArchive && config.archive) {
        const request = typeof config.archive === 'function' ? config.archive(deleteTarget) : config.archive;
        await archiveAcademicRecord<T>(config.resource, deleteTarget.id, request);
      } else {
        await removeAcademicRecord(config.resource, deleteTarget.id, config.api);
      }
      setDeleteTarget(null);
      setDeleteConflict(false);
      setToast({
        title: config.removeSuccessTitle ?? (config.removeAsArchive ? 'Record archived' : 'Record deleted'),
        description: config.removeAsArchive ? 'The record was archived successfully.' : 'The record was removed successfully.',
        variant: 'success',
      });
      setRefreshVersion((current) => current + 1);
    } catch (cause) {
      const message = getApiErrorMessage(cause, 'Unable to delete this record.');
      setDeleteError(message);
      setDeleteConflict(cause instanceof ApiError && cause.status === 409);
    } finally {
      setDeleteBusy(false);
    }
  };

  const archive = async () => {
    if (!deleteTarget || !config.archive || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError('');
    const archiveRequest = typeof config.archive === 'function' ? config.archive(deleteTarget) : config.archive;
    try {
      await archiveAcademicRecord<T>(config.resource, deleteTarget.id, archiveRequest);
      setDeleteTarget(null);
      setDeleteConflict(false);
      setToast({ title: 'Record archived', description: 'The record was archived successfully.', variant: 'success' });
      setRefreshVersion((current) => current + 1);
    } catch (cause) {
      setDeleteError(getApiErrorMessage(cause, 'Unable to archive this record.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const runRowAction = async (action: AcademicRowAction<T>, record: T) => {
    if (action.kind === 'edit') {
      await editRecord(record);
      return;
    }
    if (action.kind === 'delete') {
      setDeleteTarget(record);
      setDeleteError('');
      setDeleteConflict(false);
      return;
    }
    try {
      await academicRecordAction(config.resource, record.id, action.actionName, action.body?.(record), config.api);
      setToast({ title: 'Action completed', description: `${action.label} completed successfully.`, variant: 'success' });
      setRefreshVersion((current) => current + 1);
    } catch (cause) {
      setToast({ title: 'Action failed', description: getApiErrorMessage(cause), variant: 'danger' });
    }
  };

  const renderField = (field: AcademicFormField): ReactNode => {
    const value = values[field.name] ?? '';
    const error = formFieldError(fieldErrors, field.name);
    const common = {
      required: field.required,
      maxLength: field.maxLength,
      placeholder: field.placeholder,
      disabled: saving || recordLoading,
    };
    const setStringValue = (next: string) => updateValue(field.name, field.type === 'number' && next !== '' ? Number(next) : next);

    return (
      <FormField key={field.name} label={field.label} hint={field.hint} error={error} className={field.className}>
        {field.type === 'textarea'
          ? <Textarea {...common} value={String(value)} onChange={(event) => setStringValue(event.target.value)} />
          : field.type === 'date'
            ? <DateInput {...common} value={String(value)} onChange={setStringValue} showCalendarIcon placeholder={field.placeholder ?? 'Pick a date'} />
          : field.type === 'select' || field.type === 'enum'
            ? (
                <Select required={field.required} disabled={saving || recordLoading} value={String(value)} onChange={(event) => setStringValue(event.target.value)}>
                <option value="">Select {field.label.toLocaleLowerCase()}</option>
                {(field.options ?? []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </Select>
            )
            : field.type === 'lookup'
              ? (
                <LookupSelect
                    resource={field.lookupResource ?? ''}
                    loadOptions={field.loadOptions}
                  value={typeof value === 'boolean' ? String(value) : value}
                  onChange={setStringValue}
                  placeholder={field.placeholder}
                  disabled={saving || recordLoading}
                />
              )
              : field.type === 'switch'
                ? (
                  <span className="flex min-h-10 items-center gap-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(value)}
                      disabled={saving || recordLoading}
                      onClick={() => updateValue(field.name, !Boolean(value))}
                      className={`nb-academic-switch ${Boolean(value) ? 'is-on' : ''}`}
                    ><span /></button>
                    <span className="text-sm text-ink-muted">{Boolean(value) ? 'Active' : 'Inactive'}</span>
                  </span>
                )
                : (
                  <Input
                    {...common}
                    type={field.type}
                    min={field.min}
                    max={field.max}
                    value={String(value)}
                    onChange={(event) => setStringValue(event.target.value)}
                  />
                )}
      </FormField>
    );
  };

  const visibleActions = config.rowActions?.filter((action) => {
    if (action.kind === 'edit') return canEdit;
    if (action.kind === 'delete') return canDelete;
    return Boolean(config.permissionKeys[action.permission]) && canAccessAdminPath(config.permissionPath, config.permissionKeys[action.permission] ?? 'view');
  }) ?? [];
  const showForm = canCreate || (canEdit && editingId !== null);
  const deleteDescription = deleteConflict
    ? 'This record is in use and could not be deleted. You can archive it instead if you have permission.'
    : config.removeAsArchive
      ? `Archive this ${singular.toLocaleLowerCase()}? The record will remain stored with archived status.`
      : `Delete this ${singular.toLocaleLowerCase()}? This action cannot be undone.`;
  const deleteCanArchive = Boolean(!config.removeAsArchive && deleteConflict && config.archive && canEdit);
  const allVisibleSelected = records.length > 0 && records.every((record) => selectedIds.has(record.id));
  const toggleVisibleSelection = (checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const record of records) {
        if (checked) next.add(record.id);
        else next.delete(record.id);
      }
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={config.title}
        icon={Landmark}
        description={config.description}
        eyebrow="Academic Module"
        count={total}
        actions={canCreate ? (
          <Button type="button" onClick={() => { resetForm(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <Plus className="size-4" />
            Add {singular}
          </Button>
        ) : undefined}
      />

      {toast && (
        <Toast
          title={toast.title}
          description={toast.description}
          variant={toast.variant}
          onClose={() => setToast(null)}
          className="fixed right-5 top-5 z-40 w-[min(28rem,calc(100vw-2.5rem))]"
        />
      )}

      {showForm && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>{editingId === null ? `${singular} Information` : `Edit ${singular}`}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(event) => void save(event)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {config.fields.map(renderField)}
                {config.renderFormExtras?.(values)}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={saving || recordLoading || (editingId === null ? !canCreate : !canEdit)}>
                  {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                  {saving ? 'Saving…' : editingId === null ? 'Save' : 'Update'}
                </Button>
                <Button type="button" variant="outline" disabled={saving || recordLoading} onClick={resetForm}>
                  <RotateCcw className="size-4" />
                  Reset
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle className="text-base">Records</CardTitle>
            <p className="mt-1 text-xs text-ink-muted">{total.toLocaleString()} records</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
              <Input aria-label={`Search ${config.title.toLowerCase()}`} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${config.title.toLowerCase()}…`} className="pl-9 sm:w-56" />
            </label>
            {config.filters?.map((filter) => filter.lookupResource || filter.loadOptions
              ? (
                <LookupSelect
                  key={filter.key}
                  resource={filter.lookupResource ?? ''}
                  loadOptions={filter.loadOptions}
                  value={filterValues[filter.key] ?? ''}
                  onChange={(value) => {
                    setFilterValues((current) => ({ ...current, [filter.key]: value }));
                    setPage(1);
                  }}
                  placeholder={`All ${filter.label.toLocaleLowerCase()}`}
                  allowClear
                />
              )
              : (
                <Select
                  key={filter.key}
                  aria-label={filter.label}
                  value={filterValues[filter.key] ?? ''}
                  onChange={(event) => {
                    setFilterValues((current) => ({ ...current, [filter.key]: event.target.value }));
                    setPage(1);
                  }}
                  className="min-w-36"
                >
                  <option value="">All {filter.label.toLocaleLowerCase()}</option>
                  {(filter.options ?? []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </Select>
              ))}
          </div>
        </CardHeader>
        {loadError
          ? <CardContent className="p-4"><ErrorState message={loadError} onRetry={() => setRetryCount((current) => current + 1)} /></CardContent>
          : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-neutral-soft/70">
                    <tr>
                      {config.selectable && (
                        <th scope="col" className="w-10 px-3 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select all ${config.title.toLowerCase()} on this page`}
                            checked={allVisibleSelected}
                            onChange={(event) => toggleVisibleSelection(event.target.checked)}
                            className="size-4 accent-primary"
                          />
                        </th>
                      )}
                      <th scope="col" className="w-12 px-4 py-3 text-xs font-semibold text-ink-muted">#</th>
                      {config.columns.map((column) => (
                        <th key={column.key} scope="col" aria-sort={sort === column.key ? 'ascending' : sort === `-${column.key}` ? 'descending' : undefined} className="px-4 py-3 text-xs font-semibold text-ink-muted">
                          {column.sortable
                            ? <button type="button" className="hover:text-primary" onClick={() => setSort((current) => current === column.key ? `-${column.key}` : column.key)}>{column.label}</button>
                            : column.label}
                        </th>
                      ))}
                      {visibleActions.length > 0 && <th scope="col" className="px-4 py-3 text-right text-xs font-semibold text-ink-muted">Actions</th>}
                    </tr>
                  </thead>
                  {loading
                    ? <tbody><tr><td colSpan={config.columns.length + (visibleActions.length ? 2 : 1) + (config.selectable ? 1 : 0)}><TableSkeleton columns={config.columns.length + (visibleActions.length ? 1 : 0) + (config.selectable ? 1 : 0)} /></td></tr></tbody>
                    : records.length > 0
                      ? (
                        <tbody>
                          {records.map((record, rowIndex) => (
                            <tr key={record.id} className="border-t border-line transition-colors hover:bg-neutral-soft/40">
                              {config.selectable && (
                                <td className="px-3 py-3">
                                  <input
                                    type="checkbox"
                                    aria-label={`Select ${showValue(record.name ?? record.id)}`}
                                    checked={selectedIds.has(record.id)}
                                    onChange={(event) => {
                                      setSelectedIds((current) => {
                                        const next = new Set(current);
                                        if (event.target.checked) next.add(record.id);
                                        else next.delete(record.id);
                                        return next;
                                      });
                                    }}
                                    className="size-4 accent-primary"
                                  />
                                </td>
                              )}
                              <td className="px-4 py-3 text-xs text-ink-subtle">{(page - 1) * pageSize + rowIndex + 1}</td>
                              {config.columns.map((column) => (
                                <td key={column.key} className="px-4 py-3 text-ink">
                                  {column.render ? column.render(record[column.key], record) : showValue(record[column.key])}
                                </td>
                              ))}
                              {visibleActions.length > 0 && (
                                <td className="px-4 py-3 text-right">
                                  <DropdownMenu>
                                    <DropdownMenuTrigger render={<button type="button" aria-label={`Actions for ${showValue(record.name ?? record.id)}`} className="inline-grid size-8 place-items-center rounded-md text-ink-muted hover:bg-neutral-soft"><Ellipsis className="size-4" /></button>} />
                                    <DropdownMenuContent align="end" className="nb-admin-dropdown-content">
                                      {visibleActions.map((action) => (
                                        <DropdownMenuItem
                                          key={`${action.kind}-${action.label}`}
                                          variant={action.kind === 'delete' ? 'destructive' : undefined}
                                          disabled={recordLoading}
                                          onClick={() => void runRowAction(action, record)}
                                        >
                                          {action.kind === 'delete' ? <Trash2 className="size-4" /> : null}
                                          {action.label}
                                        </DropdownMenuItem>
                                      ))}
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      )
                      : <tbody><tr><td colSpan={config.columns.length + (visibleActions.length ? 2 : 1) + (config.selectable ? 1 : 0)} className="p-4"><EmptyState title="No records found" description={search || status || Object.values(filters).some(Boolean) ? 'Try adjusting the search or filters.' : `There are no ${config.title.toLowerCase()} added yet.`} action={canCreate ? <Button type="button" onClick={() => { resetForm(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Plus className="size-4" />Add {singular}</Button> : undefined} /></td></tr></tbody>}
                </table>
              </div>
              {!loading && records.length > 0 && (
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  totalCount={total}
                  onPageChange={setPage}
                  onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
                />
              )}
            </>
          )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={config.removeConfirmTitle ?? 'Delete record?'}
        description={deleteDescription}
        confirmLabel={config.removeActionLabel ?? 'Delete'}
        busy={deleteBusy}
        error={deleteError}
        archiveLabel={deleteCanArchive ? 'Archive instead' : undefined}
        onConfirm={() => void remove()}
        onArchive={deleteCanArchive ? () => void archive() : undefined}
        onCancel={closeDelete}
      />
    </div>
  );
}
