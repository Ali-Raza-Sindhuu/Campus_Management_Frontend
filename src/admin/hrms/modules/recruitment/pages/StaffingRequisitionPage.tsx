import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, LoaderCircle, Plus, Search } from 'lucide-react';
import { apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import {
  createRequisition,
  getRequisition,
  listDepartments,
  listDropdown,
  listRequisitions,
  requisitionAction,
  updateRequisition,
  type RequisitionInput,
  type RequisitionRecord,
  type RequisitionStatus,
  type OptionRecord,
  type ApiEnvelope,
} from '../requisitionApi';

const employmentTypes = ['PERMANENT', 'TENURE_TRACK', 'CONTRACT', 'VISITING', 'ADJUNCT', 'PART_TIME', 'PROBATION', 'INTERN'] as const;
const statuses: Array<'All' | RequisitionStatus> = ['All', 'DRAFT', 'SUBMITTED', 'NEEDS_CORRECTION', 'APPROVED', 'REJECTED', 'OPEN', 'FILLED', 'CLOSED', 'CANCELLED'];

const emptyForm: RequisitionInput = {
  designationId: 0,
  positionId: null,
  departmentId: null,
  academicUnitId: null,
  officeId: null,
  gradeId: null,
  requestedPositions: 1,
  employmentType: 'PERMANENT',
  academicRank: null,
  requiredRank: null,
  requiredQualification: '',
  requiredExperience: '',
  requiredSkills: '',
  vacancyRequirements: '',
  jobResponsibilities: '',
  justification: '',
  preferredJoiningDate: null,
  applicationClosingDate: null,
  remarks: null,
};

function statusStyle(status: RequisitionStatus) {
  if (status === 'APPROVED' || status === 'OPEN' || status === 'FILLED') return 'bg-emerald-50 text-emerald-700';
  if (status === 'REJECTED' || status === 'CANCELLED') return 'bg-rose-50 text-rose-700';
  if (status === 'NEEDS_CORRECTION') return 'bg-amber-50 text-amber-700';
  if (status === 'SUBMITTED') return 'bg-blue-50 text-blue-700';
  return 'bg-slate-100 text-slate-700';
}

function optionLabel(options: OptionRecord[], id: number | null | undefined) {
  if (id == null) return '—';
  const option = options.find((item) => item.id === id);
  return option?.name ?? option?.title ?? option?.code ?? '—';
}

export default function StaffingRequisitionPage() {
  const { id } = useParams<{ id?: string }>();
  const [rows, setRows] = useState<RequisitionRecord[]>([]);
  const [record, setRecord] = useState<RequisitionRecord | null>(null);
  const [departments, setDepartments] = useState<OptionRecord[]>([]);
  const [designations, setDesignations] = useState<OptionRecord[]>([]);
  const [positions, setPositions] = useState<OptionRecord[]>([]);
  const [grades, setGrades] = useState<OptionRecord[]>([]);
  const [academicUnits, setAcademicUnits] = useState<OptionRecord[]>([]);
  const [offices, setOffices] = useState<OptionRecord[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'All' | RequisitionStatus>('All');
  const [form, setForm] = useState<RequisitionInput>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [actionDialog, setActionDialog] = useState<'approve' | 'reject' | 'return' | 'cancel' | 'close' | null>(null);
  const [actionRemarks, setActionRemarks] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadList() {
    setLoading(true);
    setError('');
    try {
      const response = await listRequisitions({
        search: search.trim() || undefined,
        status: status === 'All' ? undefined : status,
        limit: 200,
        offset: 0,
      });
      setRows(response.data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load staffing requisitions.');
    } finally {
      setLoading(false);
    }
  }

  async function loadOptions() {
    try {
      const [departmentRows, designationRows, positionRows, gradeRows, orgResponse] = await Promise.all([
        listDepartments(),
        listDropdown(endpoints.admin.hrDesignations),
        listDropdown(endpoints.admin.hrPositions),
        listDropdown(endpoints.admin.hrGrades),
        apiDataClient.get<ApiEnvelope<{ academicUnits: Array<{ id: number; name: string; departments?: OptionRecord[] }>; standaloneOffices?: OptionRecord[] }>>(endpoints.admin.hrOrgTree),
      ]);
      setDepartments(departmentRows);
      setDesignations(designationRows);
      setPositions(positionRows);
      setGrades(gradeRows);
      setAcademicUnits((orgResponse.data.data.academicUnits ?? []).map((unit) => ({ id: unit.id, name: unit.name })));
      setOffices(orgResponse.data.data.standaloneOffices ?? []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load requisition options.');
    }
  }

  async function loadDetail(idNumber: number) {
    setLoading(true);
    setError('');
    try {
      const detail = await getRequisition(idNumber);
      setRecord(detail);
      setForm({
        designationId: detail.designationId,
        gradeId: detail.gradeId,
        positionId: detail.positionId,
        departmentId: detail.departmentId,
        academicUnitId: detail.academicUnitId,
        officeId: detail.officeId,
        requestedPositions: detail.requestedPositions,
        employmentType: detail.employmentType as RequisitionInput['employmentType'],
        academicRank: detail.academicRank,
        requiredRank: detail.requiredRank,
        requiredQualification: detail.requiredQualification ?? '',
        requiredExperience: detail.requiredExperience ?? '',
        requiredSkills: detail.requiredSkills ?? '',
        vacancyRequirements: detail.vacancyRequirements ?? '',
        jobResponsibilities: detail.jobResponsibilities ?? '',
        justification: detail.justification,
        disciplineGroup: detail.disciplineGroup,
        preferredJoiningDate: detail.preferredJoiningDate,
        applicationClosingDate: detail.applicationClosingDate,
        closesOn: detail.closesOn,
        remarks: detail.remarks,
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load requisition details.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadOptions();
  }, []);

  useEffect(() => {
    if (id) void loadDetail(Number(id));
    else void loadList();
  }, [id, search, status]);

  const visibleRows = useMemo(() => rows, [rows]);

  async function submitForm(event: React.FormEvent) {
    event.preventDefault();
    if (!form.designationId || !form.justification.trim()) {
      setError('Designation and justification are required.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = record && ['DRAFT', 'NEEDS_CORRECTION'].includes(record.status)
        ? await updateRequisition(record.id, form)
        : await createRequisition(form);
      setNotice(record ? 'Requisition updated.' : 'Requisition draft created.');
      setShowForm(false);
      if (!record) window.location.href = `/admin/hrms/recruitment/requisition-details/${saved.id}`;
      else await loadDetail(saved.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save the requisition.');
    } finally {
      setSaving(false);
    }
  }

  async function performAction(action: 'submit' | 'resubmit' | 'approve' | 'reject' | 'return' | 'cancel' | 'open' | 'close' | 'fill') {
    if (!record) return;
    let body: Record<string, unknown> = {};
    if (action === 'approve') body = { remarks: actionRemarks || undefined };
    if (action === 'reject') body = { reason: actionRemarks };
    if (action === 'return') body = { remarks: actionRemarks };
    if (action === 'cancel') body = { reason: actionRemarks };
    if (action === 'close') body = { reason: actionRemarks || undefined };
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const updated = await requisitionAction(record.id, action, body);
      setRecord(updated);
      setActionDialog(null);
      setActionRemarks('');
      setNotice(`${action[0].toUpperCase()}${action.slice(1)} completed.`);
      await loadDetail(record.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The requisition action was rejected.');
    } finally {
      setSaving(false);
    }
  }

  if (id) {
    return (
      <main className="space-y-5 pb-8">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Recruitment / Staffing requisition</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{record?.requisitionNumber ?? 'Requisition details'}</h1></div>
          <Link to="/admin/hrms/recruitment/staffing-requisitions" className="rounded-lg border px-4 py-2.5 text-sm font-semibold text-slate-700">Back to list</Link>
        </header>
        {error && <p role="alert" className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><AlertCircle size={17}/>{error}</p>}
        {notice && <p role="status" className="flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 size={17}/>{notice}</p>}
        {loading ? <div className="grid min-h-40 place-items-center"><LoaderCircle className="animate-spin text-primary"/></div> : record && (
          <>
            <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
              <section className="rounded-xl border bg-white p-5">
                <div className="flex flex-wrap justify-between gap-3"><h2 className="font-semibold text-slate-900">Requisition information</h2><span className={`h-fit rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(record.status)}`}>{record.status.replaceAll('_', ' ')}</span></div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {[
                    ['Designation', optionLabel(designations, record.designationId)], ['Department', optionLabel(departments, record.departmentId)],
                    ['Academic unit', optionLabel(academicUnits, record.academicUnitId)], ['Office', optionLabel(offices, record.officeId)],
                    ['Position', optionLabel(positions, record.positionId)], ['Grade', optionLabel(grades, record.gradeId)],
                    ['Employment type', record.employmentType], ['Required positions', record.requestedPositions], ['Academic rank', record.academicRank],
                    ['Preferred joining date', record.preferredJoiningDate], ['Application closing date', record.applicationClosingDate], ['Justification', record.justification],
                  ].map(([label,value])=><div key={String(label)}><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{value ?? '—'}</p></div>)}
                </div>
                {record.staffingWarnings?.length ? <div className="mt-5 space-y-2">{[...new Map(record.staffingWarnings.map((warning) => [String(warning.message ?? warning.code), warning])).values()].map((warning) => <p key={String(warning.message ?? warning.code)} className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{String(warning.message)}</p>)}</div> : null}
                {['DRAFT','NEEDS_CORRECTION'].includes(record.status) && <button onClick={() => setShowForm(true)} className="mt-5 rounded-lg border px-4 py-2 text-sm font-semibold">Edit draft</button>}
              </section>
              <aside className="space-y-4">
                <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Approval timeline</h2><div className="mt-4 space-y-4">
                  {record.approvalHistory.map((decision) => <div key={decision.id} className="flex gap-3"><span className={`mt-1 size-3 rounded-full ${decision.decision === 'APPROVED' ? 'bg-emerald-500' : 'bg-rose-500'}`}/><div><p className="text-sm font-semibold">Cycle {decision.approvalCycle} · {decision.stageNo}. {decision.roleName.replaceAll('_',' ')}</p><p className="mt-1 text-xs text-slate-500">{decision.decision} · {decision.decidedAt.slice(0,16).replace('T',' ')}</p>{decision.remarks && <p className="mt-1 text-xs text-slate-500">{decision.remarks}</p>}</div></div>)}
                  {(record.approvalChain ?? [])
                    .filter((stage) => !record.approvalHistory.some((item) => item.approvalCycle === record.approvalCycle && item.stageNo === stage.stageNo))
                    .map((stage) => <div key={`${record.approvalCycle}-${stage.stageNo}`} className="flex gap-3"><span className="mt-1 size-3 rounded-full bg-slate-300"/><div><p className="text-sm font-semibold">Cycle {record.approvalCycle} · {stage.stageNo}. {stage.roleName.replaceAll('_',' ')}</p><p className="mt-1 text-xs text-slate-500">Pending decision</p></div></div>)}
                </div></section>
                <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Actions</h2><div className="mt-4 flex flex-wrap gap-2">
                  {record.status === 'DRAFT' && <button disabled={saving} onClick={() => void performAction('submit')} className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white">Submit</button>}
                  {record.status === 'NEEDS_CORRECTION' && <button disabled={saving} onClick={() => void performAction('resubmit')} className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white">Resubmit</button>}
                  {record.status === 'SUBMITTED' && <><button disabled={saving} onClick={() => setActionDialog('approve')} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white">Approve</button><button disabled={saving} onClick={() => setActionDialog('reject')} className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white">Reject</button><button disabled={saving} onClick={() => setActionDialog('return')} className="rounded-lg border px-3 py-2 text-sm font-semibold">Return</button></>}
                  {record.status === 'APPROVED' && <button disabled={saving} onClick={() => void performAction('open')} className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white">Open vacancy</button>}
                  {record.status === 'OPEN' && <><button disabled={saving} onClick={() => void performAction('fill')} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white">Mark filled</button><button disabled={saving} onClick={() => setActionDialog('close')} className="rounded-lg border px-3 py-2 text-sm font-semibold">Close</button></>}
                  {!['FILLED','CLOSED','CANCELLED','REJECTED'].includes(record.status) && <button disabled={saving} onClick={() => setActionDialog('cancel')} className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700">Cancel</button>}
                </div></section>
              </aside>
            </div>
            {showForm && renderForm()}
            {actionDialog && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/30 p-4"><div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl"><h2 className="font-semibold text-slate-900">{actionDialog === 'approve' ? 'Approve requisition' : actionDialog === 'reject' ? 'Reject requisition' : actionDialog === 'return' ? 'Return for correction' : actionDialog === 'close' ? 'Close requisition' : 'Cancel requisition'}</h2><label className="mt-4 block text-sm font-semibold text-slate-700">{actionDialog === 'approve' ? 'Remarks (optional)' : 'Reason'}<textarea value={actionRemarks} onChange={(event) => setActionRemarks(event.target.value)} required={actionDialog !== 'approve'} rows={4} className="mt-2 w-full rounded-lg border p-3 font-normal"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={() => setActionDialog(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button disabled={saving || (actionDialog !== 'approve' && actionRemarks.trim().length < 5)} onClick={() => void performAction(actionDialog as 'approve' | 'reject' | 'return' | 'cancel' | 'close')} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Confirm'}</button></div></div></div>}
          </>
        )}
      </main>
    );
  }

  function renderForm() {
    const set = (key: keyof RequisitionInput, value: unknown) => setForm((current) => ({ ...current, [key]: value }));
    const selectedPosition = positions.find((position) => position.id === form.positionId);
    return (
      <form onSubmit={submitForm} className="rounded-xl border bg-white p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold">{record ? 'Edit requisition' : 'Create staffing requisition'}</h2>{record && <button type="button" onClick={() => setShowForm(false)} className="text-sm text-slate-500">Close</button>}</div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-semibold">Department<select value={form.departmentId ?? ''} onChange={(event) => set('departmentId', event.target.value ? Number(event.target.value) : null)} className="mt-2 h-10 w-full rounded-lg border px-3"><option value="">Select department</option>{departments.map((item)=><option key={item.id} value={item.id}>{item.name ?? item.code ?? item.id}</option>)}</select></label>
          <label className="text-sm font-semibold">Academic unit<select value={form.academicUnitId ?? ''} onChange={(event) => set('academicUnitId', event.target.value ? Number(event.target.value) : null)} className="mt-2 h-10 w-full rounded-lg border px-3"><option value="">Select academic unit</option>{academicUnits.map((item)=><option key={item.id} value={item.id}>{item.name ?? item.code ?? item.id}</option>)}</select></label>
          <label className="text-sm font-semibold">Office<select value={form.officeId ?? ''} onChange={(event) => set('officeId', event.target.value ? Number(event.target.value) : null)} className="mt-2 h-10 w-full rounded-lg border px-3"><option value="">Select office</option>{offices.map((item)=><option key={item.id} value={item.id}>{item.name ?? item.code ?? item.id}</option>)}</select></label>
          <label className="text-sm font-semibold">Designation<select required value={form.designationId || ''} onChange={(event) => set('designationId', Number(event.target.value))} className="mt-2 h-10 w-full rounded-lg border px-3"><option value="">Select designation</option>{designations.map((item)=><option key={item.id} value={item.id}>{item.title ?? item.name ?? item.code}</option>)}</select></label>
          <label className="text-sm font-semibold">Position<select value={form.positionId ?? ''} onChange={(event) => set('positionId', event.target.value ? Number(event.target.value) : null)} className="mt-2 h-10 w-full rounded-lg border px-3"><option value="">Select position</option>{positions.map((item)=><option key={item.id} value={item.id}>{item.code ?? item.name ?? item.title ?? item.id}</option>)}</select>{selectedPosition && <p className="mt-1 text-xs font-normal text-slate-500">Available vacancies: {selectedPosition.availableHeadcount ?? '—'} · Authorized {selectedPosition.sanctionedHeadcount ?? '—'}, filled {selectedPosition.filledCount ?? '—'}, reserved {selectedPosition.reservedCount ?? '—'}.</p>}</label>
          <label className="text-sm font-semibold">Grade<select value={form.gradeId ?? ''} onChange={(event) => set('gradeId', event.target.value ? Number(event.target.value) : null)} className="mt-2 h-10 w-full rounded-lg border px-3"><option value="">Select grade</option>{grades.map((item)=><option key={item.id} value={item.id}>{item.name ?? item.code ?? item.id}</option>)}</select></label>
          <label className="text-sm font-semibold">Employment type<select value={form.employmentType} onChange={(event) => set('employmentType', event.target.value)} className="mt-2 h-10 w-full rounded-lg border px-3">{employmentTypes.map((type)=><option key={type}>{type}</option>)}</select></label>
          <label className="text-sm font-semibold">Required positions<input required type="number" min="1" value={form.requestedPositions} onChange={(event) => set('requestedPositions', Number(event.target.value))} className="mt-2 h-10 w-full rounded-lg border px-3"/></label>
          <label className="text-sm font-semibold">Academic rank<input value={form.academicRank ?? ''} onChange={(event) => set('academicRank', event.target.value || null)} className="mt-2 h-10 w-full rounded-lg border px-3"/></label>
          <label className="text-sm font-semibold">Preferred joining date<input type="date" value={form.preferredJoiningDate ?? ''} onChange={(event) => set('preferredJoiningDate', event.target.value || null)} className="mt-2 h-10 w-full rounded-lg border px-3"/></label>
          <label className="text-sm font-semibold">Application closing date<input type="date" value={form.applicationClosingDate ?? ''} onChange={(event) => set('applicationClosingDate', event.target.value || null)} className="mt-2 h-10 w-full rounded-lg border px-3"/></label>
          {['requiredQualification','requiredExperience','requiredSkills','vacancyRequirements','jobResponsibilities','justification','remarks'].map((key) => <label key={key} className="text-sm font-semibold sm:col-span-2 lg:col-span-3">{key.replace(/([A-Z])/g,' $1').replace(/^./,(letter)=>letter.toUpperCase())}<textarea required={key==='justification'} rows={3} value={String(form[key as keyof RequisitionInput] ?? '')} onChange={(event) => set(key as keyof RequisitionInput, event.target.value || null)} className="mt-2 w-full rounded-lg border p-3 font-normal"/></label>)}
        </div>
        <div className="mt-5 flex justify-end"><button disabled={saving} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : record ? 'Save changes' : 'Create draft'}</button></div>
      </form>
    );
  }

  return (
    <main className="space-y-5 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Recruitment</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Staffing requisitions</h1></div><button onClick={() => { setRecord(null); setForm(emptyForm); setShowForm(true); }} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16}/> New requisition</button></header>
      {error && <p role="alert" className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><AlertCircle size={17}/>{error}</p>}
      {notice && <p role="status" className="flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 size={17}/>{notice}</p>}
      {showForm && renderForm()}
      <section className="overflow-hidden rounded-xl border bg-white"><div className="flex flex-wrap gap-3 border-b p-4"><div className="flex flex-1 items-center gap-2 rounded-lg border px-3"><Search size={16}/><input value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Search requisition or justification" className="h-10 w-full text-sm outline-none"/></div><select value={status} onChange={(event)=>setStatus(event.target.value as 'All' | RequisitionStatus)} className="h-10 rounded-lg border px-3 text-sm"><option value="All">All statuses</option>{statuses.slice(1).map((item)=><option key={item} value={item}>{item.replaceAll('_',' ')}</option>)}</select></div>
        {loading ? <div className="grid min-h-40 place-items-center"><LoaderCircle className="animate-spin text-primary"/></div> : <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Requisition</th><th className="px-4 py-3">Designation</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Positions</th><th className="px-4 py-3">Employment</th><th className="px-4 py-3">Status</th><th className="px-5 py-3"/></tr></thead><tbody className="divide-y">{visibleRows.map((row)=><tr key={row.id}><td className="px-5 py-4 font-semibold text-slate-800">{row.requisitionNumber}</td><td className="px-4 py-4">{optionLabel(designations, row.designationId)}</td><td className="px-4 py-4">{optionLabel(departments, row.departmentId)}</td><td className="px-4 py-4">{row.requestedPositions}</td><td className="px-4 py-4">{row.employmentType}</td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(row.status)}`}>{row.status.replaceAll('_',' ')}</span></td><td className="px-5 py-4 text-right"><Link to={`/admin/hrms/recruitment/requisition-details/${row.id}`} className="font-semibold text-primary">Details</Link></td></tr>)}</tbody></table>{visibleRows.length === 0 && <p className="p-10 text-center text-sm text-slate-500">No staffing requisitions found.</p>}</div>}
      </section>
    </main>
  );
}
