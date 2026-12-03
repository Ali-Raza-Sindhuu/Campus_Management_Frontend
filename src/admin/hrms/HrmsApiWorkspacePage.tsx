import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Check, LoaderCircle, Plus, RefreshCw, Search } from 'lucide-react';
import { apiEndpoints, endpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import { resolveHrmsPageResource, type HrmsField, type HrmsPageResource } from './hrmsApiResources';
import type { HrmsReferenceKind } from './hrmsApiResources';

type ApiEnvelope = { success?: boolean; message?: string; data?: unknown };
type Row = Record<string, unknown>;

const hiddenColumn = /(password|secret|token|cnic|passport|national.?id|bank.?account|salary|metadata|encrypted)/i;

function recordsFrom(data: unknown): Row[] {
  if (Array.isArray(data)) return data.filter((item): item is Row => Boolean(item) && typeof item === 'object' && !Array.isArray(item));
  if (!data || typeof data !== 'object') return [];
  const object = data as Row;
  for (const key of ['rows', 'items', 'records', 'results', 'data', 'academicUnits']) {
    if (Array.isArray(object[key])) return recordsFrom(object[key]);
  }
  const nested = Object.values(object).find(Array.isArray);
  return nested ? recordsFrom(nested) : [object];
}

function display(value: unknown): string {
  if (value == null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') {
    if (Array.isArray(value)) return `${value.length} items`;
    const obj = value as Row;
    return String(obj.name ?? obj.label ?? obj.code ?? Object.keys(obj).slice(0, 3).join(', '));
  }
  return String(value);
}

const referenceEndpoints: Record<HrmsReferenceKind, string> = {
  employees: endpoints.admin.hrEmployees,
  candidates: endpoints.admin.hrCandidates,
  designations: endpoints.admin.hrDesignations,
  departments: endpoints.admin.academicDepartments,
  requisitions: endpoints.admin.hrRequisitions,
  sections: apiEndpoints.academic.teaching.allSections,
  semesters: endpoints.admin.semesters,
  leaveTypes: endpoints.admin.hrLeaveTypes,
  appointments: endpoints.admin.hrAppointments,
  appraisalTemplates: endpoints.admin.hrAppraisalTemplates,
  appraisalScales: endpoints.admin.hrAppraisalScales,
};

const fieldReferences: Record<string, HrmsReferenceKind> = {
  employeeId: 'employees',
  reviewerEmployeeId: 'employees',
  panelistEmployeeIds: 'employees',
  designationId: 'designations',
  departmentId: 'departments',
  requisitionId: 'requisitions',
  sectionId: 'sections',
  semesterId: 'semesters',
  leaveTypeId: 'leaveTypes',
  templateId: 'appraisalTemplates',
  ratingScaleId: 'appraisalScales',
};

function relatedReference(module: string, page: string): HrmsReferenceKind {
  if (module === 'recruitment') return 'candidates';
  if (module === 'contracts' && page.includes('contract') && !page.includes('document')) return 'appointments';
  return 'employees';
}

async function loadReferenceOptions(kind: HrmsReferenceKind, search: string): Promise<Array<{ id: string; label: string }>> {
  const response = await apiDataClient.get<ApiEnvelope>(referenceEndpoints[kind], {
    params: { page: 1, pageSize: 100, limit: 100, offset: 0, q: search || undefined },
  });
  return recordsFrom(response.data.data).flatMap((row) => {
    const id = row.id;
    if (typeof id !== 'string' && typeof id !== 'number') return [];
    const name = row.fullName ?? row.name ?? row.title ?? row.candidateName ?? row.sectionName ?? row.code;
    const detail = row.employeeNumber ?? row.sectionCode ?? row.courseCode ?? row.email;
    const label = [name, detail].filter((part) => typeof part === 'string' && part.length > 0).join(' · ');
    return [{ id: String(id), label: label || `Record ${id}` }];
  });
}

function payloadFor(fields: HrmsField[], values: Record<string, string>): Row {
  const payload: Row = {};
  fields.forEach((field) => {
    const value = values[field.key]?.trim() ?? '';
    if (!value) return;
    if (field.type === 'number') {
      const number = Number(value);
      if (!Number.isFinite(number)) throw new Error(`${field.label} must be a valid number.`);
      payload[field.key] = number;
      return;
    }
    if (field.type === 'number-list') {
      const ids = value.split(',').map((item) => Number(item.trim()));
      if (ids.some((item) => !Number.isInteger(item) || item <= 0)) throw new Error(`${field.label} must contain positive employee IDs separated by commas.`);
      payload[field.key] = ids;
      return;
    }
    if (field.type === 'json') {
      try {
        payload[field.key] = JSON.parse(value) as unknown;
      } catch {
        throw new Error(`${field.label} must be valid JSON.`);
      }
      return;
    }
    if (field.type === 'boolean') {
      payload[field.key] = value === 'true';
      return;
    }
    payload[field.key] = value;
  });
  return payload;
}

function FieldInput({ field, value, onChange }: { field: HrmsField; value: string; onChange: (value: string) => void }) {
  const referenceKind = fieldReferences[field.key];
  if (referenceKind && (field.type === 'number' || field.type === 'number-list')) {
    return <label className="block text-xs font-semibold text-slate-600">{field.label}
      <SearchableRecordSelect
        kind={referenceKind}
        value={value}
        multiple={field.type === 'number-list'}
        required={field.required}
        onChange={onChange}
      />
    </label>;
  }
  const common = { id: field.key, value, required: field.required, onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(event.target.value), className: 'mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-primary' };
  return <label className="block text-xs font-semibold text-slate-600">{field.label}
    {field.type === 'boolean' ? <input id={field.key} type="checkbox" checked={value === 'true'} onChange={(event) => onChange(String(event.target.checked))} className="ml-2 size-4 rounded border-slate-300 align-middle accent-primary"/> :
      field.type === 'textarea' || field.type === 'json' ? <textarea {...common} className={`${common.className} h-auto py-2`} rows={3} placeholder={field.type === 'json' ? '{"key":"value"}' : undefined}/> :
      field.type === 'select' ? <select {...common}><option value="">Select…</option>{field.options?.map((option) => <option key={option} value={option}>{option.replaceAll('_', ' ')}</option>)}</select> :
        <input {...common} type={field.type === 'number-list' ? 'text' : field.type ?? 'text'} />}
  </label>;
}

function SearchableRecordSelect({
  kind,
  value,
  multiple = false,
  required = false,
  onChange,
}: {
  kind: HrmsReferenceKind;
  value: string;
  multiple?: boolean;
  required?: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const query = useQuery({
    queryKey: ['hrms-reference-options', kind, search],
    queryFn: () => loadReferenceOptions(kind, search.trim()),
    enabled: open,
    retry: false,
  });
  const selectedIds = multiple ? value.split(',').map((id) => id.trim()).filter(Boolean) : value ? [value] : [];
  const selectedLabels = selectedIds.map((id) => query.data?.find((option) => option.id === id)?.label ?? `Selected record ${id}`);
  const label = `${kind.replace(/([A-Z])/g, ' $1').toLowerCase()}${multiple ? ' (multiple)' : ''}`;

  return <div className="relative mt-1.5">
    <input
      role="combobox"
      aria-label={`Search ${label}`}
      aria-expanded={open}
      aria-autocomplete="list"
      aria-required={required}
      value={open ? search : selectedLabels.join(', ')}
      placeholder={`Search ${label}…`}
      onFocus={() => { setOpen(true); setSearch(''); }}
      onChange={(event) => { setSearch(event.target.value); setOpen(true); }}
      onBlur={() => window.setTimeout(() => setOpen(false), 120)}
      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-primary"
    />
    {open && <div role="listbox" aria-multiselectable={multiple} className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
      {query.isLoading ? <p role="status" className="px-3 py-2 text-sm text-slate-500">Loading options…</p>
        : query.isError ? <p role="alert" className="px-3 py-2 text-sm text-rose-700">Unable to load options.</p>
          : !query.data?.length ? <p className="px-3 py-2 text-sm text-slate-500">No matching records.</p>
            : query.data.map((option) => {
              const selected = selectedIds.includes(option.id);
              return <button
                type="button"
                role="option"
                aria-selected={selected}
                key={option.id}
                className="block w-full rounded-md px-3 py-2 text-left text-sm font-normal hover:bg-slate-100"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  if (multiple) {
                    onChange(selected
                      ? selectedIds.filter((id) => id !== option.id).join(',')
                      : [...selectedIds, option.id].join(','));
                    return;
                  }
                  onChange(option.id);
                  setSearch(option.label);
                  setOpen(false);
                }}
              >{selected ? '✓ ' : ''}{option.label}</button>;
            })}
      {selectedIds.length > 0 && <button type="button" className="w-full border-t px-3 py-2 text-left text-xs font-normal text-slate-500" onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(''); setSearch(''); if (!multiple) setOpen(false); }}>Clear selection</button>}
    </div>}
  </div>;
}

