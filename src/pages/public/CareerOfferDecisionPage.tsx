import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiDataClient } from '@/services/apiClient';

type ApiEnvelope<T> = { success: boolean; message: string; data: T };

export function CareerOfferDecisionPage() {
  const { token = '' } = useParams();
  const [decision, setDecision] = useState<'ACCEPT' | 'DECLINE'>('ACCEPT');
  const [remarks, setRemarks] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [complete, setComplete] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    setComplete('');
    try {
      const response = await apiDataClient.post<ApiEnvelope<{ status: string }>>(
        `/public/hr/recruitment/offers/${encodeURIComponent(token)}/decision`,
        { decision, remarks: remarks.trim() || undefined },
      );
      if (!response.data.success) throw new Error(response.data.message);
      setComplete(decision === 'ACCEPT'
        ? 'Your acceptance has been recorded. The university HR team will contact you about the next onboarding steps.'
        : 'Your decision to decline this offer has been recorded.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your response could not be recorded. Please contact the university.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="public-container min-h-[65vh] py-16">
      <section className="mx-auto max-w-2xl rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-9">
        <p className="text-sm font-semibold text-primary">University Careers</p>
        <h1 className="mt-2 text-2xl font-semibold text-ink">Job offer decision</h1>
        <p className="mt-3 text-sm leading-6 text-ink-muted">Use this secure link to respond to the job offer sent to you. This link can be used only once.</p>
        {complete ? <div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900"><p className="font-semibold">Response recorded</p><p className="mt-1">{complete}</p></div> : <form onSubmit={submit} className="mt-6 space-y-5">
          <label className="block text-sm font-medium text-ink">Your decision<select value={decision} onChange={(event) => setDecision(event.target.value as typeof decision)} className="mt-2 h-11 w-full rounded-lg border border-line bg-white px-3"><option value="ACCEPT">Accept the offer</option><option value="DECLINE">Decline the offer</option></select></label>
          <label className="block text-sm font-medium text-ink">{decision === 'DECLINE' ? 'Reason for declining' : 'Message to HR (optional)'}<textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} required={decision === 'DECLINE'} minLength={decision === 'DECLINE' ? 3 : undefined} maxLength={1000} rows={4} className="mt-2 w-full rounded-lg border border-line p-3" /></label>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={pending || !token} className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60">{pending ? 'Recording response…' : 'Submit decision'}</button>
        </form>}
        <p className="mt-6 text-xs leading-5 text-ink-muted">If this link has expired or you have already responded, please contact the university recruitment office. <Link to="/careers" className="font-medium text-primary underline">View current vacancies</Link></p>
      </section>
    </main>
  );
}
