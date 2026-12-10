import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  getAdmissionBankInstructions,
  getApplication,
  simulateAdmissionCardPayment,
  submitBankPaymentEvidence,
} from '@/services/studentAdmissionService';
import type { AdmissionBankSettings } from '@/admin/admissions/services/adminAdmissionService';
import type { StudentApplication } from '@/types/admission';
import { getApiErrorMessage, isUnauthorizedError } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import { admissionFieldStyles } from './AdmissionStepper';
import { FileUpload } from '@/components/ui/file-upload';

function getPaymentReturnPath(application: StudentApplication) {
  return application.programAdmissionSession?.paymentTiming === 'BEFORE_SUBMISSION'
    ? paths.student.applicationStep(4, application.id)
    : paths.student.applicationDetails(application.id);
}

export function AdmissionBankPaymentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const draftId = Number(searchParams.get('draftId'));
  const [application, setApplication] = useState<StudentApplication>();
  const [bank, setBank] = useState<AdmissionBankSettings>();
  const [file, setFile] = useState<File>();
  const [reference, setReference] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [demoPaying, setDemoPaying] = useState(false);
  const [bankError, setBankError] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!Number.isSafeInteger(draftId) || draftId <= 0) {
      navigate(paths.student.applications, { replace: true });
      return;
    }
    let active = true;
    const bankInstructionsRequest = getAdmissionBankInstructions()
      .then((bankInstructions) => ({ bankInstructions }))
      .catch((bankRequestError: unknown) => ({ bankRequestError }));
    Promise.all([getApplication(draftId), bankInstructionsRequest])
      .then(([savedApplication, bankResult]) => {
        if (!active) return;
        if (['PAID', 'WAIVED', 'PENDING_VERIFICATION'].includes(savedApplication.paymentStatus)) {
          navigate(getPaymentReturnPath(savedApplication), { replace: true });
          return;
        }
        setApplication(savedApplication);
        if ('bankInstructions' in bankResult) setBank(bankResult.bankInstructions);
        else setBankError(getApiErrorMessage(bankResult.bankRequestError, 'Bank payment instructions have not been configured.'));
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        if (isUnauthorizedError(requestError)) navigate(paths.student.login, { replace: true });
        else setError(getApiErrorMessage(requestError, 'Payment details could not be loaded.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [draftId, navigate]);

  async function submitEvidence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || demoPaying) return;
    if (!application) {
      setError('Application details are unavailable. Reload the page and try again.');
      return;
    }
    if (!file || reference.trim().length < 4) {
      setError('Upload your bank receipt and enter a valid transaction reference.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await submitBankPaymentEvidence(draftId, file, reference.trim());
      navigate(getPaymentReturnPath(application), { replace: true });
    } catch (requestError) {
      if (isUnauthorizedError(requestError)) navigate(paths.student.login, { replace: true });
      else setError(getApiErrorMessage(requestError, 'Payment evidence could not be submitted.'));
    } finally {
      setSaving(false);
    }
  }

  async function submitDemoPayment() {
    if (!application || saving || demoPaying) return;
    setDemoPaying(true);
    setError('');
    try {
      await simulateAdmissionCardPayment(application.id);
      navigate(getPaymentReturnPath(application), { replace: true });
    } catch (requestError) {
      if (isUnauthorizedError(requestError)) navigate(paths.student.login, { replace: true });
      else setError(getApiErrorMessage(requestError, 'The demo payment could not be completed.'));
    } finally {
      setDemoPaying(false);
    }
  }

  const applicationFee = Number(application?.voucher?.amount ?? application?.programAdmissionSession?.applicationFee ?? 0);
  const paymentTiming = application?.programAdmissionSession?.paymentTiming ?? 'AFTER_SUBMISSION';
  const canUseDemoPayment = Boolean(
    import.meta.env.DEV &&
    application &&
    applicationFee > 0 &&
    application.paymentStatus === 'UNPAID' &&
    ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'NEEDS_CORRECTION'].includes(application.applicationStatus) &&
    (paymentTiming === 'BEFORE_SUBMISSION'
      ? application.applicationStatus === 'DRAFT' || application.applicationStatus === 'NEEDS_CORRECTION'
      : ['SUBMITTED', 'UNDER_REVIEW'].includes(application.applicationStatus)),
  );

  if (loading) return <div className="p-8 text-center text-sm text-slate-600">Loading payment instructions…</div>;
  if (error && !application) return <div role="alert" className="m-6 rounded-md bg-red-50 p-4 text-sm text-red-800">{error}</div>;

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <header>
        <p className="text-sm text-slate-500">Admission application payment</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">Pay the admission fee</h1>
        <p className="mt-2 text-sm text-slate-600">
          {import.meta.env.DEV
            ? 'Submit the presentation-only demo card payment for administrator approval, or submit a bank-transfer receipt. Demo card payments transfer no funds.'
            : 'Use the displayed bank details and submit your receipt for administrator review. Payment remains pending until an administrator approves it. Never transfer real funds to bank details marked as test or dummy.'}
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900">{application?.programAdmissionSession?.program?.name ?? application?.admissionSession?.name ?? 'Admission application'}</h2>
        <p className="mt-2 text-sm text-slate-700">
          Voucher: {application?.voucher?.voucherNumber ?? 'Not issued'} · Amount: {application?.voucher?.currency ?? 'PKR'} {application?.voucher?.amount ?? application?.programAdmissionSession?.applicationFee ?? '—'}
        </p>
        {bank && (
          <>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-slate-500">Bank</dt><dd className="font-medium">{bank.bankName || 'Not configured'}</dd></div>
              <div><dt className="text-slate-500">Account title</dt><dd className="font-medium">{bank.accountTitle || 'Not configured'}</dd></div>
              <div><dt className="text-slate-500">Account number</dt><dd className="font-medium">{bank.accountNumber || 'Not configured'}</dd></div>
              <div><dt className="text-slate-500">IBAN</dt><dd className="font-medium">{bank.iban || 'Not provided'}</dd></div>
            </dl>
            {bank.instructions && <p className="mt-4 whitespace-pre-wrap border-t border-slate-100 pt-4 text-sm text-slate-600">{bank.instructions}</p>}
          </>
        )}
      </section>

      {canUseDemoPayment && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-800">Development test only</span>
              <h2 className="mt-3 text-lg font-semibold text-slate-900">Demo card payment</h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
                This presentation checkout transfers no money. Submitting it creates a pending payment linked to this voucher; an administrator must approve it before admission review continues.
              </p>
            </div>
            <div className="w-full max-w-sm rounded-2xl bg-slate-900 p-5 text-white shadow-lg sm:ml-auto">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">Sample card · no real charge</p>
              <p className="mt-5 font-mono text-lg tracking-[0.16em]">4242 4242 4242 4242</p>
              <div className="mt-4 flex justify-between text-xs text-white/75">
                <span>DEMO APPLICANT</span>
                <span>12/34 · CVC 123</span>
              </div>
            </div>
          </div>
          {bankError && <p role="status" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Bank transfer is unavailable: {bankError} The demo card option is still available.</p>}
          <button
            type="button"
            onClick={() => void submitDemoPayment()}
            disabled={demoPaying || saving}
            className="mt-5 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {demoPaying ? 'Submitting demo payment…' : 'Submit demo card for approval'}
          </button>
        </section>
      )}

      <form onSubmit={submitEvidence} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div>
          <h2 className="font-semibold text-slate-900">Bank transfer receipt</h2>
          <p className="mt-1 text-sm text-slate-500">This option stays pending until an administrator verifies the receipt.</p>
        </div>
        <label className="block">
          <span className={admissionFieldStyles.label}>
          Bank transaction reference *
          </span>
          <input required minLength={4} maxLength={120} value={reference} onChange={(event) => setReference(event.target.value)} className={admissionFieldStyles.control} />
        </label>
        <label className="block">
          <span className={admissionFieldStyles.label}>
          Payment receipt (PDF, JPEG, or PNG) *
          </span>
          <FileUpload ariaLabel="Payment receipt" title="Upload payment receipt" description="PDF, JPEG or PNG" accept=".pdf,.jpg,.jpeg,.png" required selectedFiles={file ? [file] : []} onFilesAccepted={(files) => setFile(files[0])} />
        </label>
        {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => navigate(paths.student.applicationStep(4, draftId))} className="rounded-md border border-slate-300 px-4 py-2 text-sm">Back</button>
          <button type="submit" disabled={saving || demoPaying || !bank?.bankName || !application?.voucher} className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60">
            {saving ? 'Submitting receipt…' : 'Submit payment receipt'}
          </button>
        </div>
        {(!bank?.bankName || !application?.voucher) && (
          <p role="status" className="text-sm text-amber-800">{!application?.voucher ? 'A payment voucher is not configured. Contact the admissions office.' : bankError || 'Bank payment instructions have not been configured. Contact the admissions office before making a transfer.'}</p>
        )}
      </form>
    </main>
  );
}
