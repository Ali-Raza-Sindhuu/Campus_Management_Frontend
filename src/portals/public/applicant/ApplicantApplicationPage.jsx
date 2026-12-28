import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CalendarDays, FileText, MapPin, Printer, Upload, Video } from 'lucide-react';
import { answerOffer, documentUrl, resubmitApplication, sendComplaint, uploadDocument, withdrawApplication } from '@/features/applicant/api';
import { useApplicationMutation, useMyApplication } from '@/features/applicant/queries';
import { ApplicationComplaints } from '@/features/admissions/components/ApplicationComplaints';
import { ApplicationTimeline, applicationStatusLabel } from '@/features/admissions/components/ApplicationTimeline';
import { ChallanList } from '@/features/admissions/components/ChallanList';
import { StageTracker, admissionStages } from '@/features/admissions/components/StageTracker';
import { QUALIFICATION_LEVELS } from '@/features/admissions/schemas';
import { Button, EmptyState, ErrorState, Skeleton, StatusBadge, Tabs, usePrompt } from '@/shared/ui';
import { Section } from '@/shared/ui/public';
import { cn } from '@/shared/lib/cn';
import { daysUntil, formatDate, formatDateTime, formatMoney, humanize, plural } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AccountHead } from './ApplicantShell';
import { nextWords } from './next';

const voucherLink = (voucherNo) => `/print/voucher/${voucherNo}?as=applicant`;
const slipLink = (id) => `/print/entry-slip/${id}`;
const Block = ({ title, children, className }) => <section className={className}><h2 className="mb-4 text-[22px] font-medium text-ink-950">{title}</h2>{children}</section>;

/** The page opens on the part that belongs to the step. */
const firstTab = (app) => (app.documents.some((row) => row.canUpload && row.isMandatory && (!row.hasFile || row.status === 'rejected')) ? 'documents' : app.next.key.startsWith('pay_') ? 'fees' : app.tests.length || app.merit.length ? 'results' : 'documents');

/** `/apply/applications/:id` — docs/12, rules AD16–AD20. */
export default function ApplicantApplicationPage() {
  const { id } = useParams();
  const query = useMyApplication(id);
  const [picked, setTab] = useState(null);
  const opened = useRef(null); // the first tab is chosen once; an upload must not move the page
  const [ask, dialog] = usePrompt();
  const complaint = useApplicationMutation((body) => sendComplaint({ id, ...body }));
  const withdraw = useApplicationMutation(withdrawApplication);
  useDocumentTitle(query.data?.applicationNo ?? 'Application');
  if (query.isPending) return <Section><Skeleton className="h-96 rounded-md" /></Section>;
  if (query.isError) {
    return (
      <Section>
        {query.error.status === 404 || query.error.status === 422
          ? <EmptyState title="Application not found" action={<Button asChild variant="public-cta"><Link to="/apply/home">My applications</Link></Button>} />
          : <ErrorState error={query.error} onRetry={query.refetch} />}
      </Section>
    );
  }
  const app = query.data;
  opened.current ??= firstTab(app);
  const tab = picked ?? opened.current;
  const offer = app.offers.find((row) => ['issued', 'accepted', 'fee_paid'].includes(row.status));
  const askWithdraw = async () => {
    const values = await ask({ title: 'Withdraw this application?', description: 'It is closed for good. An offer is given back and paid fees are not returned.', submitLabel: 'Withdraw', danger: true, fields: [{ name: 'reason', label: 'Reason', type: 'textarea', required: true }] });
    if (values) withdraw.mutate({ id, reason: values.reason.trim() }, { onSuccess: () => toast.success('Application withdrawn'), onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message) });
  };
  const tabs = [
    { value: 'documents', label: 'Documents', content: <Documents app={app} /> },
    { value: 'fees', label: 'Fees', content: <Fees app={app} /> },
    { value: 'results', label: 'Test and results', content: <Results app={app} /> },
    { value: 'details', label: 'Your details', content: <Details app={app} onWithdraw={app.can.withdraw ? askWithdraw : null} /> },
    { value: 'updates', label: 'Updates', content: (
      <div className="grid gap-12 lg:grid-cols-2">
        <Block title="Updates"><ApplicationTimeline hideTrack status={app.status} channel={app.channel} events={app.events} /></Block>
        <ApplicationComplaints raise={complaint} complaints={app.complaints} className="" />
      </div>
    ) },
  ];
  return (
    <Section className="!pt-8">
      {dialog}
      <AccountHead title={app.preferences[0]?.programName ?? 'Application'} back={{ to: '/apply/home', label: 'My applications' }}>
        <p className="text-[14px] text-ink-600"><span className="font-semibold tabular-nums text-ink-900">{app.applicationNo}</span>, {app.cycleName}</p>
      </AccountHead>
      <StageTracker stages={admissionStages({ status: app.status, feeStatus: app.feeStatus, tests: app.tests.map((row) => ({ status: row.isPublished ? 'results_published' : null })), merit: app.merit.map(() => ({ runStatus: 'published' })), offers: app.offers })} />
      {offer?.status === 'issued' ? <OfferPanel offer={offer} app={app} ask={ask} /> : <NextPanel app={app} onTab={setTab} ask={ask} />}
      <Tabs className="mt-10" value={tab} onValueChange={setTab} tabs={tabs} label="Application" />
    </Section>
  );
}

