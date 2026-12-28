import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useRoutes, useSearchParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useApplicantVoucher, usePurchaseOrder, useReceiptPrint, useStudentAccount, useVoucherPrint } from '@/features/finance/queries';
import { AccountStatement, Receipt, TEMPLATES } from '@/features/finance/components/VoucherTemplates';
import { VOUCHER_TEMPLATES } from '@/features/finance/components/FinanceUi';
import { useExamInvigilators, useExamSeats, useExamSessions, useExamSlips, useStudentSlip, useStudentTranscript, useTranscript } from '@/features/exams/queries';
import { examPhotoUrl } from '@/features/exams/api';
import { DoorListDoc, SlipDoc, TranscriptDoc } from '@/features/exams/components/ExamDocuments';
import { documentUrl } from '@/features/applicant/api';
import { EntrySlipDoc } from '@/features/applicant/EntrySlipDoc';
import { useMyApplication } from '@/features/applicant/queries';
import { useLetterPrint } from '@/features/letters/api';
import { plural } from '@/shared/lib/format';
import { useTitle } from '@/features/library/api';
import { useAssets } from '@/features/campus/admin';
import { AssetLabels, LabelSheet } from '@/features/library/LabelSheet';
import { PurchaseOrderDoc } from '@/features/finance/components/PurchaseOrderDoc';
import { LetterDoc } from '@/features/letters/LetterDoc';
import { SiteDoc } from '@/features/settings/SiteDoc';
import { useInstitution } from '@/features/settings/queries';
import { ownPhotoUrl } from '@/features/students/api';
import { useCardPrint } from '@/features/students/queries';
import { IdCardPrint } from '@/features/students/components/IdCardPrint';
import { Button, Skeleton } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import '@/styles/print.css';

/**
 * Print documents (docs/13 §10.0 F20, F23) — outside every portal shell so the page prints clean.
 *   /print/voucher/:voucherNo?template=bank3|bank4|digital|statement|compact[&as=student]
 *   /print/receipt/:paymentId[?as=student] · /print/statement/:studentId · /print/id-card/:studentId (docs/13 ST13)
 *   Exams (docs/13 §9.0): /print/transcript/:id · /print/my-transcript · /print/slip (own) · /print/slips?termId&batchCode · /print/door-list/:sessionId?termId
 *   /print/letter/:id[?as=student] (ST25)
 *   /print/purchase-order/:id (A-615)
 *   /print/library-labels/:titleId[?copy=ID] (LB10) · /print/asset-labels[?filters of the list] (CA10)
 *   /print/entry-slip/:id (applicant's own, AD19) · /print/voucher/:voucherNo?as=applicant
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
    { path: 'transcript/:id', element: <TranscriptPrint /> },
    { path: 'my-transcript', element: <OwnTranscriptPrint /> },
    { path: 'slip', element: <OwnSlipPrint /> },
    { path: 'slips', element: <SlipsPrint /> },
    { path: 'door-list/:sessionId', element: <DoorListPrint /> },
    { path: 'entry-slip/:id', element: <EntrySlipPrint /> },
    { path: 'letter/:id', element: <LetterPrint /> },
    { path: 'asset-labels', element: <AssetLabelsPrint /> },
    { path: 'library-labels/:titleId', element: <LabelsPrint /> },
    { path: 'purchase-order/:id', element: <OrderPrint /> },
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

/** Exam documents: one toolbar, then A4 sheets. */
function ExamSheets({ title, query, children }) {
  useDocumentTitle(title);
  if (query.error) return <Problem message={query.error.status === 401 ? 'Please sign in first, then open the document again.' : query.error.message} />;
  return <><Toolbar><span className="text-sm font-semibold text-ink-900">{title}</span></Toolbar>{query.data ? children : <Skeleton className="mx-auto h-[600px] w-[800px] max-w-full" />}</>;
}
const Sheet = ({ children }) => <div className="sheet sheet-a4-portrait mb-6 break-after-page last:break-after-auto print:mb-0">{children}</div>;

function TranscriptPrint() {
  const query = useTranscript(useParams().id);
  const row = query.data;
  return <ExamSheets title={row ? `Transcript ${row.transcriptNo}` : 'Transcript'} query={query}><Sheet><SiteDoc as={TranscriptDoc} data={row?.snapshot} number={row?.transcriptNo} type={row?.transcriptType} issuedOn={row?.issuedOn} issuedBy={row?.issuedByName} /></Sheet></ExamSheets>;
}
function OwnTranscriptPrint() {
  const query = useStudentTranscript();
  return <ExamSheets title="Unofficial transcript" query={query}><Sheet><SiteDoc as={TranscriptDoc} data={query.data} type="unofficial" /></Sheet></ExamSheets>;
}
function OwnSlipPrint() {
  const query = useStudentSlip();
  return <ExamSheets title="Roll-number slip" query={query}><Sheet><SiteDoc as={SlipDoc} data={query.data} photoUrl={ownPhotoUrl(query.data?.student?.photoVersion)} /></Sheet></ExamSheets>;
}
function SlipsPrint() {
  const [params] = useSearchParams();
  const batchCode = params.get('batchCode') ?? undefined;
  const query = useExamSlips({ termId: params.get('termId'), batchCode });
  return <ExamSheets title={`Roll-number slips${batchCode ? ` · ${batchCode}` : ''}${query.data ? ` · ${query.data.length} students` : ''}`} query={query}>{(query.data ?? []).map((slip) => <Sheet key={slip.student.id}><SiteDoc as={SlipDoc} data={slip} photoUrl={examPhotoUrl(slip.student.id, slip.student.photoVersion)} /></Sheet>)}</ExamSheets>;
}
function DoorListPrint() {
  const { sessionId } = useParams();
  const [params] = useSearchParams();
  const sessions = useExamSessions({ termId: params.get('termId') });
  const seats = useExamSeats(sessionId);
  const duties = useExamInvigilators(sessionId);
  const paper = sessions.data?.sessions.find((row) => String(row.id) === sessionId);
  const query = { error: sessions.error ?? seats.error ?? duties.error, data: paper && seats.data && duties.data };
  const rooms = [...new Set((seats.data ?? []).map((row) => row.roomCode))];
  return <ExamSheets title={paper ? `Door list · ${paper.courseCode} · Sec ${paper.sectionCode}` : 'Door list'} query={query}>{rooms.map((room) => <Sheet key={room}><SiteDoc as={DoorListDoc} paper={paper} room={room} seats={(seats.data ?? []).filter((row) => row.roomCode === room)} staff={(duties.data ?? []).filter((row) => row.roomCode === room)} /></Sheet>)}</ExamSheets>;
}

