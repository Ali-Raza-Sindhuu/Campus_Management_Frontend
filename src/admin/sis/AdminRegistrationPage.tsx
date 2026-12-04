import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import { listTerms, getCurrentTermProgress } from '@/modules/academic/calendar/api/calendarApi';
import { registrationApi, type Offering, type RegistrationRow } from '@/services/registrationService';
import { getApiErrorMessage } from '@/services/apiErrors';

type ListEnvelope<T> = { success: boolean; message: string; data: T[]; meta?: { total: number } };
type Reference = { id: number; name?: string; code?: string; title?: string; fullName?: string; studentNumber?: string };

export function AdminRegistrationPage() {
  const [semesterId, setSemesterId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [notice, setNotice] = useState('');
  const client = useQueryClient();
  const terms = useQuery({ queryKey: ['registration', 'admin-terms'], queryFn: listTerms });
  const current = useQuery({ queryKey: ['registration', 'admin-current-term'], queryFn: getCurrentTermProgress });
  useEffect(() => {
    if (!semesterId) {
      const id = current.data?.term.id ?? terms.data?.items.find((term) => term.isCurrent)?.id;
      if (id) setSemesterId(String(id));
    }
  }, [current.data, semesterId, terms.data]);

  const students = useQuery({ queryKey: ['registration', 'students'], queryFn: () => apiDataClient.get<ListEnvelope<Reference>>(apiEndpoints.academic.registration.students, { params: { page: 1, pageSize: 100, q: '' } }) });
  const offerings = useQuery({ queryKey: ['admin-registration-offerings', semesterId], queryFn: () => registrationApi.adminOfferings(Number(semesterId)), enabled: Number(semesterId) > 0 });
  const registrations = useQuery({ queryKey: ['admin-registrations', studentId], queryFn: () => registrationApi.adminRegistrations(Number(studentId)), enabled: Number(studentId) > 0 });
  const register = useMutation({
    mutationFn: (values: { offeringId: number; sectionId: number }) => registrationApi.adminRegister({ studentUserId: Number(studentId), ...values, allowWaitlist: true }),
    onSuccess: async (result) => {
      setNotice(result.data.message);
      await Promise.all([client.invalidateQueries({ queryKey: ['admin-registrations', studentId] }), client.invalidateQueries({ queryKey: ['admin-registration-offerings', semesterId] })]);
    },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Registration failed.')),
  });
  const promote = useMutation({
    mutationFn: registrationApi.promotion,
    onSuccess: async (result) => { setNotice(result.data.message); await client.invalidateQueries({ queryKey: ['admin-registrations', studentId] }); },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Waitlist promotion failed.')),
  });

  return (
    <main className="space-y-5 p-6 lg:p-8">
      <header><p className="text-xs font-semibold uppercase tracking-wide text-primary">Student information system</p><h1 className="text-2xl font-bold">Registration</h1><p className="text-sm text-slate-500">Live term, student, offerings and waitlist records.</p></header>
      {notice && <p role="status" className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm">{notice}</p>}
      <div className="grid gap-3 rounded-xl border bg-white p-5 md:grid-cols-2">
        <label className="text-xs font-semibold text-slate-600">Semester
          <select aria-label="Semester" value={semesterId} onChange={(event) => setSemesterId(event.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm">
            <option value="">Select a semester</option>{terms.data?.items.map((term) => <option key={term.id} value={term.id}>{term.name}{term.isCurrent ? ' (Current)' : ''}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">Student
          <select aria-label="Student" value={studentId} onChange={(event) => setStudentId(event.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3 text-sm">
            <option value="">Select a student</option>{students.data?.data.data.map((row) => <option key={row.id} value={row.id}>{row.fullName ?? row.name ?? row.studentNumber ?? row.id}</option>)}
          </select>
        </label>
      </div>
      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Current registrations</h2>
        {registrations.isError ? <p role="alert" className="mt-3 text-sm text-rose-700">{getApiErrorMessage(registrations.error, 'Registrations unavailable.')}</p>
          : !studentId ? <p className="mt-3 text-sm text-slate-500">Select a student to load registrations.</p>
            : <RegistrationRows rows={registrations.data?.data.data ?? []} onPromote={(row) => promote.mutate(row.id)} promoting={promote.isPending} />}
      </section>
      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Open offerings</h2>
        {offerings.isError ? <p role="alert" className="mt-3 text-sm text-rose-700">{getApiErrorMessage(offerings.error, 'Offerings unavailable.')}</p>
          : !semesterId ? <p className="mt-3 text-sm text-slate-500">Select a semester to load offerings.</p>
            : <Offerings rows={offerings.data?.data.data ?? []} onRegister={(offeringId, sectionId) => register.mutate({ offeringId, sectionId })} disabled={!studentId || register.isPending} />}
      </section>
    </main>
  );
}

function RegistrationRows({ rows, onPromote, promoting }: { rows: RegistrationRow[]; onPromote: (row: RegistrationRow) => void; promoting: boolean }) {
  if (!rows.length) return <p className="mt-3 text-sm text-slate-500">No registrations returned by the API.</p>;
  return <div className="mt-3 space-y-2">{rows.map((row) => <div key={row.id} className="flex items-center justify-between rounded-lg border p-3 text-sm"><span><b>{String(row.status ?? 'UNKNOWN')}</b> · {String(row.courseCode ?? row.courseId ?? 'Course')}{row.waitlistPosition ? ` · Position ${String(row.waitlistPosition)}` : ''}</span>{String(row.status) === 'WAITLISTED' && <button type="button" disabled={promoting} onClick={() => onPromote(row)} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Promote</button>}</div>)}</div>;
}
function Offerings({ rows, onRegister, disabled }: { rows: Offering[]; onRegister: (offeringId: number, sectionId: number) => void; disabled: boolean }) {
  if (!rows.length) return <p className="mt-3 text-sm text-slate-500">No open offerings returned by the API.</p>;
  return <div className="mt-3 space-y-3">{rows.map((row) => <div key={row.id} className="rounded-lg border p-3"><p className="font-semibold">{String(row.courseCode ?? row.courseId ?? 'Course')}</p>{(row.sections ?? []).map((section) => <div key={section.id} className="mt-2 flex justify-between text-sm"><span>{String(section.sectionCode ?? section.id)} · {String(section.availableSeats ?? 0)} seats</span><button type="button" disabled={disabled} onClick={() => onRegister(row.id, section.id)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">Register</button></div>)}</div>)}</div>;
}