const panel = 'mt-6 grid gap-6 rounded-md p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center';

function NextPanel({ app, onTab, ask }) {
  const resubmit = useApplicationMutation(resubmitApplication);
  const { key } = app.next;
  const words = nextWords(app.next, app);
  const quiet = ['wait', 'closed'].includes(key);
  const request = key === 'correct' ? [...app.events].reverse().find((event) => event.toStatus === 'correction_requested')?.note : null;
  const sendBack = async () => {
    const values = await ask({ title: 'Send the application back?', description: 'The admissions office checks it again.', submitLabel: 'Send back', fields: [{ name: 'note', label: 'What did you change?', type: 'textarea' }] });
    if (values) resubmit.mutate({ id: app.publicId, note: values.note?.trim() || undefined }, { onSuccess: () => toast.success('Sent back to the admissions office'), onError: (error) => toast.error(error.message) });
  };
  const actions = {
    voucher: <Button asChild variant="secondary" size="lg"><Link to={voucherLink(app.next.voucherNo)} target="_blank"><Printer aria-hidden="true" />{words.button}</Link></Button>,
    documents: <Button variant="secondary" size="lg" onClick={() => onTab('documents')}>{words.button}</Button>,
    slip: <Button asChild variant="secondary" size="lg"><Link to={slipLink(app.publicId)} target="_blank"><Printer aria-hidden="true" />{words.button}</Link></Button>,
    correct: <><Button asChild variant="secondary" size="lg"><Link to={`/apply/applications/${app.publicId}/edit`}>{words.button}</Link></Button><Button variant="secondary" size="lg" loading={resubmit.isPending} onClick={sendBack}>Send back</Button></>,
    portal: <Button asChild variant="secondary" size="lg"><Link to="/student/login">{words.button}</Link></Button>,
  };
  return (
    <div className={cn(panel, quiet ? 'bg-ink-50' : 'bg-brand-600 text-night-0')}>
      <div>
        <p className="font-display text-[24px] font-medium leading-tight">{words.title}</p>
        <p className={cn('mt-2 max-w-2xl text-[15px] leading-6', quiet ? 'text-ink-600' : 'text-white/90')}>{words.text}</p>
        {request && <p className="mt-4 border-l-[3px] border-white/60 pl-4 text-[15px] leading-6">{request}</p>}
      </div>
      {actions[words.action] && <div className="flex flex-wrap gap-3">{actions[words.action]}</div>}
    </div>
  );
}

