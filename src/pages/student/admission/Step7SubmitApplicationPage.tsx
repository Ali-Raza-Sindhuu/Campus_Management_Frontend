import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getApplication, submitApplication as submitApplicationRequest } from '@/services/studentAdmissionService';
import { getApiErrorMessage, isUnauthorizedError } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import type { StudentApplication } from '@/types/admission';
import { AdmissionStepCard, AdmissionStepper } from './AdmissionStepper';

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 12 20 4l-6 16-3-7-7-3Z" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-12 w-12 text-success" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M8 12.3 10.8 15 16 9" />
    </svg>
  );
}

function SummaryRow({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div className="flex items-center justify-between py-2 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-900">{value || value === 0 ? value : '—'}</span>
    </div>
  );
}

export function Step7SubmitApplicationPage({ draftId }: { draftId: number | undefined }) {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<StudentApplication | null>(null);
  const [error, setError] = useState('');
  const [loadingDraft, setLoadingDraft] = useState(Boolean(draftId));
  const [draftLoadFailed, setDraftLoadFailed] = useState(false);
  const feeAmount = Number(submitted?.voucher?.amount ?? submitted?.programAdmissionSession?.applicationFee ?? 0);
  const paymentRequired = feeAmount > 0;
  const canPayNow = Boolean(
    submitted &&
    paymentRequired &&
    submitted.paymentStatus === 'UNPAID' &&
    submitted.voucher?.status === 'UNPAID',
  );

  useEffect(() => {
    if (!draftId) return;
    let active = true;
    getApplication(draftId)
      .then((application) => {
        if (active && !['DRAFT', 'NEEDS_CORRECTION'].includes(application.applicationStatus)) {
          setSubmitted(application);
        }
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        if (isUnauthorizedError(requestError)) navigate(paths.student.login);
        else {
          setDraftLoadFailed(true);
          setError(getApiErrorMessage(requestError, 'The saved application status could not be checked.'));
        }
      })
      .finally(() => {
        if (active) setLoadingDraft(false);
      });
    return () => { active = false; };
  }, [draftId, navigate]);

  async function handleSubmit() {
    if (!draftId) {
      setError('No saved application draft found. Please complete Step 1 first.');
      return;
    }
    // Guard against double-submission from a double click or a stale
    // re-render — once `submitting` or `submitted` is set, the button is
    // disabled and this function short-circuits.
    if (submitting || loadingDraft || draftLoadFailed || submitted) return;

    setSubmitting(true);
    setError('');
    try {
      const result = await submitApplicationRequest(draftId);
      setSubmitted(result);
    } catch (requestError) {
      if (isUnauthorizedError(requestError)) {
        navigate(paths.student.login);
        return;
      }
      setError(getApiErrorMessage(requestError, 'Your application could not be submitted. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="mx-auto max-w-5xl px-6 pt-8 sm:px-10">
          <h1 className="text-3xl font-bold text-slate-900">Admission Portal</h1>
          <p className="mt-1 text-sm text-slate-500">Complete your application step by step</p>
          <div className="mt-6">
            <AdmissionStepper currentStep={7} />
          </div>
        </header>

        <main className="mx-auto max-w-2xl px-6 pb-16 pt-10 sm:px-10">
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="flex justify-center">
              <CheckCircleIcon />
            </div>
            <h2 className="mt-4 text-2xl font-semibold text-slate-900">Application Submitted</h2>
            <p className="mt-1 text-sm text-slate-500">Thank you — your application has been received.</p>

            <div className="mt-6 divide-y divide-slate-100 rounded-md bg-slate-50 px-4 text-left">
              <SummaryRow label="Application number" value={submitted.applicationNumber ?? 'Reference pending'} />
              <SummaryRow
                label="Submission date"
                value={submitted.submittedAt ? new Date(submitted.submittedAt).toLocaleDateString() : 'Pending confirmation'}
              />
              <SummaryRow label="Application status" value={submitted.applicationStatus} />
              <SummaryRow label="Payment status" value={submitted.paymentStatus} />
              {submitted.voucher && (
                <SummaryRow label="Fee voucher" value={`${submitted.voucher.voucherNumber} · ${submitted.voucher.currency ?? ''} ${submitted.voucher.amount}`} />
              )}
            </div>

            {canPayNow && (
              <section className="mt-6 rounded-2xl border border-primary/20 bg-primary-soft/50 p-5 text-left">
                <h3 className="font-semibold text-slate-900">Admission fee payment is next</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Pay the {submitted.voucher?.currency ?? 'PKR'} {submitted.voucher?.amount} admission fee before
                  application review proceeds. {import.meta.env.DEV
                    ? 'The development demo payment is accepted automatically; bank-transfer receipts still require administrator review.'
                    : 'Bank-transfer receipts require administrator review.'}
                </p>
                <Link
                  to={paths.student.checkout(submitted.id)}
                  className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover sm:w-auto"
                >
                  Pay admission fee
                </Link>
              </section>
            )}

            {submitted.paymentStatus === 'PENDING_VERIFICATION' && (
              <p role="status" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left text-sm text-amber-900">
                Your payment receipt is awaiting administrator verification. Track your application for updates.
              </p>
            )}

            <section className="mt-6 rounded-2xl border border-slate-200 p-5 text-left">
              <h3 className="font-semibold text-slate-900">Next steps</h3>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-600">
                <li>Keep your application number for reference.</li>
                {canPayNow && <li>Submit the admission fee receipt and wait for administrator verification.</li>}
                {submitted.paymentStatus === 'PENDING_VERIFICATION' && <li>Wait for payment verification before admission review proceeds.</li>}
                <li>Use the tracking page to follow payment, document, and admission decisions.</li>
              </ol>
            </section>

            <Link
              to={paths.student.applicationDetails(submitted.id)}
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover"
            >
              Track your application
            </Link>
            <Link
              to={paths.student.applications}
              className="mt-3 inline-flex w-full items-center justify-center rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Back to my applications
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="mx-auto max-w-5xl px-6 pt-8 sm:px-10">
        <h1 className="text-3xl font-bold text-slate-900">Admission Portal</h1>
        <p className="mt-1 text-sm text-slate-500">Complete your application step by step</p>
        <div className="mt-6">
          <AdmissionStepper currentStep={7} />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 pb-16 pt-8 sm:px-10">
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-semibold text-slate-900">Submit Application</h2>
          <p className="mt-1 text-sm text-slate-500">This is your final step — review carefully before submitting</p>
        </div>

        {error && (
          <div role="alert" className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {!draftId && (
          <div role="alert" className="mb-5 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            No saved application draft found. Please complete Step 1 first.
          </div>
        )}

        <AdmissionStepCard icon={<SendIcon />} title="Final Confirmation" description="">
          <p className="text-sm text-slate-600">
            Once submitted, you will not be able to edit your application. Make sure every step — profile, photo &
            signature, academic details, programme selection, and documents — is complete and accurate.
          </p>
          <p className="mt-3 text-sm text-slate-600">
            If anything needs changing, use <span className="font-medium text-slate-800">Previous</span> or go back
            to the relevant step from the Review page before continuing.
          </p>

          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting || loadingDraft || draftLoadFailed || !draftId}
            className="mt-6 w-full rounded-full bg-primary px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loadingDraft ? 'Checking application…' : submitting ? 'Submitting…' : 'Submit Application'}
          </button>
        </AdmissionStepCard>

        <div className="mt-6 flex justify-start border-t border-slate-200 pt-6">
          <button
            type="button"
            onClick={() => navigate(paths.student.applicationStep(6, draftId))}
            disabled={submitting}
            className="rounded-md border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Previous
          </button>
        </div>
      </main>
    </div>
  );
}
