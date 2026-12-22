import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useRoutes, useSearchParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useApplicantVoucher, useReceiptPrint, useStudentAccount, useVoucherPrint } from '@/features/finance/queries';
import { AccountStatement, Receipt, TEMPLATES } from '@/features/finance/components/VoucherTemplates';
import { VOUCHER_TEMPLATES } from '@/features/finance/components/FinanceUi';
import { useCardPrint } from '@/features/students/queries';
import { IdCardPrint } from '@/features/students/components/IdCardPrint';
import { Button, Skeleton } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import '@/styles/print.css';

/**
 * Print documents (docs/13 §10.0 F20, F23) — outside every portal shell so the page prints clean.
 *   /print/voucher/:voucherNo?template=bank3|bank4|digital|statement|compact[&as=student]
 *   /print/receipt/:paymentId[?as=student] · /print/statement/:studentId · /print/id-card/:studentId (docs/13 ST13)
 * Applicants arrive from the tracker with { applicationNo, cnic } in router state (never in the URL).
 */
export default function PrintPortal() {
  useEffect(() => { // documents always print light, whatever the portal theme
    const root = document.documentElement;
    const dark = root.classList.contains('dark');
    root.classList.remove('dark');
    return () => { if (dark) root.classList.add('dark'); };
  }, []);
  const element = useRoutes([
    { path: 'voucher/:voucherNo', element: <VoucherPrint /> },
    { path: 'receipt/:paymentId', element: <ReceiptPrint /> },
    { path: 'statement/:studentId', element: <StatementPrint /> },
    { path: 'id-card/:studentId', element: <CardPrint /> },
    { path: '*', element: <Problem message="Unknown document." /> },
  ]);
  return <div className="print-doc min-h-screen bg-ink-100 pb-10 print:bg-white print:pb-0">{element}</div>;
}

function Toolbar({ children }) {
  return (
    <div className="no-print sticky top-0 z-10 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 bg-white px-6 py-3">
      <div className="flex flex-wrap items-center gap-2">{children}</div>
      <Button onClick={() => window.print()}><Printer className="size-4" />Print</Button>
    </div>
  );
}

function CardPrint() {
  const { studentId } = useParams();
  const query = useCardPrint(studentId);
  useDocumentTitle('Student ID card');
  if (query.error) return <Problem message={query.error.status === 401 ? 'Please sign in first, then open the card again.' : query.error.message} />;
  return (
    <>
      <Toolbar><span className="text-sm font-semibold text-ink-900">Student ID card{query.data ? ` · ${query.data.card.cardNo}` : ''}</span><span className="text-[12.5px] text-ink-500">Print at 100% scale on CR-80 card stock</span></Toolbar>
      {query.isLoading || !query.data ? <Skeleton className="mx-auto h-[220px] w-[700px] max-w-full" /> : <IdCardPrint d={query.data} />}
    </>
  );
}

const Problem = ({ message }) => (
  <div className="mx-auto max-w-md pt-24 text-center">
    <p className="text-lg font-semibold text-ink-900">This document cannot be shown</p>
    <p className="mt-2 text-sm text-ink-600">{message}</p>
    <Link to="/" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">Go to the website</Link>
  </div>
);

function VoucherPrint() {
  const { voucherNo } = useParams();
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const scope = params.get('as') === 'student' ? 'student' : state?.applicationNo ? 'applicant' : 'admin';
  const staff = useVoucherPrint(voucherNo, scope);
  const applicant = useApplicantVoucher();
  const [requested, setRequested] = useState(false);
  useEffect(() => {
    if (scope === 'applicant' && !requested) { setRequested(true); applicant.mutate({ applicationNo: state.applicationNo, cnic: state.cnic, voucherNo }); }
  }, [scope, requested]); // eslint-disable-line react-hooks/exhaustive-deps
  const query = scope === 'applicant' ? { data: applicant.data, error: applicant.error, isLoading: !applicant.data && !applicant.error } : staff;
  const template = params.get('template') ?? query.data?.template ?? 'bank3';
  const Template = TEMPLATES[template] ?? TEMPLATES.bank3;
  useDocumentTitle(`Voucher ${voucherNo}`);
  if (query.error) return <Problem message={query.error.status === 401 ? 'Please sign in first, then open the voucher again.' : query.error.message} />;
  return (
    <>
      <Toolbar>
        <span className="mr-2 text-sm font-semibold text-ink-900">Voucher {voucherNo}</span>
        <label className="text-[13px] text-ink-600" htmlFor="template">Template</label>
        <select id="template" className="h-9 rounded-lg border border-ink-300 bg-white px-2 text-[13px]" value={template} onChange={(event) => setParams((current) => { const next = new URLSearchParams(current); next.set('template', event.target.value); return next; }, { replace: true, state })}>
          {VOUCHER_TEMPLATES.map((row) => <option key={row.value} value={row.value}>{row.label}</option>)}
        </select>
        {query.data && ['paid', 'void', 'cancelled'].includes(query.data.voucher.status) && <span className="rounded-full bg-warning-50 px-2.5 py-1 text-[12px] font-medium text-warning-700">This voucher is {query.data.voucher.status} — for record only</span>}
      </Toolbar>
      {query.isLoading || !query.data ? <Skeleton className="mx-auto h-[600px] w-[900px] max-w-full" /> : <Template d={query.data} />}
    </>
  );
}

function ReceiptPrint() {
  const { paymentId } = useParams();
  const [params] = useSearchParams();
  const receipt = useReceiptPrint(paymentId, params.get('as') === 'student' ? 'student' : 'admin');
  useDocumentTitle(receipt.data ? `Receipt ${receipt.data.payment.receiptNo}` : 'Receipt');
  if (receipt.error) return <Problem message={receipt.error.message} />;
  return <><Toolbar><span className="text-sm font-semibold text-ink-900">Payment receipt</span></Toolbar>{receipt.data ? <Receipt data={receipt.data} /> : <Skeleton className="mx-auto h-96 w-[560px]" />}</>;
}

function StatementPrint() {
  const { studentId } = useParams();
  const account = useStudentAccount(studentId);
  useDocumentTitle('Statement of account');
  if (account.error) return <Problem message={account.error.message} />;
  return <><Toolbar><span className="text-sm font-semibold text-ink-900">Statement of account</span></Toolbar>{account.data ? <AccountStatement data={account.data} /> : <Skeleton className="mx-auto h-[600px] w-[800px]" />}</>;
}