export function HrmsApiWorkspacePage() {
  const { module = '', page = '', id } = useParams<{ module: string; page: string; id?: string }>();
  const resource = useMemo(() => resolveHrmsPageResource(module, page), [module, page]);
  const relatedKind = resource.relatedKind ?? relatedReference(module, page);
  const [rows, setRows] = useState<Row[]>([]);
  const [search, setSearch] = useState('');
  const [relatedId, setRelatedId] = useState(id ?? '');
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [actionValues, setActionValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const endpoint = resource.relatedEndpoint ? resource.relatedEndpoint(relatedId) : resource.endpoint;
  const isQueryForm = Boolean(resource.fields?.length && !resource.createEndpoint && !resource.relatedEndpoint);
  const queryReady = Boolean(resource.fields?.every((field) => formValues[field.key]?.trim()));
  const shouldWaitForInput = Boolean(resource.relatedEndpoint && !relatedId) || (isQueryForm && !queryReady);

  const load = useCallback(async (query: Record<string, string | number> = resource.params ?? {}) => {
    if (!endpoint || shouldWaitForInput) {
      setRows([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await apiDataClient.get<ApiEnvelope>(endpoint, { params: query });
      if (!response.data.success) throw new Error(response.data.message || 'The HRMS API rejected the request.');
      setRows(recordsFrom(response.data.data));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load records from the HRMS backend.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [endpoint, resource.params, shouldWaitForInput]);

  useEffect(() => {
    if (!isQueryForm) void load();
  }, [load, isQueryForm]);

  const columns = useMemo(() => {
    const first = rows[0];
    return first ? Object.keys(first).filter((key) => !hiddenColumn.test(key)).slice(0, 6) : [];
  }, [rows]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query ? rows.filter((row) => columns.some((key) => display(row[key]).toLowerCase().includes(query))) : rows;
  }, [rows, search, columns]);

  async function submitCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resource.createEndpoint || !resource.fields) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = payloadFor(resource.fields, formValues);
      for (const field of resource.fields) {
        if (field.required && !formValues[field.key]?.trim()) throw new Error(`${field.label} is required.`);
      }
      const target = typeof resource.createEndpoint === 'function' ? resource.createEndpoint(relatedId) : resource.createEndpoint;
      const response = resource.createMethod === 'put'
        ? await apiDataClient.put<ApiEnvelope>(target, payload)
        : resource.createMethod === 'patch'
          ? await apiDataClient.patch<ApiEnvelope>(target, payload)
          : await apiDataClient.post<ApiEnvelope>(target, payload);
      if (!response.data.success) throw new Error(response.data.message || 'The HRMS API could not save this record.');
      setNotice(response.data.message || 'Record saved successfully.');
      setFormValues({});
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save this record.');
    } finally {
      setSaving(false);
    }
  }

  async function runAction(row: Row) {
    if (!resource.action) return;
    const rowId = String(row.id ?? '');
    if (!rowId) {
      setError('This backend record has no ID, so the action cannot be safely submitted.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const body = resource.action.field
        ? { [resource.action.field.key]: resource.action.field.type === 'number'
            ? Number(actionValues[rowId] ?? 0)
            : actionValues[rowId] || resource.action.field.options?.[0] }
        : resource.action.body ?? {};
      const actionEndpoint = resource.action.endpoint(row);
      const response = resource.action.method === 'patch'
        ? await apiDataClient.patch<ApiEnvelope>(actionEndpoint, body)
        : await apiDataClient.post<ApiEnvelope>(actionEndpoint, body);
      if (!response.data.success) throw new Error(response.data.message || 'The HRMS action was rejected.');
      setNotice(response.data.message || `${resource.action.label} completed.`);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to complete this HRMS action.');
    } finally {
      setSaving(false);
    }
  }

  async function submitQuery(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resource.endpoint) return;
    const query = resource.fields ? payloadFor(resource.fields, formValues) : {};
    await load(Object.fromEntries(Object.entries(query).map(([key, value]) => [key, String(value)])));
  }

  const formFields = resource.createEndpoint ? resource.fields ?? [] : [];
  const queryFields = isQueryForm ? resource.fields ?? [] : [];

  return <main className="space-y-5 pb-8">
    <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div><p className="text-xs font-semibold uppercase tracking-wider text-primary">HRMS / {module.replaceAll('-', ' ')}</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{resource.title}</h1><p className="mt-1 text-sm text-slate-500">Connected to the HRMS backend. Changes are saved to the server.</p></div>
      <button type="button" onClick={() => void load()} disabled={loading || shouldWaitForInput} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw size={15}/> Refresh</button>
    </header>
    {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><AlertCircle className="mt-0.5 size-4 shrink-0"/>{error}</p>}
    {notice && <p role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><Check className="mt-0.5 size-4 shrink-0"/>{notice}</p>}
    {resource.note && <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">{resource.note}</p>}

    {resource.relatedEndpoint && <form onSubmit={(event) => { event.preventDefault(); void load(); }} className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
      <label className="flex-1 text-xs font-semibold text-slate-600">Related {relatedKind.replace(/([A-Z])/g, ' $1').toLowerCase()}<SearchableRecordSelect kind={relatedKind} value={relatedId} required onChange={setRelatedId}/></label>
      <button disabled={loading || !relatedId} className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50">Load record</button>
    </form>}

    {queryFields.length > 0 && <form onSubmit={(event) => void submitQuery(event)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
      {queryFields.map((field) => <FieldInput key={field.key} field={field} value={formValues[field.key] ?? ''} onChange={(value) => setFormValues((current) => ({ ...current, [field.key]: value }))}/>)}
      <button disabled={loading} className="h-10 self-end rounded-lg bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50">Load balance</button>
    </form>}

    {formFields.length > 0 && <form onSubmit={(event) => void submitCreate(event)} className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3"><h2 className="text-sm font-bold text-slate-900">{resource.createMethod === 'patch' || resource.createMethod === 'put' ? 'Update backend record' : 'Create backend record'}</h2><p className="mt-1 text-xs text-slate-500">The server validates fields, permissions, and workflow rules.</p></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{formFields.map((field) => <FieldInput key={field.key} field={field} value={formValues[field.key] ?? ''} onChange={(value) => setFormValues((current) => ({ ...current, [field.key]: value }))}/>)}</div>
      <button disabled={saving} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? <LoaderCircle className="size-4 animate-spin"/> : resource.createMethod === 'patch' || resource.createMethod === 'put' ? <Check className="size-4"/> : <Plus className="size-4"/>}{resource.createMethod === 'patch' || resource.createMethod === 'put' ? 'Save changes' : 'Create'}</button>
    </form>}

    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold text-slate-900">Backend records</h2><p className="mt-1 text-xs text-slate-500">{loading ? 'Loading…' : `${filtered.length} records`}</p></div><label className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><input aria-label="Search records" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search loaded records" className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm sm:w-72"/></label></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr>{columns.map((column)=><th key={column} className="px-4 py-3">{column.replace(/([A-Z])/g,' $1')}</th>)}{resource.action&&<th className="px-4 py-3">Workflow action</th>}</tr></thead><tbody className="divide-y divide-slate-100">
        {filtered.map((row,index)=><tr key={String(row.id ?? index)} className="hover:bg-slate-50/70">{columns.map((column)=><td key={column} className="max-w-64 truncate px-4 py-3 text-slate-700" title={display(row[column])}>{display(row[column])}</td>)}{resource.action&&<td className="px-4 py-3"><div className="flex items-center gap-2">{resource.action.field&&(resource.action.field.type==='number' ? <input aria-label={resource.action.field.label} type="number" min={resource.action.field.min} max={resource.action.field.max} value={actionValues[String(row.id)] ?? ''} onChange={(event)=>setActionValues((current)=>({...current,[String(row.id)]:event.target.value}))} className="h-9 w-24 rounded-lg border border-slate-200 px-2 text-xs"/> : <select aria-label={resource.action.field.label} value={actionValues[String(row.id)] ?? resource.action.field.options?.[0]} onChange={(event)=>setActionValues((current)=>({...current,[String(row.id)]:event.target.value}))} className="h-9 max-w-40 rounded-lg border border-slate-200 bg-white px-2 text-xs">{resource.action.field.options?.map((option)=><option key={option} value={option}>{option.replaceAll('_',' ')}</option>)}</select>)}<button type="button" disabled={saving} onClick={()=>void runAction(row)} className="whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-primary hover:text-primary disabled:opacity-50">{resource.action.label}</button></div></td>}</tr>)}
        {!loading&&filtered.length===0&&<tr><td colSpan={Math.max(columns.length+(resource.action?1:0),1)} className="px-4 py-12 text-center text-sm text-slate-500">{shouldWaitForInput?'Enter the required ID above to load records.':'No records were returned by the backend.'}</td></tr>}
      </tbody></table></div>
      <p className="border-t border-slate-100 px-4 py-3 text-[11px] text-slate-500">Sensitive identity, bank, compensation, and credential fields are not displayed in this shared table.</p>
    </section>
  </main>;
}
