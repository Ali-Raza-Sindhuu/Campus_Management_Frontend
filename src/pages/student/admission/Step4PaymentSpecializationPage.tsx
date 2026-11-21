import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAdmissionOptions, getApplication, saveApplicationDraft } from '@/services/studentAdmissionService';
import { getApiErrorMessage, isUnauthorizedError } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import type { AdmissionOption, StudentApplication } from '@/types/admission';
import { AdmissionStepCard, AdmissionStepper, admissionFieldStyles } from './AdmissionStepper';

function CreditCardIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="5.5" width="18" height="13" rx="1.8" />
      <path d="M3 9.5h18" />
      <path d="M6.5 14h3" />
    </svg>
  );
}

export function Step4PaymentSpecializationPage({ draftId }: { draftId: number | undefined }) {
  const navigate = useNavigate();
  const [options, setOptions] = useState<AdmissionOption[]>([]);
  const [application, setApplication] = useState<StudentApplication | null>(null);
  const [sessionId, setSessionId] = useState('');
  const [programId, setProgramId] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [formError, setFormError] = useState('');
  const [continuing, setContinuing] = useState(false);
  const [refreshingPayment, setRefreshingPayment] = useState(false);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [paymentPending, setPaymentPending] = useState(false);
  useEffect(() => {
    getAdmissionOptions()
      .then((availableOptions) => {
        setOptions(availableOptions);
        const firstOption = availableOptions[0];
        if (!draftId && firstOption) {
          setSessionId(String(firstOption.id));
          setProgramId(String(firstOption.programs[0]?.id ?? ''));
        }
      })
      .catch((requestError: unknown) => {
        if (isUnauthorizedError(requestError)) navigate(paths.student.login);
        else setLoadError('Admission sessions and programmes could not be loaded.');
      })
      .finally(() => setLoading(false));
    if (draftId) {
      getApplication(draftId).then((savedApplication) => {
        setApplication(savedApplication);
        setPaymentConfirmed(['PAID', 'WAIVED'].includes(savedApplication.paymentStatus));
        setPaymentPending(savedApplication.paymentStatus === 'PENDING_VERIFICATION');
        setSessionId(String(savedApplication.admissionSessionId));
        setProgramId(String(savedApplication.programAdmissionSessionId));
      }).catch((requestError: unknown) => {
        if (isUnauthorizedError(requestError)) navigate(paths.student.login);
        else setLoadError(getApiErrorMessage(requestError, 'The saved application draft could not be loaded.'));
      });
    }
  }, [draftId, navigate]);

  const selectedSession = options.find((option) => String(option.id) === sessionId);
  const selectedProgram = useMemo(
    () => selectedSession?.programs.find((program) => String(program.id) === programId),
    [programId, selectedSession],
  );
  const paymentTiming = selectedProgram?.paymentTiming ?? 'AFTER_SUBMISSION';
  const requiresPaymentBeforeSubmission = paymentTiming === 'BEFORE_SUBMISSION';
  const hasApplicationFee = Number(selectedProgram?.applicationFee ?? 0) > 0;
  const paymentGateRequired = requiresPaymentBeforeSubmission && hasApplicationFee && !paymentConfirmed;

  async function refreshPaymentStatus() {
    if (!draftId) return;
    setRefreshingPayment(true);
    setFormError('');
    try {
      const savedApplication = await getApplication(draftId);
      setApplication(savedApplication);
      setPaymentConfirmed(['PAID', 'WAIVED'].includes(savedApplication.paymentStatus));
      setPaymentPending(savedApplication.paymentStatus === 'PENDING_VERIFICATION');
    } catch (requestError) {
      if (isUnauthorizedError(requestError)) navigate(paths.student.login);
      else setFormError(getApiErrorMessage(requestError, 'Payment status could not be refreshed.'));
    } finally {
      setRefreshingPayment(false);
    }
  }

  async function saveSelection() {
    if (!draftId) {
      setFormError('Save your profile draft (Step 1) before selecting a programme.');
      return false;
    }
    if (!sessionId || !programId) {
      setFormError('Please select an admission session and programme.');
      return false;
    }
    setFormError('');
    try {
      const saved = await saveApplicationDraft({
        id: draftId,
        admissionSessionId: Number(sessionId),
        programAdmissionSessionId: Number(programId),
      });
      setApplication(saved);
      return true;
    } catch (requestError) {
      if (isUnauthorizedError(requestError)) {
        navigate(paths.student.login);
        return false;
      }
      setFormError(getApiErrorMessage(requestError, 'Your selection could not be saved.'));
      return false;
    }
  }

  async function handleContinue() {
    setContinuing(true);
    const ok = await saveSelection();
    setContinuing(false);
    if (ok) navigate(paths.student.applicationStep(5, draftId));
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 px-6 py-10 text-center text-sm text-slate-500">
        Loading admission sessions…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="mx-auto max-w-5xl px-6 pt-8 sm:px-10">
        <h1 className="text-3xl font-bold text-slate-900">Admission Portal</h1>
        <p className="mt-1 text-sm text-slate-500">Complete your application step by step</p>
        <div className="mt-6">
          <AdmissionStepper currentStep={4} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-16 pt-8 sm:px-10">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-slate-900">Programme & Fee</h2>
          <p className="mt-1 text-sm text-slate-500">Choose your programme and follow its configured fee-payment step</p>
        </div>

        {(loadError || formError) && (
          <div role="alert" className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {loadError || formError}
          </div>
        )}
        {!options.length && !loadError ? (
          <AdmissionStepCard icon={<CreditCardIcon />} title="No sessions available" description="">
            <p className="text-sm text-slate-600">No admission session is currently accepting applications.</p>
          </AdmissionStepCard>
        ) : (
          <div className="space-y-6">
            <AdmissionStepCard icon={<CreditCardIcon />} title="Programme Selection" description="Select the admission session and your specialization">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={admissionFieldStyles.label}>
                    Admission Session <span className="text-primary">*</span>
                  </label>
                  <select
                    className={admissionFieldStyles.select}
                    value={sessionId}
                    disabled={Boolean(draftId) || application?.paymentStatus === 'PAID'}
                    onChange={(e) => {
                      setSessionId(e.target.value);
                      setProgramId('');
                    }}
                  >
                    {options.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={admissionFieldStyles.label}>
                    Programme / Specialization <span className="text-primary">*</span>
                  </label>
                  <select className={admissionFieldStyles.select} value={programId} disabled={Boolean(draftId) || application?.paymentStatus === 'PAID'} onChange={(e) => setProgramId(e.target.value)}>
                    {selectedSession?.programs.map((program) => (
                      <option key={program.id} value={program.id}>
                        {program.program?.name ?? program.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {draftId && (
                <p className="mt-3 text-xs text-slate-500">
                  The programme and session are fixed when the application draft is created. Start a new draft in Step 1 to choose a different option.
                </p>
              )}

              {selectedProgram && (
                <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-4 text-sm text-slate-700">
                  Admission processing fee:{' '}
                  <span className="font-semibold text-slate-900">{selectedProgram.currency ?? ''} {selectedProgram.applicationFee}</span>
                  <p className="mt-1 text-xs text-slate-500">
                    This is the admission processing fee only, not semester tuition.
                  </p>
                  {selectedProgram.eligibilityDescription && (
                    <p className="mt-3">{selectedProgram.eligibilityDescription}</p>
                  )}
                  {selectedProgram.minimumPercentage != null && (
                    <p className="mt-1 text-xs text-slate-600">
                      Minimum percentage: {selectedProgram.minimumPercentage}%
                    </p>
                  )}
                  {selectedProgram.requiredQualifications?.length ? (
                    <p className="mt-1 text-xs text-slate-600">
                      Required academic records: {selectedProgram.requiredQualifications.join(', ')}
                    </p>
                  ) : (
                    <p role="status" className="mt-3 text-xs text-amber-800">
                      Academic requirements have not been configured for this programme and session.
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-600">
                    Payment timing: {paymentTiming === 'BEFORE_SUBMISSION' ? 'Before submission' : 'After submission'}
                  </p>
                </div>
              )}

              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => void saveSelection()}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50"
                >
                  Confirm selection
                </button>
                <button
                  type="button"
                  onClick={() => void (async () => {
                    if (!selectedProgram) return;
                    const allowed = await saveSelection();
                    if (allowed && draftId && requiresPaymentBeforeSubmission) {
                      navigate(paths.student.checkout(draftId));
                    }
                  })()}
                  disabled={!selectedProgram || continuing || paymentConfirmed || paymentPending || !requiresPaymentBeforeSubmission || !hasApplicationFee}
                  className="ml-3 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {paymentConfirmed ? 'Payment confirmed' : paymentPending ? 'Payment verification pending' : !hasApplicationFee ? 'No processing fee' : requiresPaymentBeforeSubmission ? 'Open checkout' : 'Payment after submission'}
                </button>
              </div>
            </AdmissionStepCard>

            <AdmissionStepCard
              icon={<CreditCardIcon />}
              title={requiresPaymentBeforeSubmission ? 'Admission fee payment' : 'Admission fee after submission'}
              description={
                application?.voucher
                  ? `Voucher ${application.voucher.voucherNumber} · Amount ${application.voucher.currency ?? ''} ${application.voucher.amount}`
                  : requiresPaymentBeforeSubmission
                    ? 'Submit your bank receipt and wait for payment approval before continuing.'
                    : 'A fee voucher and payment action will appear after you submit the application.'
              }
            >
              {paymentConfirmed ? (
                <p role="status" className="text-sm text-success">Payment status: {application?.paymentStatus}.</p>
              ) : paymentPending ? (
                <div className="space-y-3">
                  <p role="status" className="text-sm text-amber-800">Payment evidence is awaiting administrator review. You can continue the admission process after the payment is approved.</p>
                  <button type="button" onClick={() => void refreshPaymentStatus()} disabled={refreshingPayment} className="rounded-md border border-amber-700 px-3 py-2 text-sm font-medium text-amber-900 disabled:opacity-60">
                    {refreshingPayment ? 'Checking…' : 'Check payment review status'}
                  </button>
                </div>
              ) : application ? (
                <p className="text-sm text-slate-600">
                  Payment status: <span className="font-medium text-slate-900">{application.paymentStatus}</span>.
                  {requiresPaymentBeforeSubmission
                    ? ' Submit a bank transfer receipt for administrator verification before continuing.'
                    : ' A payment voucher will be available after you submit your application.'}
                </p>
              ) : (
                <p className="text-sm text-slate-500">Your admission processing fee and payment instructions are provided by the backend.</p>
              )}
            </AdmissionStepCard>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={() => navigate(paths.student.applicationStep(3, draftId))}
            className="rounded-md border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => void handleContinue()}
            disabled={continuing || paymentGateRequired}
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-70"
          >
            {continuing ? 'Saving…' : paymentGateRequired ? (paymentPending ? 'Waiting for payment review' : 'Confirm payment to continue') : 'Save & Continue'}
          </button>
        </div>
      </main>
    </div>
  );
}
