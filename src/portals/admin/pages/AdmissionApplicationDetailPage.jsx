import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, Building2, Check, CircleCheck, CircleX, ExternalLink, FileCheck2, Globe2, KeyRound } from 'lucide-react';
import { useAdmissionApplication, useApplicationMutations } from '@/features/admissions/queries';
import { applicationDocumentUrl, createPortalPassword } from '@/features/admissions/api';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, ErrorState, PageHeader, Skeleton, StatusBadge, Tabs, usePrompt } from '@/shared/ui';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { ApplicationTimeline, applicationStatusLabel } from '@/features/admissions/components/ApplicationTimeline';
import { StageTracker, admissionStages } from '@/features/admissions/components/StageTracker';
import { ChallanList, useChallanPayment } from '@/features/admissions/components/ChallanList';
import { PrintVoucherMenu } from '@/features/finance/components/FinanceUi';

const LEVELS = { matric: 'Matric / O-level', intermediate: 'Intermediate / A-level', bachelor: 'Bachelor’s', master: 'Master’s' };

function Value({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12.5px] text-ink-500">{label}</dt>
      <dd className="mt-1 break-words text-sm text-ink-900 [overflow-wrap:anywhere]">{value || '—'}</dd>
    </div>
  );
}
const Panel = ({ title, description, aside, children, className }) => (
  <section className={cn('overflow-hidden rounded-xl border border-ink-200 bg-white', className)}>
    {(title || aside) && (
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-5 py-3.5">
        <div>
          <h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>
          {description && <p className="text-[13px] text-ink-500">{description}</p>}
        </div>
        {aside}
      </header>
    )}
    {children}
  </section>
);

/** What the office does next, by status (docs/13 §7.0) — shown at the top of the summary rail. */
function nextStep(app) {
  const docsLeft = app.documents.filter((doc) => doc.isMandatory && doc.status !== 'verified').length;
  switch (app.status) {
    case 'submitted': return app.feeStatus !== 'paid' ? 'Waiting for the processing-fee payment. Mark the challan paid when the bank copy arrives.' : 'Start scrutiny and check the originals.';
    case 'under_scrutiny':
      if (app.feeStatus !== 'paid') return 'Record the processing-fee payment before deciding eligibility.';
      return docsLeft ? `Verify ${docsLeft} remaining required document${docsLeft === 1 ? '' : 's'}, then decide eligibility.` : 'All documents verified — mark eligible or ineligible.';
    case 'correction_requested': return 'Waiting for the applicant’s correction. Record a resubmission when it arrives.';
    case 'eligible': return 'Eligible — the applicant joins the next test session and merit list.';
    case 'offered': return 'Offer issued — record acceptance and the admission-fee payment on Offers.';
    case 'offer_accepted': return 'Offer accepted — waiting for the admission-fee challan to be paid.';
    case 'enrolled': return 'Enrolled — the student record now lives in the Students module.';
    case 'ineligible': return 'Closed as not eligible.';
    case 'withdrawn': return 'Withdrawn by the applicant.';
    case 'offer_declined': return 'The applicant declined the offer; the seat went back to the merit list.';
    case 'offer_expired': return 'The offer expired; the seat went back to the merit list.';
    default: return null;
  }
}

