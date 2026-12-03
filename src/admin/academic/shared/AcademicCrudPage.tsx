import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { LoaderCircle, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { canAccessAdminPath } from '@/admin/access/adminAccess';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DateInputDMY, validateDmyDateInput } from '@/components/ui/date-input-dmy';
import { FormField } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { paths } from '@/routes/paths';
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
import { DataTable, type DataTableFilterConfig } from './DataTable';
import { LookupSelect } from './LookupSelect';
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
  const [filterLabels, setFilterLabels] = useState<Record<string, string>>({});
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
  const [exporting, setExporting] = useState(false);
  const [formRevision, setFormRevision] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<number | string>>(() => new Set());
  const { fieldErrors, setApiErrors, setFieldError, clearFieldError, clearAllFieldErrors } = useApiFieldErrors();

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
    }, 300);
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

  const exportRecords = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    try {
      let rowsToExport = records;
      if (total > records.length) {
        const allResult = await listAcademicRecords<T>(config.resource, {
          page: 1,
          pageSize: Math.min(total, 1000),
          search: debouncedSearch,
          status,
          sort: sort || undefined,
          filters,
        }, config.api);
        rowsToExport = allResult.items;
      }
      if (rowsToExport.length === 0) {
        setToast({
          title: 'Nothing to export',
          description: `There are no ${config.title.toLowerCase()} to export.`,
          variant: 'danger',
        });
        return;
      }
      const escapeCsv = (cell: unknown) => `"${String(cell ?? '').replaceAll('"', '""')}"`;
      const headers = config.columns.map((column) => escapeCsv(column.label));
      const rows = rowsToExport.map((record) =>
        config.columns.map((column) => {
          const raw = record[column.key];
          if (typeof raw === 'boolean') return escapeCsv(raw ? 'Active' : 'Archived');
          return escapeCsv(showValue(raw));
        }),
      );
      const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${config.resource}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch (cause) {
      setToast({
        title: 'Export failed',
        description: getApiErrorMessage(cause, `Unable to export ${config.title.toLowerCase()}.`),
        variant: 'danger',
      });
    } finally {
      setExporting(false);
    }
  }, [config.api, config.columns, config.resource, config.title, debouncedSearch, exporting, filters, records, sort, status, total]);

  const resetForm = useCallback(() => {
    setValues(config.initialValues);
    setEditingId(null);
    setFormRevision((current) => current + 1);
    clearAllFieldErrors();
  }, [clearAllFieldErrors, config.initialValues]);

  const updateValue = (name: string, value: AcademicFieldValue) => {
    const nextValues: AcademicFormValues = { ...values, [name]: value };
    setValues((current) => ({ ...current, [name]: value }));
    clearFieldError(name);
    const changedField = config.sections.flatMap((section) => section.fields).find((field) => field.name === name);
    if (!changedField?.onValueChange) return;

    void changedField.onValueChange(value, nextValues).then((defaults) => {
      if (!defaults) return;
      setValues((current) => {
        if (current[name] !== value) return current;
        const applicableDefaults: AcademicFormValues = {};
        for (const [fieldName, defaultValue] of Object.entries(defaults)) {
          const currentValue = current[fieldName];
          if (defaultValue !== undefined && (currentValue === '' || currentValue === null || currentValue === undefined)) {
            applicableDefaults[fieldName] = defaultValue;
          }
        }
        return Object.keys(applicableDefaults).length
          ? { ...current, ...applicableDefaults }
          : current;
      });
    }).catch((cause: unknown) => {
      setToast({
        title: 'Unable to load degree-level defaults',
        description: getApiErrorMessage(cause, 'The active degree-level rule could not be loaded.'),
        variant: 'danger',
      });
    });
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
      setFormRevision((revision) => revision + 1);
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
    const formFields = config.sections.flatMap((section) => section.fields);
    const validationErrors: Array<{ name: string; message: string }> = [];
    for (const field of formFields) {
      if (field.type === 'date') {
        const control = event.currentTarget.elements.namedItem(field.name);
        const rawInput = control instanceof HTMLInputElement ? control.value : String(values[field.name] ?? '');
        const message = validateDmyDateInput(rawInput);
        if (message) validationErrors.push({ name: field.name, message });
      }
    }
    if (validationErrors.length > 0) {
      clearAllFieldErrors();
      for (const item of validationErrors) setFieldError(item.name, item.message);
      const firstInvalid = event.currentTarget.elements.namedItem(validationErrors[0].name);
      if (firstInvalid instanceof HTMLElement) firstInvalid.focus();
      return;
    }
    setSaving(true);
    clearAllFieldErrors();
    setToast(null);
    try {
      const additionalErrors = await config.validateValues?.(values) ?? [];
      if (additionalErrors.length) {
        for (const item of additionalErrors) setFieldError(item.name, item.message);
        const firstInvalid = event.currentTarget.elements.namedItem(additionalErrors[0].name);
        if (firstInvalid instanceof HTMLElement) firstInvalid.focus();
        return;
      }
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
      name: field.name,
      required: field.required,
      maxLength: field.maxLength,
      placeholder: field.placeholder,
      disabled: saving || recordLoading,
    };
    const setStringValue = (next: string) => updateValue(field.name, field.type === 'number' && next !== '' ? Number(next) : next);

    return (
      <FormField key={field.name} label={field.label} hint={field.hint} error={error} className={field.className}>
        {field.type === 'textarea'
          ? <Textarea {...common} rows={field.rows} value={String(value)} onChange={(event) => setStringValue(event.target.value)} />
          : field.type === 'date'
            ? (
              <DateInputDMY
                key={`${field.name}-${formRevision}`}
                {...common}
                className="academic-date-input"
                value={String(value)}
                onChange={setStringValue}
                onValidityChange={(message) => {
                  if (message) setFieldError(field.name, message);
                  else clearFieldError(field.name);
                }}
                aria-invalid={Boolean(error) || undefined}
                placeholder={field.placeholder ?? 'dd-mm-yyyy'}
              />
            )
          : field.type === 'select' || field.type === 'enum'
            ? (
                <Select name={field.name} required={field.required} disabled={saving || recordLoading} value={String(value)} onChange={(event) => setStringValue(event.target.value)}>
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
                  <span className="flex min-h-[36px] items-center gap-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(value)}
                      disabled={saving || recordLoading}
                      onClick={() => updateValue(field.name, !Boolean(value))}
                      className={`nb-academic-switch ${Boolean(value) ? 'is-on' : ''}`}
                    ><span /></button>
                    <span className="text-sm text-ink-muted">Active</span>
                  </span>
                )
                : (
                  <Input
                    {...common}
                    type={field.type}
                    min={field.min}
                    max={field.max}
                    step={field.step}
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
  const tableFilters = useMemo<DataTableFilterConfig[]>(() => (config.filters ?? []).map((filter) => {
    const currentValue = filterValues[filter.key] ?? '';
    const isLookup = Boolean(filter.lookupResource || filter.loadOptions);
    return {
      key: filter.key,
      label: filter.label,
      value: currentValue,
      options: filter.options,
      defaultLabel: filter.key === 'status' ? 'All status' : `All ${filter.label.toLocaleLowerCase()}`,
      activeLabel: isLookup ? (filterLabels[filter.key] || currentValue) : undefined,
      onChange: (nextValue: string) => {
        setFilterValues((current) => ({ ...current, [filter.key]: nextValue }));
        if (!nextValue) {
          setFilterLabels((current) => {
            const next = { ...current };
            delete next[filter.key];
            return next;
          });
        }
        setPage(1);
      },
      customControl: isLookup ? (
        <LookupSelect
          resource={filter.lookupResource ?? ''}
          loadOptions={filter.loadOptions}
          value={currentValue}
          onChange={(value) => {
            setFilterValues((current) => ({ ...current, [filter.key]: value }));
            setPage(1);
          }}
          onSelectOption={(option) => {
            setFilterLabels((current) => {
              const next = { ...current };
              if (option) next[filter.key] = option.label;
              else delete next[filter.key];
              return next;
            });
          }}
          placeholder={`All ${filter.label.toLocaleLowerCase()}`}
          allowClear
          className="nb-academic-table-lookup"
        />
      ) : undefined,
    };
  }), [config.filters, filterLabels, filterValues]);

  const handleAddClick = () => {
    resetForm();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={config.title}
        subtitle={config.description}
        breadcrumbs={[
          { label: 'Dashboard', route: paths.admin.academic.dashboard },
          { label: config.title },
        ]}
        primaryActionLabel={canCreate ? `Add ${singular}` : undefined}
        onPrimaryAction={canCreate ? handleAddClick : undefined}
        onExport={() => void exportRecords()}
        exportDisabled={exporting}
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
            <form onSubmit={(event) => void save(event)} className="academic-crud-form space-y-5">
              {config.sections.map((section) => (
                <FormSection key={section.title} title={section.title}>
                  <div className={section.gridClassName ?? 'grid grid-cols-1 gap-4 md:grid-cols-3'}>
                    {section.fields.map(renderField)}
                    {section.renderExtras?.(values)}
                  </div>
                </FormSection>
              ))}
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

      <DataTable
        ariaLabel={config.title}
        entityPlural={config.title.toLowerCase()}
        columns={config.columns}
        rows={records}
        getRowId={(record) => record.id}
        getRowLabel={(record) => showValue(record.name ?? record.id)}
        loading={loading}
        error={loadError}
        onRetry={() => setRetryCount((current) => current + 1)}
        emptyTitle="No records found"
        emptyDescription={search || status || Object.values(filters).some(Boolean) ? 'Try adjusting the search or filters.' : `There are no ${config.title.toLowerCase()} added yet.`}
        emptyAction={canCreate ? <Button type="button" onClick={handleAddClick}><Plus className="size-4" />Add {singular}</Button> : undefined}
        selectable={config.selectable}
        selectedIds={selectedIds}
        onToggleRow={(id, checked) => {
          setSelectedIds((current) => {
            const next = new Set(current);
            if (checked) next.add(id);
            else next.delete(id);
            return next;
          });
        }}
        onToggleAll={(checked) => {
          setSelectedIds((current) => {
            const next = new Set(current);
            for (const record of records) {
              if (checked) next.add(record.id);
              else next.delete(record.id);
            }
            return next;
          });
        }}
        sort={sort}
        onSortChange={setSort}
        getRowActions={visibleActions.length > 0 ? (record) => visibleActions.map((action) => ({
          key: `${action.kind}-${action.label}`,
          label: action.label,
          icon: action.kind === 'delete' ? <Trash2 className="size-4" aria-hidden="true" /> : undefined,
          variant: action.kind === 'delete' ? 'destructive' : 'default',
          disabled: recordLoading,
          onClick: () => void runRowAction(action, record),
        })) : undefined}
        page={page}
        pageSize={pageSize}
        totalCount={total}
        onPageChange={setPage}
        onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          if (!value) {
            setDebouncedSearch('');
            setPage(1);
          }
        }}
        searchPlaceholder={config.searchPlaceholder}
        filters={tableFilters}
        onClearAllFilters={() => {
          setSearch('');
          setDebouncedSearch('');
          setFilterValues({});
          setFilterLabels({});
          setPage(1);
        }}
      />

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