/** AD20 — the offer stands above everything else until it is answered. */
function OfferPanel({ offer, app, ask }) {
  const answer = useApplicationMutation(answerOffer);
  const days = daysUntil(offer.expiresAt);
  const fee = app.challans.find((row) => row.kind === 'admission');
  const send = async (action) => {
    const values = action === 'accept'
      ? await ask({ title: `Accept ${offer.programName}?`, description: fee ? `Next you pay the admission fee of ${formatMoney(fee.amount)}. Your seat is confirmed after the payment.` : 'Your seat is confirmed after the admission fee is paid.', submitLabel: 'Accept offer' })
      : await ask({ title: 'Decline this offer?', description: 'Your seat goes to the next person on the merit list. This cannot be undone.', submitLabel: 'Decline offer', danger: true, fields: [{ name: 'reason', label: 'Reason (optional)', type: 'textarea' }] });
    if (values) answer.mutate({ offerId: offer.publicId, action, reason: values.reason?.trim() || undefined }, { onSuccess: () => toast.success(action === 'accept' ? 'Offer accepted' : 'Offer declined'), onError: (error) => toast.error(error.message) });
  };
  return (
    <div className={cn(panel, 'bg-brand-600 text-night-0')}>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <div className="text-center"><p className="font-display text-[54px] font-medium leading-none tabular-nums">{Math.max(days, 0)}</p><p className="mt-1 text-[13.5px]">{days === 1 ? 'day left' : 'days left'}</p></div>
        <div>
          <p className="font-display text-[26px] font-medium leading-tight">We offer you a seat</p>
          <p className="mt-1.5 text-[15.5px] leading-6">{offer.programName}, {offer.quotaName}</p>
          <p className="text-[14px] text-white/85">Offer {offer.offerNo}, answer by {formatDate(offer.expiresAt)}{fee && `, admission fee ${formatMoney(fee.amount)}`}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" size="lg" loading={answer.isPending} onClick={() => send('accept')}>Accept offer</Button>
        <button type="button" disabled={answer.isPending} onClick={() => send('decline')} className="h-11 px-3 text-[15px] font-semibold text-white underline underline-offset-4 hover:no-underline">Decline</button>
      </div>
    </div>
  );
}

function Documents({ app }) {
  if (!app.documents.some((row) => row.canUpload || row.hasFile)) {
    return (
      <ul className="max-w-2xl divide-y divide-ink-200 border-y border-ink-200">
        {app.documents.map((row) => <li key={row.id} className="flex items-center justify-between gap-4 py-4 text-[15px]"><b className="font-semibold text-ink-950">{row.name}</b><StatusBadge status={row.status} label={STATE[row.status] ?? 'Not given'} /></li>)}
      </ul>
    );
  }
  return <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{app.documents.map((document) => <DocumentCard key={document.id} app={app} document={document} />)}</ul>;
}

const STATE = { verified: 'Checked and accepted', rejected: 'Please replace it' };
function DocumentCard({ app, document }) {
  const upload = useApplicationMutation(uploadDocument);
  const [over, setOver] = useState(false);
  const isImage = document.hasFile && /\.(png|jpe?g|webp)$/i.test(document.originalName);
  const url = document.hasFile ? documentUrl(app.publicId, document) : null;
  const send = (file) => { if (file) upload.mutate({ id: app.publicId, documentId: document.id, file }, { onSuccess: () => toast.success(`${document.name} uploaded`), onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message) }); };
  const drop = (event) => { event.preventDefault(); setOver(false); if (document.canUpload) send(event.dataTransfer.files?.[0]); };
  return (
    <li onDragOver={(event) => { event.preventDefault(); if (document.canUpload) setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop} className={cn('flex flex-col overflow-hidden rounded-md border bg-white', over ? 'border-brand-600 ring-2 ring-brand-600' : 'border-ink-200')}>
      <div className="flex h-36 items-center justify-center bg-ink-50">
        {isImage ? <img src={url} alt="" className="size-full object-contain" /> : <FileText className={cn('size-9', document.hasFile ? 'text-brand-600' : 'text-ink-300')} strokeWidth={1.4} aria-hidden="true" />}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3"><h3 className="text-[16px] font-semibold text-ink-950">{document.name}</h3>{!document.isMandatory && <span className="shrink-0 text-[13px] text-ink-500">Optional</span>}</div>
        <p className={cn('mt-1 text-[14px]', document.status === 'rejected' ? 'text-danger-700' : 'text-ink-600')}>{document.status === 'rejected' && document.remarks ? document.remarks : STATE[document.status] ?? (document.hasFile ? 'Waiting for the check' : 'Not uploaded yet')}</p>
        <div className="mt-auto flex flex-wrap items-center gap-4 pt-5">
          {document.canUpload && (
            <label className={cn('inline-flex h-10 cursor-pointer items-center gap-2 rounded-md px-4 text-[14px] font-semibold focus-within:shadow-focus', document.hasFile && document.status !== 'rejected' ? 'border border-ink-300 text-ink-800 hover:bg-ink-50' : 'bg-brand-600 text-night-0 hover:bg-brand-700', upload.isPending && 'pointer-events-none opacity-60')}>
              <Upload className="size-4" aria-hidden="true" />{upload.isPending ? 'Uploading…' : document.hasFile ? 'Replace' : 'Upload'}
              <input type="file" className="sr-only" accept={document.accept.join(',')} aria-label={`Upload ${document.name}`} onChange={(event) => { send(event.target.files?.[0]); event.target.value = ''; }} />
            </label>
          )}
          {url && <a href={url} target="_blank" rel="noreferrer" className="text-[14px] font-semibold text-brand-700 hover:underline">View</a>}
        </div>
      </div>
    </li>
  );
}

