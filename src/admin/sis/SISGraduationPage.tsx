import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { ApiError } from '@/shared/api/errors';
import { approveGraduation } from '@/modules/academic/calendar/api/convocationApi';
import { ConvocationAdminPage } from '@/modules/academic/calendar/pages/ConvocationAdminPage';

type GraduationTab = 'graduation' | 'convocation';

function messageFor(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission to approve graduation.';
  if (error instanceof ApiError) return error.apiMessage;
  return error instanceof Error ? error.message : 'The request could not be completed.';
}

function GraduationProcessing() {
  const [studentId, setStudentId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const approvalMutation = useMutation({
    mutationFn: approveGraduation,
    onSuccess: (application) => {
      setError('');
      setNotice(`Graduation processed. Application status: ${String(application.status ?? 'updated')}. The backend issues the degree certificate during approval.`);
    },
    onError: (cause: unknown) => { setNotice(''); setError(messageFor(cause)); },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = Number(studentId);
    if (!Number.isSafeInteger(id) || id < 1) {
      setError('Enter a valid student user ID.');
      return;
    }
    setNotice('');
    setError('');
    approvalMutation.mutate(id);
  }

  return <section className="space-y-4 rounded-xl border bg-white p-5">
    <h2 className="text-lg font-semibold">Graduation application approval</h2>
    <p className="text-sm text-slate-600">The connected approval endpoint checks fee clearance, student status, and that the application is CLEARED; it issues the degree certificate as part of approval.</p>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
    <form className="flex flex-wrap items-end gap-3" onSubmit={submit}>
      <label className="w-full max-w-sm text-sm">Student user ID<Input required type="number" min={1} step={1} value={studentId} onChange={(event) => setStudentId(event.target.value)} /></label>
      <Button type="submit" disabled={approvalMutation.isPending}>{approvalMutation.isPending ? 'Processing…' : 'Approve and issue degree'}</Button>
    </form>
    <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <h3 className="font-semibold">Backend gaps</h3>
      <p>The backend currently has no admin endpoint to list graduation applications or view/manage their clearance state.</p>
      <p>There is no certificate retrieval/list endpoint; approval creates the certificate, but this screen cannot show its serial or download it.</p>
      <p>Those missing controls are intentionally not simulated.</p>
    </div>
  </section>;
}

export function SISGraduationPage() {
  const [tab, setTab] = useState<GraduationTab>('graduation');
  return <main className="space-y-5">
    <PageHeader title="Graduation & Convocation" subtitle="Process connected degree approvals and manage convocation invitations and attendance." />
    <div role="tablist" aria-label="Graduation and convocation sections" className="flex gap-2 border-b pb-2">
      <button role="tab" aria-selected={tab === 'graduation'} type="button" className={`rounded-lg px-3 py-2 text-sm ${tab === 'graduation' ? 'bg-slate-900 text-white' : 'border'}`} onClick={() => setTab('graduation')}>Graduation</button>
      <button role="tab" aria-selected={tab === 'convocation'} type="button" className={`rounded-lg px-3 py-2 text-sm ${tab === 'convocation' ? 'bg-slate-900 text-white' : 'border'}`} onClick={() => setTab('convocation')}>Convocation events</button>
    </div>
    {tab === 'graduation' ? <GraduationProcessing /> : <ConvocationAdminPage />}
  </main>;
}
