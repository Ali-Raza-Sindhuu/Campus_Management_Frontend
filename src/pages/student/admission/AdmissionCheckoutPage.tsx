import type { FormEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getApplication, simulateAdmissionCardPayment } from '@/services/studentAdmissionService';
import type { AdmissionBankSettings } from '@/admin/admissions/services/adminAdmissionService';
import { getApiErrorMessage, isUnauthorizedError } from '@/services/apiErrors';
import { paths } from '@/routes/paths';

const inputClass = 'h-11 w-full rounded-md border border-slate-300 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-line focus:ring-2 focus:ring-[#635bff]/20';
const labelClass = 'mb-1.5 block text-xs font-medium text-slate-700';

const PAYMENT_FORM_ID = 'admission-payment-form';

type TestCard = { brand: 'visa' | 'mastercard' | 'amex'; label: string; number: string; expiry: string; cvv: string; name: string };

const TEST_CARDS: TestCard[] = [
  { brand: 'visa', label: 'Visa •••• 4242', number: '4242424242424242', expiry: '12/34', cvv: '123', name: 'Ali Raza' },
  { brand: 'mastercard', label: 'Mastercard •••• 4444', number: '5555555555554444', expiry: '11/33', cvv: '456', name: 'Ali Raza' },
  { brand: 'amex', label: 'Amex •••• 0005', number: '378282246310005', expiry: '10/32', cvv: '1234', name: 'Ali Raza' },
];

// Card brand marks (stylized, not literal brand assets)
function VisaMark() {
  return (
    <svg viewBox="0 0 38 24" className="h-5 w-auto shrink-0" aria-label="Visa">
      <rect width="38" height="24" rx="4" fill="#ffffff" stroke="#e2e8f0" />
      <text x="19" y="16" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="700" fontSize="10" fill="#1A1F71">VISA</text>
    </svg>
  );
}
function MastercardMark() {
  return (
    <svg viewBox="0 0 38 24" className="h-5 w-auto shrink-0" aria-label="Mastercard">
      <rect width="38" height="24" rx="4" fill="#ffffff" stroke="#e2e8f0" />
      <circle cx="16" cy="12" r="6.5" fill="#EB001B" />
      <circle cx="22" cy="12" r="6.5" fill="#F79E1B" fillOpacity="0.9" />
    </svg>
  );
}
function AmexMark() {
  return (
    <svg viewBox="0 0 38 24" className="h-5 w-auto shrink-0" aria-label="American Express">
      <rect width="38" height="24" rx="4" fill="#2E77BC" />
      <text x="19" y="15.5" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="7" fill="#ffffff">AMEX</text>
    </svg>
  );
}
function UnionPayMark() {
  return (
    <svg viewBox="0 0 38 24" className="h-5 w-auto shrink-0" aria-label="UnionPay">
      <rect width="38" height="24" rx="4" fill="#ffffff" stroke="#e2e8f0" />
      <rect x="2" y="2" width="11" height="20" rx="1.5" fill="#E21836" />
      <rect x="13" y="2" width="12" height="20" fill="#00447C" />
      <rect x="25" y="2" width="11" height="20" rx="1.5" fill="#007B84" />
    </svg>
  );
}
function brandMark(brand: TestCard['brand']) {
  if (brand === 'visa') return <VisaMark />;
  if (brand === 'mastercard') return <MastercardMark />;
  return <AmexMark />;
}

