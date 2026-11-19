import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAdmissionOptions, getApplication, saveApplicationDraft } from '@/services/studentAdmissionService';
import { getApiErrorMessage, isUnauthorizedError } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import type { AdmissionOption, StudentApplication } from '@/types/admission';
import { AdmissionStepCard, AdmissionStepper } from './AdmissionStepper';

/**
 * This step reuses the real session/program/payment logic that already
 * service rather than inventing new calls. Two things worth flagging:
 *   - "applicationFee" on a program option is the admission PROCESSING fee,
 *     not semester tuition — this step only ever displays that value from
 *     the backend, it is never hardcoded.
 *   - Only the listed dummy cards use the development-only payment simulator;
 *     it records PAID on the backend without transferring funds.
 */

function CreditCardIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="5.5" width="18" height="13" rx="1.8" />
      <path d="M3 9.5h18" />
      <path d="M6.5 14h3" />
    </svg>
  );
}

const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30';
const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';
const selectClass = inputClass;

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
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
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
        setPaymentConfirmed(savedApplication.paymentStatus === 'PAID');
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
  const paymentGateRequired = requiresPaymentBeforeSubmission && !paymentConfirmed;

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
          <h2 className="text-2xl font-semibold text-slate-900">Payment & Specialization</h2>
          <p className="mt-1 text-sm text-slate-500">Choose your programme and settle the admission processing fee</p>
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
                  <label className={labelClass}>
                    Admission Session <span className="text-primary">*</span>
                  </label>
                  <select
                    className={selectClass}
                    value={sessionId}
                    disabled={application?.paymentStatus === 'PAID'}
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
                  <label className={labelClass}>
                    Programme / Specialization <span className="text-primary">*</span>
                  </label>
                  <select className={selectClass} value={programId} disabled={application?.paymentStatus === 'PAID'} onChange={(e) => setProgramId(e.target.value)}>
                    {selectedSession?.programs.map((program) => (
                      <option key={program.id} value={program.id}>
                        {program.program?.name ?? program.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedProgram && (
                <div className="mt-5 rounded-md bg-slate-50 px-4 py-3 text-sm text-slate-700">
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
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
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
                  disabled={!selectedProgram || continuing || application?.paymentStatus === 'PAID' || !requiresPaymentBeforeSubmission}
                  className="ml-3 rounded-md bg-primary-hover px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {paymentConfirmed ? 'Payment confirmed' : requiresPaymentBeforeSubmission ? 'Open checkout' : 'Payment after submission'}
                </button>
              </div>
            </AdmissionStepCard>

            <AdmissionStepCard
              icon={<CreditCardIcon />}
              title="Payment"
              description={
                application?.voucher
                  ? `Voucher ${application.voucher.voucherNumber} · Amount ${application.voucher.currency ?? ''} ${application.voucher.amount}`
                  : 'A fee voucher is generated after the application is submitted.'
              }
            >
              {paymentConfirmed ? (
                <p role="status" className="text-sm text-success">The simulated card payment is PAID. No funds were transferred.</p>
              ) : application ? (
                <p className="text-sm text-slate-600">
                  Payment status: <span className="font-medium text-slate-900">{application.paymentStatus}</span>.
                  Use one of the listed dummy cards to simulate payment; no real funds are transferred.
                </p>
              ) : (
                <p className="text-sm text-slate-500">Use a listed dummy card for a no-funds payment simulation.</p>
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
            {continuing ? 'Saving…' : paymentGateRequired ? (requiresPaymentBeforeSubmission ? 'Confirm payment to continue' : 'Continue') : 'Save & Continue'}
          </button>
        </div>
      </main>
    </div>
  );
}
