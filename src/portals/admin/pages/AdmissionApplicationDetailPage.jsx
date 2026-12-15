import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Check, CircleX, FileCheck2 } from 'lucide-react';
import { useAdmissionApplication, useApplicationMutations } from '@/features/admissions/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, ErrorState, PageHeader, StatusBadge, Tabs, usePrompt } from '@/shared/ui';
import { Field, Textarea } from '@/shared/ui/Field';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { ApplicationTimeline } from '@/features/admissions/components/ApplicationTimeline';

function Value({ label, value }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">{label}</dt>
      <dd className="mt-1 text-sm text-ink-900">{value || '—'}</dd>
    </div>
  );
}

/** A-305 Application 360 detail with actions, review, scoring and timeline. */
export default function AdmissionApplicationDetailPage() {
  const { id } = useParams();
  useDocumentTitle('Application review');
  const query = useAdmissionApplication(id);
  const mutations = useApplicationMutations();
  const [tab, setTab] = useState('personal');
  const [ask, promptDialog] = usePrompt();
  if (query.isPending) return <div className="p-8 text-ink-500">Loading application…</div>;
  if (query.error)
    return (
      <div className="p-6">
        <ErrorState error={query.error} onRetry={query.refetch} />
      </div>
    );
  const app = query.data;
  const action = async (name, body = {}) => {
    try {
      await mutations.action.mutateAsync({ id, action: name, body });
      toast.success({ 'start-scrutiny': 'Scrutiny started', 'request-correction': 'Correction requested from the applicant', 'mark-eligible': 'Marked eligible', 'mark-ineligible': 'Marked not eligible' }[name] ?? 'Application updated');
    } catch (error) {
      toast.error(error.message);
    }
  };
  const reviewDoc = async (doc, status) => {
    let remark = null;
    if (status === 'rejected') {
      const values = await ask({
        title: `Reject ${doc.documentName}`, description: 'The applicant sees this remark on their timeline and can re-submit the document.', submitLabel: 'Reject document', danger: true,
        fields: [{ name: 'remark', label: 'What needs to change', type: 'textarea', required: true, defaultValue: doc.remarks ?? '' }],
      });
      if (!values) return;
      remark = values.remark.trim();
    }
    try {
      await mutations.verifyDocument.mutateAsync({
        id,
        docId: doc.id,
        body: { status, remarks: remark, isPublicRemark: status === 'rejected', version: doc.version },
      });
      toast.success(status === 'verified' ? `${doc.documentName} verified` : `${doc.documentName} returned to the applicant`);
    } catch (error) {
      toast.error(error.message);
    }
  };
  const tabs = [
    {
      value: 'personal',
      label: 'Personal',
      content: (
        <section className="rounded-xl border border-ink-200 bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Applicant details</h2>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Value label="Full name" value={app.personal.fullName ?? app.personal.name} />
            <Value label="Father / guardian" value={app.personal.fatherName ?? (app.guardian?.name ? `${app.guardian.name}${app.guardian.relation ? ` (${app.guardian.relation})` : ''}` : null)} />
            <Value label="CNIC / B-Form" value={app.personal.cnic} />
            <Value label="Date of birth" value={app.personal.dateOfBirth ?? app.personal.dob ? formatDate(app.personal.dateOfBirth ?? app.personal.dob) : null} />
            <Value label="Gender" value={app.personal.gender ? app.personal.gender.charAt(0).toUpperCase() + app.personal.gender.slice(1) : null} />
            <Value label="Nationality" value={app.personal.nationality ?? (app.isInternational ? 'International' : 'Pakistani')} />
            <Value label="Domicile" value={app.personal.domicile ?? app.personal.city} />
            <Value label="Phone" value={app.personal.phone} />
            <Value label="Email" value={app.personal.email} />
            <Value label="Address" value={app.personal.address?.current ?? app.personal.address} />
            <Value label="International" value={app.isInternational ? 'Yes' : 'No'} />
          </dl>
          <h3 className="mt-8 font-semibold">Guardian</h3>
          <dl className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Value label="Name" value={app.guardian.name} />
            <Value label="Relation" value={app.guardian.relation} />
            <Value label="Phone" value={app.guardian.phone} />
            <Value label="Occupation" value={app.guardian.occupation} />
            <Value label="Monthly income" value={app.guardian.monthlyIncome ? formatMoney(app.guardian.monthlyIncome) : null} />
          </dl>
        </section>
      ),
    },
    {
      value: 'academics',
      label: 'Academics',
      content: (
        <section className="overflow-hidden rounded-xl border border-ink-200 bg-white">
          <div className="border-b border-ink-200 p-5">
            <h2 className="font-display text-lg font-semibold">Academic qualifications</h2>
            <p className="text-sm text-ink-500">Percentages are calculated from marks supplied by the applicant.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-left">
                <tr>
                  {['Level', 'Board / university', 'Institution', 'Year', 'Marks', 'Percent', 'Subjects'].map((label) => (
                    <th key={label} className="px-4 py-3 font-semibold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {app.qualifications.map((q) => (
                  <tr key={q.id}>
                    <td className="px-4 py-3">{q.level}</td>
                    <td className="px-4 py-3">{q.boardUniversity}</td>
                    <td className="px-4 py-3">{q.institution}</td>
                    <td className="px-4 py-3">{q.passingYear}</td>
                    <td className="px-4 py-3">
                      {q.obtainedMarks} / {q.totalMarks}
                    </td>
                    <td className="px-4 py-3 font-semibold">{q.percent}%</td>
                    <td className="px-4 py-3">{q.subjects.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ),
    },
    {
      value: 'preferences',
      label: 'Preferences',
      content: (
        <section className="space-y-3">
          {app.preferences.map((pref) => (
            <article key={pref.id} className="rounded-xl border border-ink-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold">
                  {pref.preferenceOrder}. {pref.programCode} · {pref.programName}
                </h2>
                <StatusBadge status={pref.status} />
              </div>
              <dl className="mt-4 grid gap-4 sm:grid-cols-3">
                <Value label="Quota" value={pref.quotaName} />
                <Value label="Seats" value={pref.totalSeats} />
                <Value label="Eligibility rules" value={pref.eligibilityRuleSetName} />
                <Value label="Merit formula" value={pref.meritFormulaName} />
              </dl>
            </article>
          ))}
        </section>
      ),
    },
    {
      value: 'documents',
      label: 'Documents',
      count: app.documents.length,
      content: (
        <section className="overflow-hidden rounded-xl border border-ink-200 bg-white">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-5 py-3.5">
            <div>
              <h2 className="text-[15px] font-semibold text-ink-900">Required documents</h2>
              <p className="text-[13px] text-ink-500">{app.documents.filter((doc) => doc.status === 'verified').length} of {app.documents.length} verified · originals are checked at the admissions office</p>
            </div>
            <div className="h-1.5 w-40 overflow-hidden rounded-full bg-ink-100" aria-hidden="true">
              <div className="h-full rounded-full bg-brand-600 transition-[width] duration-500" style={{ width: `${app.documents.length ? (app.documents.filter((doc) => doc.status === 'verified').length / app.documents.length) * 100 : 0}%` }} />
            </div>
          </header>
          {app.documents.length ? (
            <ul className="divide-y divide-ink-100">
              {app.documents.map((doc) => (
                <li key={doc.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
                  <FileCheck2 className={doc.status === 'verified' ? 'size-5 shrink-0 text-success-700' : 'size-5 shrink-0 text-ink-400'} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink-900">{doc.documentName}{doc.isMandatory ? <span className="ml-1 text-brand-600" title="Required">*</span> : null}</p>
                    <p className="truncate text-xs text-ink-500">{doc.remarks ? `Remark: ${doc.remarks}` : doc.originalName ?? 'Original to be shown at the counter'}</p>
                  </div>
                  <StatusBadge status={doc.status} />
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => reviewDoc(doc, 'rejected')} disabled={mutations.verifyDocument.isPending}><CircleX aria-hidden="true" />Reject</Button>
                    <Button size="sm" variant={doc.status === 'verified' ? 'secondary' : 'soft'} onClick={() => reviewDoc(doc, 'verified')} disabled={doc.status === 'verified' || mutations.verifyDocument.isPending}><Check aria-hidden="true" />{doc.status === 'verified' ? 'Verified' : 'Verify'}</Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-ink-500">No documents are required for this cycle.</p>
          )}
        </section>
      ),
    },
    {
      value: 'payments',
      label: 'Payments',
      content: (
        <section className="rounded-xl border border-ink-200 bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Application fee</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-3">
            <Value label="Fee status" value={<StatusBadge status={app.feeStatus} />} />
            <Value label="Payment reference" value={app.feeReference} />
            <Value label="Cycle" value={`${app.cycleCode} · ${app.cycleName}`} />
          </dl>
          <p className="mt-4 text-sm text-ink-500">Payment collection and reconciliation are owned by Finance.</p>
        </section>
      ),
    },
    {
      value: 'test-interview',
      label: 'Test & interview',
      content: (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-xl border border-ink-200 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Admission tests</h2>
            <ul className="mt-4 divide-y divide-ink-100">
              {app.tests.map((test) => (
                <li key={test.sessionId} className="py-3">
                  <p className="font-semibold">
                    {test.testName} · {test.rollNo ?? 'Not allocated'}
                  </p>
                  <p className="text-sm text-ink-500">
                    {formatDate(test.startsAt)} · {test.attendance} · {test.marks ?? 'No marks'}
                  </p>
                </li>
              ))}
            </ul>
            {!app.tests.length && <p className="mt-3 text-sm text-ink-500">No test records.</p>}
          </section>
          <section className="rounded-xl border border-ink-200 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Interviews</h2>
            <ul className="mt-4 divide-y divide-ink-100">
              {app.interviews.map((interview) => (
                <li key={interview.id} className="py-3">
                  <p className="font-semibold">
                    {formatDate(interview.scheduledAt)} · {interview.status}
                  </p>
                  <p className="text-sm text-ink-500">
                    {interview.roomCode ?? 'Online'} · Score {interview.score ?? 'pending'}
                  </p>
                </li>
              ))}
            </ul>
            {!app.interviews.length && <p className="mt-3 text-sm text-ink-500">No interview records.</p>}
          </section>
        </div>
      ),
    },
    {
      value: 'merit',
      label: 'Merit',
      content: (
        <section className="rounded-xl border border-ink-200 bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Merit records</h2>
          <ul className="mt-4 divide-y divide-ink-100">
            {app.merit.map((entry) => (
              <li key={`${entry.runId}-${entry.programCode}`} className="flex flex-wrap justify-between gap-2 py-3">
                <span>
                  {entry.programCode} · {entry.quotaName} · position {entry.position}
                </span>
                <span className="font-semibold">
                  {entry.aggregate} · {entry.decision}
                </span>
              </li>
            ))}
          </ul>
          {!app.merit.length && <p className="mt-3 text-sm text-ink-500">No merit run has included this application.</p>}
        </section>
      ),
    },
    {
      value: 'offers',
      label: 'Offers',
      content: (
        <section className="rounded-xl border border-ink-200 bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Offers</h2>
          <ul className="mt-4 divide-y divide-ink-100">
            {app.offers.map((offer) => (
              <li key={offer.id} className="flex flex-wrap justify-between gap-2 py-3">
                <span>
                  {offer.offerNo} · {offer.programCode} · {offer.quotaName}
                </span>
                <span>
                  {formatDate(offer.expiresAt)} · <StatusBadge status={offer.status} />
                </span>
              </li>
            ))}
          </ul>
          {!app.offers.length && <p className="mt-3 text-sm text-ink-500">No offers have been issued.</p>}
        </section>
      ),
    },
    {
      value: 'timeline',
      label: 'Timeline',
      count: app.events.length,
      content: (
        <div className="rounded-xl border border-ink-200 bg-white p-6">
          <ApplicationTimeline status={app.status} channel={app.channel} feeStatus={app.feeStatus}
            events={app.events.map((event) => ({ ...event, note: event.note ? `${event.note}${event.isPublic ? '' : ' (internal)'}` : null, actorName: event.actorName ?? 'Applicant' }))} />
        </div>
      ),
    },
  ];
  return (
    <div>
      {promptDialog}
      <PageHeader
        title={app.applicationNo}
        description={`${app.personal.fullName ?? app.personal.name ?? 'Applicant'} · ${app.cycleName} · ${app.channel === 'walk_in' ? `walk-in${app.recordedByName ? `, recorded by ${app.recordedByName}` : ''}` : 'online'}`}
        breadcrumbs={[{ label: 'Applications', to: '/admin/admissions/applications' }, { label: app.applicationNo }]}
        badge={<StatusBadge status={app.status} />}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/admissions/applications">
              <Button variant="secondary">
                <ArrowLeft className="size-4" />
                Applications
              </Button>
            </Link>
            {app.status === 'submitted' && (
              <Button variant="secondary" onClick={() => action('start-scrutiny')}>
                Start scrutiny
              </Button>
            )}
            {['submitted', 'under_scrutiny'].includes(app.status) && (
              <>
                <Button
                  variant="secondary"
                  onClick={() =>
                    action('request-correction', { note: 'Please update the requested information.', isPublic: true })
                  }
                >
                  Request correction
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => action('mark-ineligible', { note: 'Does not meet the published criteria.' })}
                >
                  Mark ineligible
                </Button>
                <Button onClick={() => action('mark-eligible')}>Mark eligible</Button>
              </>
            )}
          </div>
        }
      />
      <div className="mt-5 flex flex-wrap gap-2 text-sm">
        <StatusBadge status={app.cycleStatus} />
        <StatusBadge status={app.feeStatus} />
        <span className="rounded-full bg-ink-100 px-3 py-1 text-ink-600">
          Submitted {app.submittedAt ? formatDate(app.submittedAt) : 'not yet'}
        </span>
        {app.cycleStatus === 'closed' && (
          <span className="rounded-md bg-warning-50 px-3 py-1 text-warning-700">
            Cycle closed · application is read-only for applicant changes
          </span>
        )}
      </div>
      <div className="mt-6">
        <Tabs value={tab} onValueChange={setTab} tabs={tabs} label="Application record" />
      </div>
    </div>
  );
}
