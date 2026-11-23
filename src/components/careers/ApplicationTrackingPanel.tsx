import { useState } from 'react';
import type { FormEvent } from 'react';
import { apiDataClient } from '@/services/apiClient';

type ApiEnvelope<T> = { success: boolean; message: string; data: T };
type ApplicationStatus = {
  applicationNumber: string;
  requisitionNumber: string | null;
  status: string;
  updatedAt: string;
};

export function ApplicationTrackingPanel() {
  const [trackingToken, setTrackingToken] = useState('');
  const [reason, setReason] = useState('');
  const [application, setApplication] = useState<ApplicationStatus | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const canWithdraw = application && ['APPLIED', 'ELIGIBLE', 'SHORTLISTED', 'INTERVIEWING'].includes(application.status);

  async function track(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    setNotice('');
    try {
      const response = await apiDataClient.post<ApiEnvelope<ApplicationStatus>>(
        '/public/hr/recruitment/applications/status',
        { trackingToken: trackingToken.trim() },
      );
      if (!response.data.success) throw new Error(response.data.message);
      setApplication(response.data.data);
    } catch (requestError) {
      setApplication(null);
      setError(requestError instanceof Error ? requestError.message : 'Application status could not be retrieved.');
    } finally {
      setPending(false);
    }
  }

  async function withdraw() {
    setPending(true);
    setError('');
    setNotice('');
    try {
      const response = await apiDataClient.post<ApiEnvelope<{ applicationNumber: string; status: string }>>(
        '/public/hr/recruitment/applications/withdraw',
        { trackingToken: trackingToken.trim(), reason: reason.trim() },
      );
      if (!response.data.success) throw new Error(response.data.message);
      setApplication((current) => current ? { ...current, status: response.data.data.status, updatedAt: new Date().toISOString() } : current);
      setNotice('Your withdrawal has been recorded.');
      setReason('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Application could not be withdrawn.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section id="application-tracking" aria-labelledby="application-tracking-heading" className="bg-white">
      <div className="public-container py-14 md:py-16">
        <div className="mx-auto max-w-3xl rounded-2xl border border-line bg-portal-paper p-6 sm:p-8">
          <h2 id="application-tracking-heading" className="text-2xl font-semibold text-ink">Track your application</h2>
          <p className="mt-2 text-sm leading-6 text-ink-muted">Enter the private tracking token shown after you applied. Keep this token confidential; it grants access to your application status.</p>
          <form onSubmit={track} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <label className="sr-only" htmlFor="application-tracking-token">Application tracking token</label>
            <input id="application-tracking-token" type="password" autoComplete="off" required minLength={32} maxLength={128} value={trackingToken} onChange={(event) => setTrackingToken(event.target.value)} className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-white px-3 text-sm" placeholder="Paste your tracking token" />
            <button type="submit" disabled={pending} className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? 'Checking…' : 'Check status'}</button>
          </form>
          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {notice && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
          {application && <div className="mt-5 rounded-xl border border-line bg-white p-4">
            <div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs text-ink-muted">Application</p><p className="font-semibold text-ink">{application.applicationNumber}</p>{application.requisitionNumber && <p className="mt-1 text-xs text-ink-muted">Requisition {application.requisitionNumber}</p>}</div><div><p className="text-xs text-ink-muted">Current status</p><p className="mt-1 font-semibold text-primary">{application.status.replaceAll('_', ' ')}</p></div></div>
            {canWithdraw && <div className="mt-4 border-t border-line pt-4"><label className="block text-sm font-medium text-ink">Withdraw application (optional)<textarea value={reason} onChange={(event) => setReason(event.target.value)} minLength={5} maxLength={1000} rows={3} className="mt-2 w-full rounded-lg border border-line p-3 text-sm" placeholder="Provide a reason to withdraw" /></label><button type="button" disabled={pending || reason.trim().length < 5} onClick={() => void withdraw()} className="mt-3 rounded-full border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50">{pending ? 'Submitting…' : 'Withdraw application'}</button></div>}
          </div>}
        </div>
      </div>
    </section>
  );
}
