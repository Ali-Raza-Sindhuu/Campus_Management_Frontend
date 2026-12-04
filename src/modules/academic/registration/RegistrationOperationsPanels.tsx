import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { apiDataClient } from '@/shared/api/httpClient';
import { apiEndpoints } from '@/shared/api/endpoints';
import { getApiErrorMessage } from '@/services/apiErrors';
import { registrationApi, type AddDropRequest, type RegistrationRow } from '@/services/registrationService';
import { listTerms } from '@/modules/academic/calendar/api/calendarApi';

type Lookup = { id: number; name?: string; label?: string; fullName?: string };
type Envelope<T> = { success: boolean; message: string; data: T; meta?: { total: number } };

export function RegistrationWindowsPanel() {
  const [termId, setTermId] = useState('');
  const [programId, setProgramId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [notice, setNotice] = useState('');
  const [minCredits, setMinCredits] = useState('');
  const [maxCredits, setMaxCredits] = useState('');
  const [opensAt, setOpensAt] = useState('');
  const [closesAt, setClosesAt] = useState('');
  const [addDropClosesAt, setAddDropClosesAt] = useState('');
  const terms = useQuery({ queryKey: ['registration-windows', 'terms'], queryFn: listTerms });
  const batches = useQuery({
    queryKey: ['registration-windows', 'batches'],
    queryFn: () => apiDataClient.get<Envelope<Lookup[]>>(`${apiEndpoints.academic.registration.resource('batches')}/lookup`),
  });
  const programs = useQuery({
    queryKey: ['registration-windows', 'programs'],
    queryFn: () => apiDataClient.get<Envelope<Lookup[]>>(apiEndpoints.academic.structure.programs, { params: { page: 1, pageSize: 100 } }),
  });
  const windows = useQuery({
    queryKey: ['registration-windows', termId, batchId],
    queryFn: () => registrationApi.registrationWindows({ termId: termId ? Number(termId) : undefined, batchId: batchId ? Number(batchId) : undefined, pageSize: 100 }),
  });
  const save = useMutation({
    mutationFn: registrationApi.createRegistrationWindow,
    onSuccess: (result) => { setNotice(result.data.message); void windows.refetch(); },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Registration window could not be saved.')),
  });
  const submit = () => {
    if (!termId || !opensAt || !closesAt || !addDropClosesAt) { setNotice('Term, registration dates and add/drop deadline are required.'); return; }
    save.mutate({
      termId: Number(termId),
      programId: programId ? Number(programId) : null,
      batchId: batchId ? Number(batchId) : null,
      opensAt: new Date(opensAt).toISOString(),
      closesAt: new Date(closesAt).toISOString(),
      addDropClosesAt: new Date(addDropClosesAt).toISOString(),
      minCreditHours: minCredits ? Number(minCredits) : null,
      maxCreditHours: maxCredits ? Number(maxCredits) : null,
      status: 'scheduled',
    });
  };
  return <div className="academic-page-body academic-stack">
    {notice && <p role="status" className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm">{notice}</p>}
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-bold">New registration window</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-semibold">Term<select aria-label="Window term" value={termId} onChange={(e) => setTermId(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"><option value="">Select term</option>{terms.data?.items.map((term) => <option key={term.id} value={term.id}>{term.name}</option>)}</select></label>
        <label className="text-xs font-semibold">Program scope<select aria-label="Window program" value={programId} onChange={(e) => setProgramId(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"><option value="">All programs</option>{(programs.data?.data.data ?? []).map((program) => <option key={program.id} value={program.id}>{program.name ?? program.label ?? program.id}</option>)}</select></label>
        <label className="text-xs font-semibold">Batch scope<select aria-label="Window batch" value={batchId} onChange={(e) => setBatchId(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"><option value="">All batches</option>{(batches.data?.data.data ?? []).map((batch) => <option key={batch.id} value={batch.id}>{batch.name ?? batch.label ?? batch.id}</option>)}</select></label>
        <label className="text-xs font-semibold">Opens<input aria-label="Window opens" type="datetime-local" value={opensAt} onChange={(e) => setOpensAt(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm" /></label>
        <label className="text-xs font-semibold">Closes<input aria-label="Window closes" type="datetime-local" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm" /></label>
        <label className="text-xs font-semibold">Add/drop deadline<input aria-label="Add-drop deadline" type="datetime-local" value={addDropClosesAt} onChange={(e) => setAddDropClosesAt(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm" /></label>
        <label className="text-xs font-semibold">Min credit limit<input aria-label="Minimum credits" type="number" value={minCredits} onChange={(e) => setMinCredits(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm" /></label>
        <label className="text-xs font-semibold">Max credit limit<input aria-label="Maximum credits" type="number" value={maxCredits} onChange={(e) => setMaxCredits(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm" /></label>
        <div className="flex items-end"><button type="button" onClick={submit} disabled={save.isPending} className="h-10 w-full rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white">Create window</button></div>
      </div>
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-bold">Under-loaded students report</h2>
      <UnderLoadedReport />
      <h2 className="mt-6 text-sm font-bold">Windows</h2>
      {windows.isError ? <p role="alert" className="mt-2 text-sm text-rose-700">{getApiErrorMessage(windows.error, 'Windows unavailable.')}</p> : <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Term</th><th>Scope</th><th>Dates</th><th>Credits</th><th>Status</th></tr></thead><tbody>{(windows.data?.data.data ?? []).map((row) => <tr key={row.id}><td className="py-2">{String(row.termId)}</td><td>{row.batchId ? `Batch ${String(row.batchId)}` : row.programId ? `Program ${String(row.programId)}` : 'Institution'}</td><td>{String(row.opensAt)} – {String(row.closesAt)}</td><td>{String(row.effectiveMinCreditHours ?? row.minCreditHours ?? '—')} / {String(row.effectiveMaxCreditHours ?? row.maxCreditHours ?? '—')}</td><td>{String(row.computedState ?? row.status)}</td></tr>)}</tbody></table></div>}
    </section>
  </div>;
}

export function UnderLoadedReport({ termId, batchId }: { termId?: string; batchId?: string }) {
  const [selectedTerm, setSelectedTerm] = useState(termId ?? '');
  const [selectedBatch, setSelectedBatch] = useState(batchId ?? '');
  useEffect(() => { if (termId) setSelectedTerm(termId); }, [termId]);
  useEffect(() => { if (batchId) setSelectedBatch(batchId); }, [batchId]);
  const terms = useQuery({ queryKey: ['underloaded', 'terms'], queryFn: listTerms });
  const batches = useQuery({
    queryKey: ['underloaded', 'batches'],
    queryFn: () => apiDataClient.get<Envelope<Lookup[]>>(`${apiEndpoints.academic.registration.resource('batches')}/lookup`),
  });
  const result = useQuery({
    queryKey: ['underloaded', selectedTerm, selectedBatch],
    queryFn: () => registrationApi.underLoaded(Number(selectedTerm), selectedBatch ? Number(selectedBatch) : undefined),
    enabled: Number(selectedTerm) > 0,
  });
  const exportCsv = () => {
    const rows = result.data?.data.data ?? [];
    const csv = ['studentId,name,currentCredits,minCredits', ...rows.map((row) => [row.studentId, row.fullName ?? row.name ?? '', row.currentCredits, row.minCreditHours].join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'under-loaded-students.csv'; anchor.click(); URL.revokeObjectURL(url);
  };
  return <div className="mt-3"><div className="flex flex-wrap gap-2"><select aria-label="Under-loaded term" value={selectedTerm} onChange={(e) => setSelectedTerm(e.target.value)} className="h-10 rounded-lg border px-3 text-sm"><option value="">Select term</option>{terms.data?.items.map((term) => <option key={term.id} value={term.id}>{term.name}</option>)}</select><select aria-label="Under-loaded batch" value={selectedBatch} onChange={(e) => setSelectedBatch(e.target.value)} className="h-10 rounded-lg border px-3 text-sm"><option value="">All batches</option>{(batches.data?.data.data ?? []).map((batch) => <option key={batch.id} value={batch.id}>{batch.name ?? batch.label ?? batch.id}</option>)}</select><button type="button" onClick={exportCsv} disabled={!result.data} className="h-10 rounded-lg border px-3 text-sm">Export</button></div>{result.isError ? <p role="alert" className="mt-2 text-sm text-rose-700">{getApiErrorMessage(result.error, 'Report unavailable.')}</p> : <div className="mt-3 text-sm">{(result.data?.data.data ?? []).map((row) => <div key={row.id} className="border-b py-2">{String(row.fullName ?? row.name ?? row.studentId)} · {String(row.currentCredits ?? 0)} credits / minimum {String(row.minCreditHours ?? '—')}</div>)}</div>}</div>;
}

export function AddDropOperationsPanel() {
  const [selected, setSelected] = useState<number[]>([]);
  const [decision, setDecision] = useState<'approve' | 'reject'>('approve');
  const [note, setNote] = useState('');
  const [detail, setDetail] = useState<AddDropRequest | null>(null);
  const [notice, setNotice] = useState('');
  const client = useQueryClient();
  const requests = useQuery({ queryKey: ['admin-add-drop-v2'], queryFn: () => registrationApi.adminRequests({ pageSize: 100 }) });
  const bulk = useMutation({
    mutationFn: () => registrationApi.bulkDecide(selected, decision, note),
    onSuccess: async (result) => {
      setNotice(`${result.data.data.filter((item) => item.success).length} of ${selected.length} decisions succeeded`);
      setSelected([]);
      await client.invalidateQueries({ queryKey: ['admin-add-drop-v2'] });
    },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Bulk decision failed.')),
  });
  const toggle = (id: number) => {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 100) {
        setNotice('You can select up to 100 requests for a bulk decision.');
        return current;
      }
      return [...current, id];
    });
  };
  const selectVisible = (checked: boolean) => {
    const visibleIds = (requests.data?.data.data ?? []).map((request) => request.id);
    if (!checked) {
      setSelected((current) => current.filter((id) => !visibleIds.includes(id)));
      return;
    }
    if (visibleIds.length > 100) setNotice('You can select up to 100 requests for a bulk decision.');
    setSelected(visibleIds.slice(0, 100));
  };
  const openDetail = async (id: number) => {
    try { const result = await registrationApi.adminRequestDetail(id); setDetail(result.data.data); setNotice(''); }
    catch (error) { setNotice(getApiErrorMessage(error, 'Request detail unavailable.')); }
  };
  const visibleRequests = requests.data?.data.data ?? [];
  return <div className="academic-page-body academic-stack">
    {notice && <p role="status" className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm">{notice}</p>}
    {selected.length > 100 && <p role="alert" className="text-sm text-rose-700">Bulk decisions are limited to 100 requests.</p>}
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-white p-4"><b className="text-sm">{selected.length} selected</b><select aria-label="Bulk decision" value={decision} onChange={(e) => setDecision(e.target.value as 'approve' | 'reject')} className="h-10 rounded-lg border px-3 text-sm"><option value="approve">Approve</option><option value="reject">Reject</option></select><input aria-label="Bulk decision note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Decision note" className="h-10 min-w-48 rounded-lg border px-3 text-sm" /><button type="button" disabled={!selected.length || selected.length > 100 || bulk.isPending} onClick={() => bulk.mutate()} className="h-10 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white">Apply bulk decision</button></div>
    <div className="grid gap-4 lg:grid-cols-2"><section className="rounded-2xl border bg-white p-5"><h2 className="text-sm font-bold">Request queue</h2><label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" aria-label="Select all visible requests" checked={visibleRequests.length > 0 && visibleRequests.every((row) => selected.includes(row.id))} onChange={(event) => selectVisible(event.target.checked)} />Select all visible requests (maximum 100)</label><div className="mt-3 space-y-2">{visibleRequests.map((row) => <div key={row.id} className="flex items-center gap-2 rounded-lg border p-3 text-sm"><input aria-label={`Select request ${row.id}`} type="checkbox" checked={selected.includes(row.id)} onChange={() => toggle(row.id)} /><button type="button" onClick={() => void openDetail(row.id)} className="flex-1 text-left"><b>{String(row.studentName ?? row.studentId)}</b> · {row.action} · {row.status?.replaceAll('_', ' ')}</button></div>)}</div></section><section className="rounded-2xl border bg-white p-5"><h2 className="text-sm font-bold">Request detail</h2>{detail ? <><p className="mt-2 text-sm"><b>{String(detail.student?.name ?? detail.studentName ?? '')}</b></p><div className="mt-3 space-y-2">{(detail.ruleChecks ?? []).map((check, index) => <div key={`${check.rule}-${index}`} className="rounded-lg border p-2 text-sm"><span className={check.passed ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>{check.passed ? 'PASS' : 'FAIL'}</span> · <b>{check.rule}</b><p>{check.message}</p></div>)}</div></> : <p className="mt-2 text-sm text-slate-500">Select a request to view rule checks.</p>}</section></div>
  </div>;
}

export function AdvisorAssignmentsPanel() {
  const [advisorEmployeeId, setAdvisorEmployeeId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState('');
  const advisors = useQuery({ queryKey: ['advisor', 'lookup'], queryFn: registrationApi.advisorLookup });
  const assignments = useQuery({ queryKey: ['advisor', 'assignments'], queryFn: () => registrationApi.advisorAssignments({ active: 'true' }) });
  const approvalQueue = useQuery({ queryKey: ['advisor', 'approval-queue'], queryFn: () => registrationApi.adminRequests({ pageSize: 100, status: 'pending_advisor' }) });
  const save = useMutation({
    mutationFn: () => {
      const body = {
        advisorEmployeeId: Number(advisorEmployeeId),
        effectiveFrom: effectiveFrom || null,
        effectiveTo: effectiveTo || null,
      };
      return studentId
        ? registrationApi.createAdvisorAssignment({ ...body, studentId: Number(studentId), batchId: null, isActive: true })
        : registrationApi.bulkAdvisorAssignment({ ...body, batchId: Number(batchId) });
    },
    onSuccess: async (result) => { setNotice(result.data.message); await assignments.refetch(); },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Advisor assignment failed.')),
  });
  const submit = () => {
    if (!advisorEmployeeId) { setNotice('Select an advisor.'); return; }
    if (!!studentId === !!batchId) { setNotice('Provide exactly one of student or batch.'); return; }
    save.mutate();
  };
  const deactivate = useMutation({
    mutationFn: registrationApi.deactivateAdvisorAssignment,
    onSuccess: async () => { setNotice('Advisor assignment deactivated.'); await assignments.refetch(); },
  });
  const decide = useMutation({
    mutationFn: ({ id, decision }: { id: number; decision: 'approve' | 'reject' }) => registrationApi.decideRequest(id, decision, note),
    onSuccess: async (result) => { setNotice(result.data.message); await approvalQueue.refetch(); },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Advisor decision failed.')),
  });
  return <div className="academic-page-body academic-stack">{notice && <p role="status" className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm">{notice}</p>}<section className="rounded-2xl border bg-white p-5"><h2 className="text-sm font-bold">Advisor assignment</h2><div className="mt-3 grid gap-3 md:grid-cols-3"><select aria-label="Advisor" value={advisorEmployeeId} onChange={(e) => setAdvisorEmployeeId(e.target.value)} className="h-10 rounded-lg border px-3 text-sm"><option value="">Select advisor</option>{(advisors.data?.data.data ?? []).map((advisor) => <option key={advisor.id} value={advisor.id}>{String(advisor.name ?? advisor.fullName ?? advisor.id)}</option>)}</select><input aria-label="Advisor student ID" type="number" value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="Student ID" className="h-10 rounded-lg border px-3 text-sm" /><input aria-label="Advisor batch ID" type="number" value={batchId} onChange={(e) => setBatchId(e.target.value)} placeholder="Batch ID" className="h-10 rounded-lg border px-3 text-sm" /><input aria-label="Effective from" type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} className="h-10 rounded-lg border px-3 text-sm" /><input aria-label="Effective to" type="date" value={effectiveTo} onChange={(e) => setEffectiveTo(e.target.value)} className="h-10 rounded-lg border px-3 text-sm" /><button type="button" onClick={submit} className="h-10 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white">Assign advisor</button></div></section><section className="rounded-2xl border bg-white p-5"><h2 className="text-sm font-bold">Pending advisor approvals</h2><label className="mt-3 block text-xs font-semibold">Decision note<input aria-label="Advisor decision note" value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm" /></label><div className="mt-3 space-y-2">{(approvalQueue.data?.data.data ?? []).map((row) => <div key={row.id} className="flex items-center justify-between rounded-lg border p-3 text-sm"><span>{String(row.studentName ?? row.studentId)} · {row.action}</span><div className="flex gap-2"><button type="button" onClick={() => decide.mutate({ id: row.id, decision: 'approve' })} className="text-xs font-semibold text-emerald-700">Approve</button><button type="button" onClick={() => decide.mutate({ id: row.id, decision: 'reject' })} className="text-xs font-semibold text-rose-700">Reject</button></div></div>)}</div></section><section className="rounded-2xl border bg-white p-5"><h2 className="text-sm font-bold">Active assignments</h2><div className="mt-3 space-y-2">{(assignments.data?.data.data ?? []).map((row) => <div key={row.id} className="flex justify-between rounded-lg border p-3 text-sm"><span>{String(row.advisor_name ?? row.advisorName)} · {row.student_id ? `Student ${String(row.student_id)}` : `Batch ${String(row.batch_id)}`}</span><button type="button" onClick={() => deactivate.mutate(row.id)} className="text-xs font-semibold text-rose-700">Deactivate</button></div>)}</div></section></div>;
}

export function BatchAdvancePanel() {
  const [batchId, setBatchId] = useState('');
  const [notice, setNotice] = useState('');
  const batches = useQuery({
    queryKey: ['batch-advance', 'batches'],
    queryFn: () => apiDataClient.get<Envelope<Lookup[]>>(`${apiEndpoints.academic.registration.resource('batches')}`),
  });
  const advance = useMutation({
    mutationFn: () => registrationApi.advanceBatch(Number(batchId)),
    onSuccess: (result) => setNotice(result.data.message),
    onError: (error) => setNotice(getApiErrorMessage(error, 'Semester advance failed.')),
  });
  return <div className="academic-page-body"><section className="rounded-2xl border bg-white p-5"><h2 className="text-sm font-bold">Advance batch semester</h2>{notice && <p role="status" className="mt-2 text-sm">{notice}</p>}<div className="mt-3 flex gap-2"><select aria-label="Batch to advance" value={batchId} onChange={(e) => setBatchId(e.target.value)} className="h-10 rounded-lg border px-3 text-sm"><option value="">Select batch</option>{(batches.data?.data.data ?? []).map((batch) => <option key={batch.id} value={batch.id}>{batch.name ?? batch.label ?? batch.id}</option>)}</select><button type="button" disabled={!batchId || advance.isPending} onClick={() => { if (window.confirm('Advance this batch to the next semester?')) advance.mutate(); }} className="h-10 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white">Advance semester</button></div></section></div>;
}
