import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { listTerms, getCurrentTermProgress } from '@/modules/academic/calendar/api/calendarApi';
import { registrationApi, type AddDropRequest, type Offering, type RegistrationRow, type RuleCheck } from '@/services/registrationService';
import { getApiErrorMessage } from '@/services/apiErrors';

export function StudentRegistrationPanel() {
  const [semesterId, setSemesterId] = useState('');
  const [notice, setNotice] = useState('');
  const [requestType, setRequestType] = useState<'add' | 'drop' | 'withdraw' | 'swap'>('drop');
  const [sectionId, setSectionId] = useState('');
  const [enrollmentId, setEnrollmentId] = useState('');
  const [reason, setReason] = useState('');
  const [selectedRequestId, setSelectedRequestId] = useState<number | null>(null);
  const [clearanceBlock, setClearanceBlock] = useState('');
  const client = useQueryClient();

  const terms = useQuery({ queryKey: ['registration', 'terms'], queryFn: listTerms });
  const current = useQuery({ queryKey: ['registration', 'current-term'], queryFn: getCurrentTermProgress });
  useEffect(() => {
    if (!semesterId) {
      const currentId = current.data?.term.id ?? terms.data?.items.find((term) => term.isCurrent)?.id;
      if (currentId) setSemesterId(String(currentId));
    }
  }, [current.data, semesterId, terms.data]);

  const registrations = useQuery({ queryKey: ['student-registrations', semesterId], queryFn: () => registrationApi.registrations(Number(semesterId)), enabled: Number(semesterId) > 0 });
  const offerings = useQuery({ queryKey: ['student-registration-offerings', semesterId], queryFn: () => registrationApi.offerings(Number(semesterId)), enabled: Number(semesterId) > 0 });
  const requests = useQuery({ queryKey: ['student-add-drop-requests'], queryFn: registrationApi.studentRequests });
  const requestDetail = useQuery({
    queryKey: ['student-add-drop-detail', selectedRequestId],
    queryFn: () => registrationApi.requestDetail(Number(selectedRequestId)),
    enabled: Number(selectedRequestId) > 0,
  });

  const register = useMutation({
    mutationFn: registrationApi.register,
    onSuccess: async (result) => {
      setNotice(result.data.message);
      setClearanceBlock('');
      await Promise.all([client.invalidateQueries({ queryKey: ['student-registrations'] }), client.invalidateQueries({ queryKey: ['student-registration-offerings'] })]);
    },
    onError: (error) => {
      const message = getApiErrorMessage(error, 'Registration could not be completed.');
      setNotice(message);
      setClearanceBlock(/fee|clearance|due|challan/i.test(message) ? message : '');
    },
  });
  const drop = useMutation({
    mutationFn: registrationApi.drop,
    onSuccess: async (result) => { setNotice(result.data.message); await client.invalidateQueries({ queryKey: ['student-registrations'] }); },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Registration could not be dropped.')),
  });
  const createRequest = useMutation({
    mutationFn: registrationApi.createRequest,
    onSuccess: async (result) => {
      setNotice(result.data.message);
      setSelectedRequestId(result.data.data.id);
      setReason('');
      await client.invalidateQueries({ queryKey: ['student-add-drop-requests'] });
    },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Request could not be submitted.')),
  });
  const cancelRequest = useMutation({
    mutationFn: registrationApi.cancelRequest,
    onSuccess: async () => { setNotice('Request cancelled.'); await client.invalidateQueries({ queryKey: ['student-add-drop-requests'] }); },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Request could not be cancelled.')),
  });

  const submitRequest = () => {
    if (!reason.trim()) { setNotice('Enter a reason for the request.'); return; }
    const activeRegistration = (registrations.data?.data.data ?? []).find((row) => row.id === Number(enrollmentId));
    if (['drop', 'withdraw', 'swap'].includes(requestType) && !activeRegistration) { setNotice('Select a current registration.'); return; }
    const targetSectionId = ['drop', 'withdraw'].includes(requestType)
      ? Number(activeRegistration?.sectionId)
      : Number(sectionId);
    if (!targetSectionId) { setNotice('Select a target section.'); return; }
    createRequest.mutate({
      action: requestType.toUpperCase(),
      sectionId: targetSectionId,
      ...(activeRegistration ? { enrollmentId: activeRegistration.id } : {}),
      ...(requestType === 'swap' && activeRegistration ? { swapFromSectionId: Number(activeRegistration.sectionId) } : {}),
      reason: reason.trim(),
    });
  };

  return (
    <section className="space-y-4">
      <div className="rounded-xl border bg-white p-4">
        <label className="text-xs font-semibold text-slate-600">Academic term
          <select aria-label="Academic term" value={semesterId} onChange={(event) => setSemesterId(event.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm">
            <option value="">Select term</option>
            {terms.data?.items.map((term) => <option key={term.id} value={term.id}>{term.name}{term.isCurrent ? ' (Current)' : ''}</option>)}
          </select>
        </label>
      </div>
      {notice && <p role="status" className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm">{notice}</p>}
      {clearanceBlock && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"><b>Registration blocked:</b> {clearanceBlock} <a className="ml-2 font-semibold underline" href="/student/fees">Open Finance</a></div>}
      <div className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">My registrations</h2>
        <RegistrationRows rows={registrations.data?.data.data ?? []} onDrop={(row) => drop.mutate(row.id)} />
      </div>
      <div className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Available offerings</h2>
        {!semesterId ? <p className="mt-3 text-sm text-slate-500">Select an academic term.</p> : offerings.isError
          ? <p role="alert" className="mt-3 text-sm text-rose-700">{getApiErrorMessage(offerings.error, 'Offerings unavailable.')}</p>
          : <OfferingRows offerings={offerings.data?.data.data ?? []} onRegister={(offeringId, sectionId) => register.mutate({ offeringId, sectionId, allowWaitlist: true })} />}
      </div>
      <div className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Add / Drop / Withdraw / Swap requests</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <select aria-label="Request type" value={requestType} onChange={(event) => setRequestType(event.target.value as typeof requestType)} className="h-10 rounded-lg border px-3 text-sm">
            <option value="add">Add course</option><option value="drop">Drop course</option><option value="withdraw">Withdraw</option><option value="swap">Swap</option>
          </select>
          {requestType !== 'add' && <select aria-label="Current registration" value={enrollmentId} onChange={(event) => setEnrollmentId(event.target.value)} className="h-10 rounded-lg border px-3 text-sm"><option value="">Select current registration</option>{(registrations.data?.data.data ?? []).filter((row) => ['REGISTERED', 'WAITLISTED'].includes(String(row.status))).map((row) => <option key={row.id} value={row.id}>{String(row.courseCode ?? row.courseId ?? row.id)} · {String(row.sectionCode ?? row.sectionId ?? '')}</option>)}</select>}
          {['add', 'swap'].includes(requestType) && <select aria-label="Target section" value={sectionId} onChange={(event) => setSectionId(event.target.value)} className="h-10 rounded-lg border px-3 text-sm"><option value="">Select target section</option>{(offerings.data?.data.data ?? []).flatMap((offering) => (offering.sections ?? []).map((section) => <option key={section.id} value={section.id}>{String(offering.courseCode ?? offering.courseId ?? 'Course')} · {String(section.sectionCode ?? section.id)} · {String(section.availableSeats ?? 0)} seats</option>))}</select>}
          <input aria-label="Request reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Reason" className="h-10 rounded-lg border px-3 text-sm" />
          <button type="button" onClick={submitRequest} disabled={createRequest.isPending} className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-white">Submit request</button>
        </div>
        <RequestRows rows={requests.data?.data.data ?? []} onSelect={setSelectedRequestId} onCancel={(id) => cancelRequest.mutate(id)} />
        {selectedRequestId && <RequestRuleDetail data={requestDetail.data?.data.data} loading={requestDetail.isPending} />}
      </div>
    </section>
  );
}

function RegistrationRows({ rows, onDrop }: { rows: RegistrationRow[]; onDrop: (row: RegistrationRow) => void }) {
  if (!rows.length) return <p className="mt-3 text-sm text-slate-500">No registrations returned by the API.</p>;
  return <div className="mt-3 space-y-2">{rows.map((row) => <div key={row.id} className="flex items-center justify-between rounded-lg border p-3 text-sm"><span><b>{String(row.status ?? 'UNKNOWN')}</b> · {String(row.courseCode ?? row.courseId ?? 'Course')} {row.waitlistPosition ? `(position ${String(row.waitlistPosition)})` : ''}</span>{['REGISTERED', 'WAITLISTED'].includes(String(row.status)) && <button type="button" onClick={() => onDrop(row)} className="text-xs font-semibold text-rose-700">Drop</button>}</div>)}</div>;
}
function OfferingRows({ offerings, onRegister }: { offerings: Offering[]; onRegister: (offeringId: number, sectionId: number) => void }) {
  if (!offerings.length) return <p className="mt-3 text-sm text-slate-500">No open offerings returned by the API.</p>;
  return <div className="mt-3 space-y-3">{offerings.map((offering) => <div key={offering.id} className="rounded-lg border p-3"><p className="font-semibold">{String(offering.courseCode ?? offering.courseId ?? 'Course')}</p>{(offering.sections ?? []).map((section) => <div key={section.id} className="mt-2 flex items-center justify-between text-sm"><span>{String(section.sectionCode ?? section.id)} · {String(section.availableSeats ?? 0)} seats left</span><button type="button" onClick={() => onRegister(offering.id, section.id)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white">Register</button></div>)}</div>)}</div>;
}
function RequestRows({ rows, onSelect, onCancel }: { rows: AddDropRequest[]; onSelect: (id: number) => void; onCancel: (id: number) => void }) {
  if (!rows.length) return <p className="mt-3 text-sm text-slate-500">No add/drop requests.</p>;
  return <div className="mt-3 space-y-2">{rows.map((row) => <div key={row.id} className="flex items-center justify-between rounded-lg border p-3 text-sm"><button type="button" onClick={() => onSelect(row.id)} className="text-left"><b className="capitalize">{row.action}</b> · {row.status?.replaceAll('_', ' ')}</button>{row.status === 'pending_advisor' && <button type="button" onClick={() => onCancel(row.id)} className="text-xs font-semibold text-rose-700">Cancel request</button>}</div>)}</div>;
}
function RequestRuleDetail({ data, loading }: { data?: AddDropRequest; loading: boolean }) {
  if (loading) return <p className="mt-3 text-sm text-slate-500">Loading rule checks…</p>;
  const checks = (data?.ruleChecks ?? []) as RuleCheck[];
  return <div className="mt-3 rounded-lg border p-3"><h3 className="text-sm font-semibold">Rule-check detail</h3>{checks.length ? <div className="mt-2 space-y-2">{checks.map((check, index) => <div key={`${check.rule}-${index}`} className="flex gap-2 text-sm"><span className={`mt-0.5 rounded px-2 py-0.5 text-xs font-semibold ${check.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{check.passed ? 'PASS' : 'FAIL'}</span><span><b>{check.rule}</b> · {check.message}</span></div>)}</div> : <p className="mt-2 text-sm text-slate-500">No rule checks returned.</p>}</div>;
}