/** The applicant's own slip (AD19): one sheet for each published test that is still ahead, else the last one. */
function EntrySlipPrint() {
  const query = useMyApplication(useParams().id);
  const app = query.data;
  const waiting = app?.tests.filter((test) => !test.isPublished) ?? [];
  const photo = app?.documents.find((row) => row.code === 'PHOTO' && row.hasFile);
  if (app && !app.tests.length) return <Problem message="Your roll-number slip is not published yet." />;
  return <ExamSheets title="Roll-number slip" query={query}>{(waiting.length ? waiting : app?.tests.slice(0, 1) ?? []).map((test) => <Sheet key={test.rollNo}><SiteDoc as={EntrySlipDoc} app={app} test={test} photoUrl={photo && documentUrl(app.publicId, photo)} /></Sheet>)}</ExamSheets>;
}

/** LB10: 24 labels on one A4 sheet, 3 across. */
function LabelsPrint() {
  const { titleId } = useParams(); const [params] = useSearchParams(); const copy = params.get('copy');
  const query = useTitle(titleId); const copies = (query.data?.copies ?? []).filter((row) => (copy ? String(row.id) === copy : row.status !== 'withdrawn'));
  const pages = Array.from({ length: Math.ceil(copies.length / 24) }, (_, index) => copies.slice(index * 24, index * 24 + 24));
  return <ExamSheets title={query.data ? `Labels, ${plural(copies.length, 'copy', 'copies')}` : 'Labels'} query={query}>{pages.map((rows) => <div key={rows[0].id} className="sheet sheet-labels mb-6 break-after-page last:break-after-auto print:mb-0"><LabelSheet title={query.data} copies={rows} /></div>)}</ExamSheets>;
}

function AssetLabelsPrint() {
  const [params] = useSearchParams(); const query = useAssets(Object.fromEntries(params)); const rows = query.data?.rows ?? [];
  const pages = Array.from({ length: Math.ceil(rows.length / 24) }, (_, index) => rows.slice(index * 24, index * 24 + 24));
  return <ExamSheets title={query.data ? `Labels, ${plural(rows.length, 'item')}` : 'Labels'} query={query}>{pages.map((list) => <div key={list[0].id} className="sheet sheet-labels mb-6 break-after-page last:break-after-auto print:mb-0"><AssetLabels rows={list} /></div>)}</ExamSheets>;
}

function OrderPrint() {
  const query = usePurchaseOrder(useParams().id);
  return <ExamSheets title={query.data ? `Purchase order ${query.data.orderNo}` : 'Purchase order'} query={query}><Sheet><SiteDoc as={PurchaseOrderDoc} order={query.data} /></Sheet></ExamSheets>;
}

function LetterPrint() {
  const { id } = useParams(); const [params] = useSearchParams();
  const query = useLetterPrint(id, params.get('as') === 'student');
  return <ExamSheets title={query.data ? `${query.data.typeName} ${query.data.letterNo}` : 'Letter'} query={query}><Sheet><SiteDoc as={LetterDoc} data={query.data} /></Sheet></ExamSheets>;
}

function CardPrint() {
  const { studentId } = useParams();
  const query = useCardPrint(studentId);
  useDocumentTitle('Student ID card');
  if (query.error) return <Problem message={query.error.status === 401 ? 'Please sign in first, then open the card again.' : query.error.message} />;
  return (
    <>
      <Toolbar><span className="text-sm font-semibold text-ink-900">Student ID card{query.data ? ` · ${query.data.card.cardNo}` : ''}</span><span className="text-[12.5px] text-ink-500">Print at 100% scale on CR-80 card stock</span></Toolbar>
      {query.isLoading || !query.data ? <Skeleton className="mx-auto h-[220px] w-[700px] max-w-full" /> : <SiteCard d={query.data} />}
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
  const scope = params.get('as') === 'student' ? 'student' : params.get('as') === 'applicant' ? 'applicant-portal' : state?.applicationNo ? 'applicant' : 'admin';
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

function SiteCard({ d }) {
  const { data } = useInstitution();
  return <IdCardPrint d={{ ...d, institution: { ...d.institution, documents: data?.documents } }} />;
}