function Fees({ app }) {
  return (
    <div className="max-w-2xl">
      <ChallanList challans={app.challans} canPay={false} renderPrint={(row) => <Link to={voucherLink(row.voucherNo)} target="_blank" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand-700 hover:underline"><Printer className="size-3.5" aria-hidden="true" />Print voucher</Link>} />
      <p className="mt-6 text-[14px] text-ink-600">Pay at any bank on the voucher, or in 1Bill and Kuickpay with the consumer number.</p>
    </div>
  );
}

const Place = ({ row }) => (row.onlineLink
  ? <a href={row.onlineLink} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-semibold text-brand-700 hover:underline"><Video className="size-4" aria-hidden="true" />Join online</a>
  : <span className="flex items-center gap-2"><MapPin className="size-4 text-ink-400" aria-hidden="true" />{row.buildingName ? `${row.buildingName}, room ${row.roomCode}` : 'The place follows'}</span>);
const When = ({ at, minutes }) => <span className="flex items-center gap-2"><CalendarDays className="size-4 text-ink-400" aria-hidden="true" />{formatDateTime(at)}, {plural(minutes, 'minute')}</span>;

/** AD19 — only what is published. */
function Results({ app }) {
  if (!app.tests.length && !app.interviews.length && !app.merit.length) return <EmptyState icon={CalendarDays} title="No test or result yet" description="Your roll-number slip, marks and merit position appear here as soon as they are published." />;
  return (
    <div className="space-y-12">
      {app.tests.length > 0 && (
        <Block title="Entry test">
          <ul className="grid gap-5 lg:grid-cols-2">
            {app.tests.map((test) => (
              <li key={`${test.rollNo}-${test.startsAt}`} className="flex flex-wrap items-center justify-between gap-5 rounded-md border border-ink-200 p-6">
                <div className="space-y-1.5 text-[14.5px] text-ink-700"><p className="text-[17px] font-semibold text-ink-950">{test.testName}</p><When at={test.startsAt} minutes={test.durationMin} />{!test.isPublished && <Place row={test} />}<p>Roll number <b className="tabular-nums text-ink-950">{test.rollNo}</b>{!test.isPublished && test.seatNo ? `, seat ${test.seatNo}` : ''}</p></div>
                {test.isPublished
                  ? <div className="text-center"><p className="font-display text-[40px] font-medium leading-none tabular-nums text-ink-950">{test.attendance === 'absent' ? '–' : test.marks ?? '–'}</p><p className="mt-1 text-[13px] text-ink-500">{test.attendance === 'absent' ? 'Absent' : 'out of 100'}</p></div>
                  : <Button asChild variant="public-outline"><Link to={slipLink(app.publicId)} target="_blank"><Printer aria-hidden="true" />Print slip</Link></Button>}
              </li>
            ))}
          </ul>
        </Block>
      )}
      {app.interviews.length > 0 && (
        <Block title="Interview">
          <ul className="space-y-3">{app.interviews.map((row) => <li key={row.scheduledAt} className="flex flex-wrap items-center gap-x-8 gap-y-2 rounded-md border border-ink-200 px-6 py-5 text-[14.5px] text-ink-700"><b className="text-ink-950">{row.programName}</b><When at={row.scheduledAt} minutes={row.durationMin} /><Place row={row} /></li>)}</ul>
        </Block>
      )}
      {app.merit.length > 0 && (
        <Block title="Merit lists">
          <ul className="divide-y divide-ink-200 border-y border-ink-200">
            {app.merit.map((row) => (
              <li key={`${row.programCode}-${row.runNo}`} className="grid grid-cols-[72px_1fr_auto] items-center gap-5 py-4">
                <span className="font-display text-[34px] font-medium leading-none tabular-nums text-ink-950">{row.position}</span>
                <span><b className="block text-[15.5px] text-ink-950">{row.programName}</b><span className="text-[14px] text-ink-600">List {row.runNo}, {row.quotaName}, merit {Number(row.aggregate).toFixed(2)}</span></span>
                <StatusBadge status={row.decision} label={row.decision === 'offer' ? 'Selected' : humanize(row.decision)} />
              </li>
            ))}
          </ul>
        </Block>
      )}
    </div>
  );
}

function Details({ app, onWithdraw }) {
  const levels = Object.fromEntries(QUALIFICATION_LEVELS.map((row) => [row.value, row.label]));
  const { personal, guardian } = app;
  const rows = [['Name', personal.fullName], ['CNIC / B-form', personal.cnic], ['Date of birth', formatDate(personal.dateOfBirth)], ['Gender', humanize(personal.gender)], ['Email', personal.email], ['Mobile', personal.phone],
    ['Address', [personal.address, personal.city].filter(Boolean).join(', ')], ['Guardian', `${guardian.name ?? '—'}${guardian.relation ? ` (${guardian.relation})` : ''}`], ['Guardian phone', guardian.phone ?? '—']];
  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <Block title="Applicant">
        <dl className="divide-y divide-ink-200 border-y border-ink-200">{rows.map(([label, value]) => <div key={label} className="grid grid-cols-[130px_1fr] gap-4 py-3 text-[14.5px]"><dt className="text-ink-500">{label}</dt><dd className="break-words text-ink-950">{value || '—'}</dd></div>)}</dl>
        {app.can.correct && <Button asChild variant="public-cta" className="mt-6"><Link to={`/apply/applications/${app.publicId}/edit`}>Correct details</Link></Button>}
      </Block>
      <div className="space-y-12">
        <Block title="Programmes"><ol className="divide-y divide-ink-200 border-y border-ink-200">{app.preferences.map((row) => <li key={row.preferenceOrder} className="flex items-baseline gap-4 py-3 text-[14.5px]"><b className="tabular-nums text-brand-700">{row.preferenceOrder}</b><span className="flex-1 text-ink-950">{row.programName}</span><span className="text-ink-500">{row.quotaName}</span></li>)}</ol></Block>
        <Block title="Qualifications"><ul className="divide-y divide-ink-200 border-y border-ink-200">{app.qualifications.map((row) => <li key={`${row.level}-${row.passingYear}`} className="flex items-baseline justify-between gap-4 py-3 text-[14.5px]"><span><b className="block text-ink-950">{levels[row.level] ?? row.level}</b><span className="text-ink-600">{row.institution}, {row.boardUniversity}, {row.passingYear}</span></span><b className="tabular-nums text-ink-950">{Number(row.percent).toFixed(1)}%</b></li>)}</ul></Block>
        {onWithdraw && <button type="button" onClick={onWithdraw} className="text-[14px] font-semibold text-danger-700 hover:underline">Withdraw this application</button>}
        {app.status === 'withdrawn' && <p className="text-[14px] text-ink-600">{applicationStatusLabel(app.status)}</p>}
      </div>
    </div>
  );
}