/** A-305 Application detail (docs/13 §7.0, design ref 01): stage tracker, tabs, and a summary rail with fees and next step. */
export default function AdmissionApplicationDetailPage() {
  const { id } = useParams();
  useDocumentTitle('Application review');
  const query = useAdmissionApplication(id);
  const mutations = useApplicationMutations();
  const [tab, setTab] = useState('personal');
  const [ask, promptDialog] = usePrompt();
  const [pay, payDialog] = useChallanPayment(mutations.payChallan);
  if (query.isPending) return <div className="space-y-4"><Skeleton className="h-16 rounded-xl" /><Skeleton className="h-10 rounded-xl" /><Skeleton className="h-[420px] rounded-xl" /></div>;
  if (query.error) return <ErrorState error={query.error} onRetry={query.refetch} />;
  const app = query.data;
  const name = app.personal.fullName ?? app.personal.name ?? 'Applicant';
  const busy = mutations.action.isPending;

  const run = async (action, body = {}, message) => {
    try {
      await mutations.action.mutateAsync({ id, action, body });
      toast.success(message);
    } catch (error) {
      toast.error(error.message);
    }
  };
  const withNote = async (action, { title, description, label, submitLabel, defaultValue = '', danger = false, required = true, message }) => {
    const values = await ask({ title, description, submitLabel, danger, fields: [{ name: 'note', label, type: 'textarea', required, defaultValue }] });
    if (values) await run(action, { note: values.note.trim() }, message);
  };
  /** AD16 — a walk-in applicant, or one who forgot the password. */
  const givePassword = async () => {
    const sure = await ask({ title: 'Create a one-time password?', description: `For ${app.personal.email}. The old password stops working and the applicant must choose a new one at the first sign-in.`, submitLabel: 'Create password' });
    if (!sure) return;
    try {
      const account = await createPortalPassword(id);
      await ask({ title: 'One-time password', description: 'It is shown only now. Give it to the applicant in person.', submitLabel: 'Done', cancelLabel: false, fields: [{ name: 'email', label: 'Email', type: 'info', defaultValue: account.email }, { name: 'password', label: 'Password', type: 'info', defaultValue: account.password }] });
    } catch (error) { toast.error(error.message); }
  };
  const reviewDoc = async (doc, status) => {
    let remark = null;
    if (status === 'rejected') {
      const values = await ask({
        title: `Reject ${doc.documentName}`, description: 'The applicant sees this remark on their timeline and can bring a corrected document.', submitLabel: 'Reject document', danger: true,
        fields: [{ name: 'remark', label: 'What needs to change', type: 'textarea', required: true, defaultValue: doc.remarks ?? '' }],
      });
      if (!values) return;
      remark = values.remark.trim();
    }
    try {
      await mutations.verifyDocument.mutateAsync({ id, docId: doc.id, body: { status, remarks: remark, isPublicRemark: status === 'rejected', version: doc.version } });
      toast.success(status === 'verified' ? `${doc.documentName} verified` : `${doc.documentName} returned to the applicant`);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const verified = app.documents.filter((doc) => doc.status === 'verified').length;
  const stages = admissionStages(app);
  const canDecide = ['submitted', 'under_scrutiny'].includes(app.status);
  const tabs = [
    {
      value: 'personal', label: 'Personal',
      content: (
        <Panel title="Applicant details">
          <dl className="grid gap-5 p-5 sm:grid-cols-2 xl:grid-cols-3">
            <Value label="Full name" value={name} />
            <Value label="CNIC / B-form" value={app.personal.cnic} />
            <Value label="Date of birth" value={app.personal.dateOfBirth ? formatDate(app.personal.dateOfBirth) : null} />
            <Value label="Gender" value={app.personal.gender ? app.personal.gender.charAt(0).toUpperCase() + app.personal.gender.slice(1) : null} />
            <Value label="Nationality" value={app.personal.nationality ?? (app.isInternational ? 'International' : 'Pakistani')} />
            <Value label="City" value={app.personal.city} />
            <Value label="Mobile" value={app.personal.phone} />
            <Value label="Email" value={app.personal.email} />
            <Value label="Address" value={app.personal.address?.current ?? app.personal.address} />
          </dl>
          <div className="border-t border-ink-100 px-5 py-4">
            <h3 className="text-[13.5px] font-semibold text-ink-900">Guardian</h3>
            <dl className="mt-3 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <Value label="Name" value={app.guardian.name} />
              <Value label="Relation" value={app.guardian.relation} />
              <Value label="Phone" value={app.guardian.phone} />
              <Value label="Occupation" value={app.guardian.occupation} />
            </dl>
          </div>
        </Panel>
      ),
    },
    {
      value: 'academics', label: 'Academics',
      content: (
        <Panel title="Academic record">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-left text-[12px] text-ink-500">
                <tr>{['Level', 'Board / university', 'Institution', 'Year', 'Marks', 'Percent'].map((label) => <th key={label} className="px-5 py-2.5 font-medium">{label}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {app.qualifications.map((q) => (
                  <tr key={q.id}>
                    <td className="px-5 py-3 text-ink-900">{LEVELS[q.level] ?? q.level}</td>
                    <td className="px-5 py-3">{q.boardUniversity}</td>
                    <td className="px-5 py-3">{q.institution}</td>
                    <td className="px-5 py-3 tabular-nums">{q.passingYear}</td>
                    <td className="px-5 py-3 tabular-nums">{q.obtainedMarks} / {q.totalMarks}</td>
                    <td className="px-5 py-3 font-semibold tabular-nums">{q.percent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ),
    },
    {
      value: 'preferences', label: 'Preferences', count: app.preferences.length,
      content: (
        <div className="space-y-3">
          {app.preferences.map((pref) => (
            <Panel key={pref.id} title={`${pref.preferenceOrder}. ${pref.programCode} · ${pref.programName}`} description={`${pref.quotaName} · ${pref.totalSeats} seats · ${pref.meritFormulaName ?? 'no merit formula'}`}
              aside={pref.eligibility?.length ? <StatusBadge status={pref.eligible ? 'eligible' : 'ineligible'} /> : null}>
              {pref.eligibility?.length ? (
                <ul className="divide-y divide-ink-100">
                  {pref.eligibility.map((rule) => (
                    <li key={rule.level} className="flex items-center gap-3 px-5 py-2.5 text-[13.5px]">
                      {rule.met ? <CircleCheck className="size-4 text-success-700" aria-hidden="true" /> : <CircleX className="size-4 text-danger-700" aria-hidden="true" />}
                      <span className="flex-1 text-ink-800">{LEVELS[rule.level] ?? rule.level} at least {rule.required}%</span>
                      <span className={cn('tabular-nums', rule.met ? 'text-ink-600' : 'font-medium text-danger-700')}>{rule.actual === null ? 'not provided' : `${rule.actual}%`}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="px-5 py-3 text-[13px] text-ink-500">No eligibility rule set — any qualified applicant is eligible ({pref.eligibilityRuleSetName ?? 'none assigned'}).</p>}
            </Panel>
          ))}
        </div>
      ),
    },
    {
      value: 'documents', label: 'Documents', count: app.documents.length,
      content: (
        <Panel title="Required documents" description={`${verified} of ${app.documents.length} verified · originals are checked at the admissions office`}
          aside={<div className="h-1.5 w-40 overflow-hidden rounded-full bg-ink-100" aria-hidden="true"><div className="h-full rounded-full bg-brand-600 transition-[width] duration-500" style={{ width: `${app.documents.length ? (verified / app.documents.length) * 100 : 0}%` }} /></div>}>
          <ul className="divide-y divide-ink-100">
            {app.documents.map((doc) => (
              <li key={doc.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
                <FileCheck2 className={doc.status === 'verified' ? 'size-5 shrink-0 text-success-700' : 'size-5 shrink-0 text-ink-400'} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink-900">{doc.documentName}{doc.isMandatory ? <span className="ml-1 text-brand-600" title="Required">*</span> : null}</p>
                  <p className="truncate text-xs text-ink-500">{doc.remarks ? doc.remarks : doc.status === 'verified' ? 'Original checked' : doc.originalName ?? 'Not uploaded; the original can be shown at the counter'}</p>
                </div>
                <StatusBadge status={doc.status} label={doc.status === 'pending' && doc.fileId ? 'Uploaded' : undefined} />
                <div className="flex gap-1.5">
                  {doc.fileId && <Button asChild size="sm" variant="ghost"><a href={applicationDocumentUrl(id, doc)} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" />Open</a></Button>}
                  <Button can="admissions.scrutiny.update" size="sm" variant="ghost" onClick={() => reviewDoc(doc, 'rejected')} disabled={mutations.verifyDocument.isPending || app.status === 'enrolled'}><CircleX aria-hidden="true" />Reject</Button>
                  <Button can="admissions.scrutiny.update" size="sm" variant={doc.status === 'verified' ? 'secondary' : 'soft'} onClick={() => reviewDoc(doc, 'verified')} disabled={doc.status === 'verified' || mutations.verifyDocument.isPending}><Check aria-hidden="true" />{doc.status === 'verified' ? 'Verified' : 'Verify'}</Button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      ),
    },
    {
      value: 'assessment', label: 'Assessment',
      content: (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Admission tests">
            {app.tests.length ? (
              <ul className="divide-y divide-ink-100">
                {app.tests.map((test) => (
                  <li key={test.sessionId} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div><p className="text-sm font-medium text-ink-900">{test.testName}</p><p className="text-[12.5px] text-ink-500">{formatDate(test.startsAt)} · roll no. {test.rollNo ?? '—'} · {test.attendance}</p></div>
                    <span className="text-sm font-semibold tabular-nums">{test.marks ?? '—'}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="px-5 py-6 text-[13px] text-ink-500">Not allocated to a test session yet.</p>}
          </Panel>
          <Panel title="Interviews">
            {app.interviews.length ? (
              <ul className="divide-y divide-ink-100">
                {app.interviews.map((interview) => (
                  <li key={interview.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div><p className="text-sm font-medium text-ink-900">{formatDate(interview.scheduledAt)}</p><p className="text-[12.5px] text-ink-500">{interview.roomCode ?? 'Online'} · {interview.status}</p></div>
                    <span className="text-sm font-semibold tabular-nums">{interview.score ?? '—'}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="px-5 py-6 text-[13px] text-ink-500">No interview scheduled.</p>}
          </Panel>
        </div>
      ),
    },
    {
      value: 'decision', label: 'Decision',
      content: (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Merit lists">
            {app.merit.length ? (
              <ul className="divide-y divide-ink-100">
                {app.merit.map((entry) => (
                  <li key={`${entry.runId}-${entry.programCode}`} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div><p className="text-sm font-medium text-ink-900">{entry.programCode} · {entry.quotaName}</p><p className="text-[12.5px] text-ink-500">Position {entry.position} · aggregate {entry.aggregate} · {entry.runStatus}</p></div>
                    <StatusBadge status={entry.decision} />
                  </li>
                ))}
              </ul>
            ) : <p className="px-5 py-6 text-[13px] text-ink-500">Not on a merit list yet.</p>}
          </Panel>
          <Panel title="Offers" aside={app.offers.length ? <Link to="/admin/admissions/offers" className="text-[13px] text-brand-700 hover:underline">Open offers</Link> : null}>
            {app.offers.length ? (
              <ul className="divide-y divide-ink-100">
                {app.offers.map((offer) => (
                  <li key={offer.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div><p className="font-mono text-[12.5px] text-ink-900">{offer.offerNo}</p><p className="text-[12.5px] text-ink-500">{offer.programCode} · {offer.quotaName} · expires {formatDate(offer.expiresAt)}</p></div>
                    <StatusBadge status={offer.status} />
                  </li>
                ))}
              </ul>
            ) : <p className="px-5 py-6 text-[13px] text-ink-500">No offer issued.</p>}
          </Panel>
        </div>
      ),
    },
    {
      value: 'timeline', label: 'Timeline', count: app.events.length,
      content: (
        <Panel>
          <div className="p-6">
            <ApplicationTimeline hideTrack status={app.status} channel={app.channel} feeStatus={app.feeStatus}
              events={app.events.map((event) => ({ ...event, note: event.note ? `${event.note}${event.isPublic ? '' : ' (internal)'}` : null, actorName: event.actorName ?? (app.channel === 'online' ? 'Applicant' : null) }))} />
          </div>
        </Panel>
      ),
    },
  ];

  const ChannelIcon = app.channel === 'walk_in' ? Building2 : Globe2;
  const next = nextStep(app);
  return (
    <div>
      {promptDialog}
      {payDialog}
      <PageHeader
        title={name}
        description={`${app.applicationNo} · ${app.cycleName}`}
        breadcrumbs={[{ label: 'Applications', to: '/admin/admissions/applications' }, { label: app.applicationNo }]}
        badge={<StatusBadge status={app.status} />}
        actions={
          <div className="flex flex-wrap gap-2">
            {app.status === 'submitted' && <Button can="admissions.scrutiny.update" variant="secondary" disabled={busy} onClick={() => run('start-scrutiny', {}, 'Scrutiny started')}>Start scrutiny</Button>}
            {app.status === 'correction_requested' && <Button can="admissions.applications.update" variant="secondary" disabled={busy} onClick={() => withNote('resubmit', { title: 'Record resubmission', description: 'The applicant brought the corrected information. It goes back to the scrutiny queue.', label: 'What was corrected', submitLabel: 'Resubmit', message: 'Application resubmitted' })}>Resubmit</Button>}
            {canDecide && <Button variant="secondary" disabled={busy} onClick={() => withNote('request-correction', { title: 'Request a correction', description: 'The applicant sees this note on the tracker.', label: 'What should the applicant correct?', submitLabel: 'Send request', message: 'Correction requested' })}>Request correction</Button>}
            {canDecide && <Button variant="secondary" disabled={busy} onClick={() => withNote('mark-ineligible', { title: 'Mark not eligible', description: 'The applicant sees this reason on the tracker.', label: 'Reason', defaultValue: 'Does not meet the published eligibility criteria.', submitLabel: 'Mark ineligible', danger: true, message: 'Marked not eligible' })}>Mark ineligible</Button>}
            {canDecide && <Button disabled={busy || app.feeStatus !== 'paid'} title={app.feeStatus !== 'paid' ? 'Record the processing-fee payment first' : undefined} onClick={() => run('mark-eligible', {}, 'Marked eligible')}>Mark eligible</Button>}
            {!['enrolled', 'withdrawn', 'ineligible', 'offer_declined', 'offer_expired'].includes(app.status) && (
              <Button can="admissions.applications.update" variant="ghost" disabled={busy} onClick={() => withNote('withdraw', { title: 'Withdraw application', description: 'Any live offer is revoked and its seat goes back to the merit list. This cannot be undone.', label: 'Reason', submitLabel: 'Withdraw', danger: true, message: 'Application withdrawn' })}>Withdraw</Button>
            )}
          </div>
        }
      />

      <div className="rounded-2xl border border-ink-200 bg-white p-3">
        <StageTracker stages={stages} since={app.stageEnteredAt} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <Tabs value={tab} onValueChange={setTab} tabs={tabs} label="Application record" />
        </div>
        <aside className="space-y-4">
          {next && (
            <section className="rounded-2xl bg-side-900 px-4 py-3.5 text-side-text">
              <p className="text-[12.5px] text-side-muted">Next step</p>
              <p className="mt-1 text-[13.5px] leading-5 text-side-strong">{next}</p>
              {['offered', 'offer_accepted'].includes(app.status) && <Link to="/admin/admissions/offers" className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-side-strong underline underline-offset-4">Go to offers<ArrowRight className="size-3.5" aria-hidden="true" /></Link>}
            </section>
          )}
          <section className="rounded-xl border border-ink-200 bg-white px-4 py-4">
            <h2 className="mb-3 text-[13.5px] font-semibold text-ink-900">Fees</h2>
            <ChallanList challans={app.challans} onPay={pay} canPay={!['withdrawn'].includes(app.status)} renderPrint={(challan) => <PrintVoucherMenu voucherNo={challan.voucherNo} size="sm" label="Print" />} />
          </section>
          <section className="rounded-xl border border-ink-200 bg-white px-4 py-4">
            <h2 className="mb-3 text-[13.5px] font-semibold text-ink-900">Record</h2>
            <dl className="space-y-2.5 text-[13px]">
              <div className="flex justify-between gap-3"><dt className="text-ink-500">Status</dt><dd className="text-ink-900">{applicationStatusLabel(app.status)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-500">Channel</dt><dd className="flex items-center gap-1.5 text-ink-900"><ChannelIcon className="size-3.5 text-brand-600" aria-hidden="true" />{app.channel === 'walk_in' ? 'Walk-in' : 'Online'}</dd></div>
              {app.recordedByName && <div className="flex justify-between gap-3"><dt className="text-ink-500">Recorded by</dt><dd className="text-right text-ink-900">{app.recordedByName}</dd></div>}
              <div className="flex justify-between gap-3"><dt className="text-ink-500">Submitted</dt><dd className="text-ink-900">{app.submittedAt ? formatDate(app.submittedAt) : '—'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-500">Cycle</dt><dd className="text-ink-900">{app.cycleCode}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-500">Documents</dt><dd className="text-ink-900 tabular-nums">{verified} / {app.documents.length} verified</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-500">1st preference</dt><dd className="text-ink-900">{app.preferences[0]?.programCode ?? '—'}</dd></div>
              {app.challans?.length > 0 && <div className="flex justify-between gap-3"><dt className="text-ink-500">Total billed</dt><dd className="text-ink-900 tabular-nums">{formatMoney(app.challans.reduce((sum, row) => sum + Number(row.amount), 0))}</dd></div>}
            </dl>
            <Button can="admissions.applications.update" variant="secondary" size="sm" className="mt-4 w-full" onClick={givePassword}><KeyRound aria-hidden="true" />Applicant password</Button>
          </section>
        </aside>
      </div>
    </div>
  );
}