export function AdmissionCheckoutPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const draftId = Number(searchParams.get('draftId'));
  const [applicationName, setApplicationName] = useState('Admission application');
  const [amount, setAmount] = useState('0.00');
  const [currency, setCurrency] = useState('USD');
  const [applicationStatus, setApplicationStatus] = useState('');
  const [cardholder, setCardholder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [paymentPending] = useState(false);
  const [bankLoadError] = useState('');
  const [bankSettings] = useState<AdmissionBankSettings | undefined>(undefined);

  useEffect(() => {
    if (!draftId) return;
    getApplication(draftId).then((application) => {
      const program = application.programAdmissionSession;
      setApplicationName(program?.program?.name ?? application.admissionSession?.name ?? 'Admission application');
      setApplicationStatus(application.applicationStatus);
      if (program?.applicationFee != null) setAmount(String(program.applicationFee));
      if (program?.currency) setCurrency(String(program.currency));
      setEmail(application.student?.email ?? String(application.applicantProfile?.email ?? ''));
    }).catch((requestError: unknown) => {
      if (isUnauthorizedError(requestError)) navigate(paths.student.login);
      else setLoadError(getApiErrorMessage(requestError, 'Checkout details could not be loaded.'));
    });
  }, [draftId, navigate]);

  const formattedCardNumber = useMemo(() => cardNumber.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim(), [cardNumber]);

  function fillTestCard(card: TestCard) {
    setCardholder(card.name);
    setCardNumber(card.number);
    setExpiry(card.expiry);
    setCvv(card.cvv);
    if (!email.trim()) setEmail('usama@gmail.com');
    setError('');
  }

  async function confirmPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const digits = cardNumber.replace(/\s/g, '');
    const isDummyCard = TEST_CARDS.some((card) => card.number === digits && card.expiry === expiry && card.cvv === cvv);
    if (!cardholder.trim() || !isDummyCard || !email.trim()) {
      setError('Use one of the dummy cards shown above. Real card payments are not available in this simulated checkout.');
      return;
    }
    setError('');
    setProcessing(true);
    try {
      await simulateAdmissionCardPayment(draftId, { cardNumber: digits, expiry, cvv, cardholder: cardholder.trim() });
      navigate(
        applicationStatus === 'DRAFT'
          ? paths.student.applicationStep(4, draftId)
          : paths.student.applicationDetails(draftId),
        { replace: true },
      );
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The simulated payment could not be recorded.'));
    } finally {
      setProcessing(false);
    }
  }

  if (!Number.isInteger(draftId) || draftId <= 0) { navigate(paths.student.applications, { replace: true }); return null; }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50 text-slate-900">
      <header className="shrink-0 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">N</div>
            <span className="text-sm font-semibold tracking-tight">NorthBridge University</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">Demo checkout · no funds transferred</div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center gap-6 overflow-hidden px-5 sm:px-8">
        <div className="grid w-full grid-cols-[320px_1fr] items-start gap-6">
          {/* LEFT: total due, order summary, and the proceed button live together */}
          <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Total due</p>
                <p className="mt-1 text-xl font-bold tracking-tight text-slate-900">{currency} {Number(amount).toFixed(2)}</p>
              </div>
              <div className="rounded-full bg-primary-soft px-2.5 py-1 text-[10px] font-semibold text-primary">Demo</div>
            </div>

            <div className="my-4 border-t border-slate-200" />

            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Order summary</p>
            <div className="mt-3 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">{applicationName}</p>
                <p className="mt-1 text-xs text-slate-500">Admission processing fee</p>
              </div>
              <p className="text-sm font-semibold">{currency} {Number(amount).toFixed(2)}</p>
            </div>

            <div className="my-4 border-t border-slate-200" />

            {(error || loadError) && <div role="alert" className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error || loadError}</div>}

            <button
              type="submit"
              form={PAYMENT_FORM_ID}
              disabled={processing || Boolean(loadError)}
              className="flex h-11 w-full items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {processing ? 'Confirming…' : `Pay Now ${currency} ${Number(amount).toFixed(2)}`}
            </button>
            <p className="mt-2 text-center text-[11px] text-slate-500">Only the listed dummy cards are accepted. No funds are transferred.</p>
          </aside>

          {/* RIGHT: card details only — the submit button lives on the left, wired via form id */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h1 className="mb-4 text-lg font-semibold tracking-tight">Pay admission fee</h1>
            <p className="mb-4 rounded-md bg-primary-soft p-3 text-xs text-primary">This is a simulated checkout for the admission processing fee. Use one of the listed dummy cards; no funds are transferred and this is not tuition.</p>

            <div className="mb-4">
              <p className={labelClass}>Quick fill with a dummy card</p>
              <div className="grid grid-cols-3 gap-2">
                {TEST_CARDS.map((card) => (
                  <button
                    key={card.brand}
                    type="button"
                    onClick={() => fillTestCard(card)}
                    className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 text-left text-xs font-medium text-slate-700 transition hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
                  >
                    {brandMark(card.brand)}
                    <span className="truncate">{card.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <form id={PAYMENT_FORM_ID} onSubmit={confirmPayment} className="space-y-4">
              <div>
                <label className={labelClass}>Email</label>
                <input className={inputClass} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" required />
              </div>

              <div>
                <label className={labelClass}>Card number</label>
                <div className="relative">
                  <input aria-label="Card number" className={`${inputClass} pr-32`} value={formattedCardNumber} onChange={(event) => setCardNumber(event.target.value.replace(/\D/g, '').slice(0, 16))} inputMode="numeric" autoComplete="cc-number" placeholder="1234 1234 1234 1234" required />
                  <div className="pointer-events-none absolute right-2.5 top-1/2 flex -translate-y-1/2 gap-1">
                    <VisaMark /><MastercardMark /><AmexMark /><UnionPayMark />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Expiry</label>
                  <input className={inputClass} value={expiry} onChange={(event) => setExpiry(event.target.value.replace(/[^\d/]/g, '').slice(0, 5))} inputMode="numeric" autoComplete="cc-exp" placeholder="MM / YY" required />
                </div>
                <div>
                  <label className={labelClass}>CVC</label>
                  <input aria-label="Security code" className={inputClass} value={cvv} onChange={(event) => setCvv(event.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="cc-csc" placeholder="CVC" required />
                </div>
                <div>
                  <label className={labelClass}>Name on card</label>
                  <input className={inputClass} value={cardholder} onChange={(event) => setCardholder(event.target.value)} autoComplete="cc-name" placeholder="Full name" required />
                </div>
              </div>
            </form>
            <div className="my-5 border-t border-slate-200" />
            <div className="hidden"><h2>Payment checkout</h2>
            {bankLoadError ? <div role="alert" className="mb-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">{bankLoadError}</div> : bankSettings && <div className="mb-3 rounded-md bg-slate-50 p-3 text-xs text-slate-700"><p><strong>Bank:</strong> {bankSettings.bankName}</p><p><strong>Account title:</strong> {bankSettings.accountTitle}</p><p><strong>Account number:</strong> {bankSettings.accountNumber}</p>{bankSettings.iban && <p><strong>IBAN:</strong> {bankSettings.iban}</p>}<p className="mt-2">{bankSettings.instructions}</p><p className="mt-2">Use the voucher amount above. Uploading evidence leaves payment pending until an administrator verifies it.</p></div>}
            <div>
              <button type="submit" disabled={processing || paymentPending || Boolean(loadError || bankLoadError) || !bankSettings} className="h-10 rounded-md border border-slate-300 px-4 text-sm font-semibold text-slate-800 disabled:opacity-60">{paymentPending ? 'Awaiting verification' : processing ? 'Submitting…' : 'Submit bank evidence'}</button>
            </div></div>
          </div>
        </div>
      </main>
    </div>
  );
}
