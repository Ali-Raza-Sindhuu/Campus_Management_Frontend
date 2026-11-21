import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Card, CardTitle } from '@/components/ui/card';
import { RoadmapCard } from '@/components/ui/roadmap-card';
import { getApiErrorMessage, isUnauthorizedError } from '@/services/apiErrors';
import {
  getApplication,
  getApplicationPayments,
  getApplicationVouchers,
  getStudentDocumentUrl,
  getMyAdmissionOffers,
  respondToAdmissionOffer,
  requestEnrollment,
  activateStudentAccount,
  getMyEnrollment,
} from '@/services/studentAdmissionService';
import { paths } from '@/routes/paths';
import { getAdmissionTimelineItems, getApplicationStatusLabel } from '@/admin/admissions/lib/admissionTimeline';
import type {
  ApplicationPayment,
  ApplicationVoucher,
  StudentApplication,
} from '@/types/admission';

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="5" y="10" width="14" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.2" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function timeAgo(dateString?: string) {
  if (!dateString) return '';
  const diffMs = Date.now() - new Date(dateString).getTime();
  const seconds = Math.max(1, Math.floor(diffMs / 1000));
  if (seconds < 60) return `${seconds} second${seconds === 1 ? '' : 's'} ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

export function StudentApplicationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState<StudentApplication>();
  const [vouchers, setVouchers] = useState<ApplicationVoucher[]>([]);
  const [payments, setPayments] = useState<ApplicationPayment[]>([]);
  const [error, setError] = useState('');
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [offers, setOffers] = useState<Awaited<ReturnType<typeof getMyAdmissionOffers>>>([]);
  const [lifecycleMessage, setLifecycleMessage] = useState('');
  const [lifecycleError, setLifecycleError] = useState('');
  const [enrollment, setEnrollment] = useState<Awaited<ReturnType<typeof getMyEnrollment>>>(null);
  const [studentPassword, setStudentPassword] = useState('');

  useEffect(() => {
    const applicationId = Number(id);
    if (!Number.isInteger(applicationId) || applicationId < 1) {
      setError('Invalid application.');
      return;
    }

    let active = true;
    Promise.all([
      getApplication(applicationId),
      getApplicationVouchers(applicationId),
      getApplicationPayments(applicationId),
      getMyAdmissionOffers(),
      getMyEnrollment(),
    ]).then(([savedApplication, savedVouchers, savedPayments, savedOffers, savedEnrollment]) => {
      if (!active) return;
      setApplication(savedApplication);
      setVouchers(savedVouchers);
      setPayments(savedPayments);
      setOffers(savedOffers);
      setEnrollment(savedEnrollment);
    }).catch((requestError: unknown) => {
      if (!active) return;
      if (isUnauthorizedError(requestError)) navigate(paths.student.login, { replace: true });
      else setError(getApiErrorMessage(requestError, 'The application could not be loaded.'));
    });

    return () => { active = false; };
  }, [id, navigate]);

  // Close the details modal with Escape
  useEffect(() => {
    if (!showDetailsModal) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setShowDetailsModal(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showDetailsModal]);

  if (error) return <p role="alert" className="rounded-md bg-red-50 p-4 text-red-800">{error}</p>;
  if (!application) return <p>Loading application…</p>;

  const corrections = (application.statusHistory ?? []).filter(
    (entry) => entry.newStatus === 'NEEDS_CORRECTION' && entry.remarks,
  );
  const currentVoucher = vouchers[0] ?? (application.voucher ? {
    id: 0,
    ...application.voucher,
    issueDate: '',
    dueDate: '',
  } : undefined);
  const canSubmitPaymentEvidence = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'NEEDS_CORRECTION'].includes(application.applicationStatus)
    && application.paymentStatus === 'UNPAID'
    && currentVoucher?.status === 'UNPAID';
  const requiredDocumentTypes = [...new Set([
    'PHOTOGRAPH',
    'SIGNATURE',
    ...(application.programAdmissionSession?.requiredDocuments ?? [])
      .filter((document) => document.required)
      .map((document) => document.documentType),
  ])];
  const requiredDocumentStatuses = requiredDocumentTypes.map((documentType) =>
    [...(application.documents ?? [])]
      .reverse()
      .find((document) => document.documentType === documentType)
      ?.verificationStatus ?? 'MISSING',
  );
  const requiredDocumentsVerified = requiredDocumentStatuses.every((status) => status === 'VERIFIED');
  const applicationFeeAmount = Number(
    application.voucher?.amount ?? application.programAdmissionSession?.applicationFee ?? 0,
  );

  // Student display name and photo — adjust the field names below if your
  // StudentApplication type exposes them under different keys.
  const studentName = application.student?.name ?? 'Applicant';
  const photograph = application.documents?.find((document) => document.documentType === 'PHOTOGRAPH');
  const studentPhoto = photograph?.previewDataUrl
    ?? photograph?.fileUrl
    ?? (photograph ? getStudentDocumentUrl(photograph.id) : undefined);

  const latestStatusEntry = application.statusHistory?.[application.statusHistory.length - 1];
  const isPaid = application.paymentStatus === 'PAID';
  const programmeName = application.programAdmissionSession?.program?.name
    ?? application.admissionSession?.name
    ?? 'Application';

  const timelineItems = getAdmissionTimelineItems({
    applicationStatus: application.applicationStatus,
    paymentStatus: application.paymentStatus,
    documentStatuses: (application.documents ?? []).map((document) => document.verificationStatus),
    requiredDocumentStatuses,
    paymentTiming: application.programAdmissionSession?.paymentTiming,
    submittedAt: application.submittedAt,
  });

  return (
    <div className="mx-auto max-w-5xl">
      {/* Welcome / profile card */}
      <Card className="overflow-hidden border-t-4 border-line p-0">
        <div className="flex items-center gap-4 p-6">
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-slate-200 text-slate-400">
            {studentPhoto ? (
              <img src={studentPhoto} alt={studentName} className="h-full w-full object-cover" />
            ) : (
              <CameraIcon />
            )}
          </div>
          <div>
            <p className="text-sm text-slate-500">Welcome back!</p>
            <p className="text-lg font-semibold text-primary">{studentName}</p>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Applicant</p>
          </div>
        </div>

        <div className="border-t border-slate-100 px-6 py-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary">Applications</p>
          <div className="flex flex-col gap-4 rounded-md bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-slate-900">{programmeName}</p>
              <p className="text-sm text-slate-500">{application.applicationNumber ?? `Application ${application.id}`}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => setShowDetailsModal(true)} className="rounded-md bg-primary px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover">VIEW</button>
                {application.applicationStatus === 'NEEDS_CORRECTION' ? (
                  <Link to={paths.student.applicationStep(1, application.id)} className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    REQUEST TO EDIT <LockIcon />
                  </Link>
                ) : (
                  <span className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-400">
                    REQUEST TO EDIT <LockIcon />
                  </span>
                )}
              </div>
            </div>

            <div className="flex gap-10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Application status</p>
                <span className="mt-1.5 inline-block rounded bg-primary px-2.5 py-1 text-xs font-medium text-white">
                  {getApplicationStatusLabel(application.applicationStatus)}
                </span>
                {latestStatusEntry?.changedAt && (
                  <p className="mt-1.5 text-xs text-success">{timeAgo(latestStatusEntry.changedAt)}</p>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Registration fees</p>
                <span className={`mt-1.5 inline-block rounded px-2.5 py-1 text-xs font-medium text-white ${isPaid ? 'bg-slate-700' : 'bg-amber-600'}`}>
                  {isPaid ? 'Invoice Paid' : 'Invoice Pending'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Timeline */}
      <div className="mt-6">
        <RoadmapCard title="Admission progress" description="Track each stage from submission through your admission decision" items={timelineItems} />
      </div>

      {application.applicationStatus !== 'DRAFT' && (
        <Card className="mt-6 border-primary/20 p-5">
          <CardTitle>Next step</CardTitle>
          {!requiredDocumentsVerified ? (
            <p className="mt-2 text-sm text-slate-600">
              Admissions staff must verify your required documents. Once verification is complete, the next step is to pay the application fee, if one is due.
            </p>
          ) : applicationFeeAmount <= 0 || ['PAID', 'WAIVED'].includes(application.paymentStatus) ? (
            <p className="mt-2 text-sm text-slate-600">
              Your documents are verified{applicationFeeAmount > 0 ? ' and your application fee is confirmed' : ' and no application fee is due'}. Admissions review is the next step.
            </p>
          ) : application.paymentStatus === 'PENDING_VERIFICATION' ? (
            <p role="status" className="mt-2 text-sm text-amber-800">
              Your documents are verified. Your payment receipt is awaiting administrator verification; admissions review continues after it is approved.
            </p>
          ) : canSubmitPaymentEvidence ? (
            <>
              <p className="mt-2 text-sm text-slate-600">
                Your documents are verified. Submit your application fee payment now; admissions review continues after payment is confirmed.
              </p>
              <Link
                to={paths.student.checkout(application.id)}
                className="mt-4 inline-flex rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
              >
                Pay application fee
              </Link>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-600">
              Your documents are verified. Contact the admissions office for the next payment step.
            </p>
          )}
        </Card>
      )}

      {/* Details modal — holds everything that used to be the Application,
          Uploaded documents, Fee voucher and Payments cards */}
      {showDetailsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShowDetailsModal(false)}>
          <div
            role="dialog"
            aria-modal="true"
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">Application details</p>
                <h2 className="text-xl font-semibold">{application.applicationNumber ?? `Application ${application.id}`}</h2>
              </div>
              <button type="button" onClick={() => setShowDetailsModal(false)} aria-label="Close" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                <CloseIcon />
              </button>
            </div>

            <section className="mb-6">
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Application</h3>
              <dl className="space-y-2 text-sm">
                <div><dt className="inline font-medium">Session: </dt><dd className="inline">{application.admissionSession?.name ?? '—'}</dd></div>
                <div><dt className="inline font-medium">Programme: </dt><dd className="inline">{application.programAdmissionSession?.program?.name ?? '—'}</dd></div>
                <div><dt className="inline font-medium">Submitted: </dt><dd className="inline">{application.submittedAt ? new Date(application.submittedAt).toLocaleDateString() : 'Not submitted'}</dd></div>
                <div><dt className="inline font-medium">Status: </dt><dd className="inline">{application.applicationStatus}</dd></div>
                <div><dt className="inline font-medium">Payment: </dt><dd className="inline">{application.paymentStatus}</dd></div>
              </dl>
            </section>

            <section className="mb-6">
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Uploaded documents</h3>
              <ul className="space-y-1.5 text-sm">
                {application.documents?.length
                  ? application.documents.map((document) => <li key={document.id}>{document.documentType} · {document.verificationStatus}</li>)
                  : <li className="text-slate-500">No documents uploaded.</li>}
              </ul>
            </section>

            <section className="mb-6">
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Fee voucher</h3>
              {currentVoucher ? (
                <dl className="space-y-2 text-sm">
                  <div><dt className="inline font-medium">Voucher: </dt><dd className="inline">{currentVoucher.voucherNumber}</dd></div>
                  <div><dt className="inline font-medium">Processing fee: </dt><dd className="inline">{currentVoucher.currency ?? ''} {currentVoucher.amount}</dd></div>
                  <div><dt className="inline font-medium">Status: </dt><dd className="inline">{currentVoucher.status}</dd></div>
                  {currentVoucher.issueDate && <div><dt className="inline font-medium">Issued: </dt><dd className="inline">{new Date(currentVoucher.issueDate).toLocaleDateString()}</dd></div>}
                  {currentVoucher.dueDate && <div><dt className="inline font-medium">Valid through: </dt><dd className="inline">{new Date(currentVoucher.dueDate).toLocaleDateString()}</dd></div>}
                </dl>
              ) : <p className="text-sm text-slate-500">A voucher will be available after submission.</p>}
            </section>

            <section>
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Payments</h3>
              {payments.length ? (
                <ul className="space-y-2 text-sm">
                  {payments.map((payment) => (
                    <li key={payment.id}>
                      Amount {payment.amount} · {payment.paymentMethod} · {payment.paymentStatus}
                      {payment.transactionReference ? ` · Ref ${payment.transactionReference}` : ''}
                      {payment.verificationRemarks ? <p className="mt-1 text-xs text-slate-500">Payment note: {payment.verificationRemarks}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-slate-500">No payment has been recorded.</p>}

              {canSubmitPaymentEvidence && (
                <div className="mt-4">
                  <p className="mb-3 text-sm text-slate-600">Use the configured bank instructions and submit a transfer receipt for administrator verification.</p>
                  <Link to={paths.student.checkout(application.id)} className="inline-flex rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-hover">
                    Submit bank payment evidence
                  </Link>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {(corrections.length > 0 || application.applicationStatus === 'NEEDS_CORRECTION') && (
        <Card className="mt-6 p-6">
          <CardTitle>Correction requests</CardTitle>
          {corrections.length ? <ul className="mt-4 space-y-3 text-sm">
            {corrections.map((entry, index) => (
              <li key={`${entry.changedAt ?? entry.newStatus}-${index}`} className="border-b pb-3 last:border-0">
                <p>{entry.remarks}</p>
                {entry.changedAt && <p className="mt-1 text-xs text-slate-500">{new Date(entry.changedAt).toLocaleDateString()}</p>}
              </li>
            ))}
          </ul> : <p className="mt-3 text-sm text-slate-500">Corrections were requested; no explanatory note was included.</p>}
          {application.applicationStatus === 'NEEDS_CORRECTION' && (
            <Link to={paths.student.applicationStep(1, application.id)} className="mt-4 inline-block text-primary underline">
              Correct and resubmit application
            </Link>
          )}
        </Card>
      )}

      <Card className="mt-6 p-6">
        <CardTitle>Admission offer and enrollment</CardTitle>
        {lifecycleError && <p role="alert" className="mt-3 text-sm text-red-700">{lifecycleError}</p>}
        {lifecycleMessage && <p role="status" className="mt-3 text-sm text-success">{lifecycleMessage}</p>}
        {!offers.length ? <p className="mt-3 text-sm text-slate-500">No admission offer has been issued.</p> : <ul className="mt-4 space-y-4">{offers.map((offer) => <li key={offer.id} className="rounded-md border p-4">
          <p className="font-medium">Offer {offer.status}</p><p className="text-sm text-slate-600">Respond by {new Date(offer.expiresAt).toLocaleString()}</p>
          {offer.status === 'ISSUED' && <div className="mt-3 flex gap-2"><button className="rounded bg-primary-hover px-3 py-2 text-sm text-white" onClick={async () => { try { await respondToAdmissionOffer(offer.id, 'ACCEPT'); setOffers(await getMyAdmissionOffers()); setLifecycleMessage('Offer accepted. Submit your enrollment for administrator approval.'); setLifecycleError(''); } catch (e) { setLifecycleError(getApiErrorMessage(e, 'Offer response failed.')); } }}>Accept offer</button><button className="rounded border px-3 py-2 text-sm" onClick={async () => { try { await respondToAdmissionOffer(offer.id, 'DECLINE'); setOffers(await getMyAdmissionOffers()); setLifecycleMessage('Offer declined.'); setLifecycleError(''); } catch (e) { setLifecycleError(getApiErrorMessage(e, 'Offer response failed.')); } }}>Decline offer</button></div>}
          {offer.status === 'ACCEPTED' && <button className="mt-3 rounded bg-primary-hover px-3 py-2 text-sm text-white" onClick={async () => { try { const enrollment = await requestEnrollment(offer.id); setLifecycleMessage(`Enrollment request status: ${enrollment.status}`); setLifecycleError(''); } catch (e) { setLifecycleError(getApiErrorMessage(e, 'Enrollment request failed.')); } }}>Request enrollment review</button>}
        </li>)}</ul>}
        {enrollment && <div className="mt-4 rounded-md bg-slate-50 p-4"><p className="font-medium">Enrollment: {enrollment.status}{enrollment.enrollmentNumber ? ` · ${enrollment.enrollmentNumber}` : ''}</p>{enrollment.status === 'PENDING_ACTIVATION' && <form className="mt-3 flex flex-wrap gap-2" onSubmit={async (event) => { event.preventDefault(); try { const result = await activateStudentAccount(studentPassword); setLifecycleMessage(`Student account activated · ${result.studentNumber}`); setEnrollment(await getMyEnrollment()); setStudentPassword(''); setLifecycleError(''); } catch (e) { setLifecycleError(getApiErrorMessage(e, 'Account activation failed.')); } }}><input type="password" autoComplete="new-password" minLength={10} required value={studentPassword} onChange={(event) => setStudentPassword(event.target.value)} className="rounded border px-3 py-2 text-sm" placeholder="Set separate student password" /><button className="rounded bg-primary-hover px-3 py-2 text-sm text-white">Activate student account</button></form>}</div>}
      </Card>

      <Card className="mt-6 p-6">
        <CardTitle>Notification history</CardTitle>
        {application.notifications?.length ? (
          <ul className="mt-4 space-y-3 text-sm">
            {application.notifications.map((notification) => (
              <li key={notification.id} className="border-b pb-3 last:border-0">
                <p className="font-medium">{notification.title}</p>
                <p className="mt-1 text-slate-600">{notification.message}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {notification.status === 'DISABLED' ? 'Preview disabled · not sent' : 'Email preview · not sent'} · {new Date(notification.createdAt).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-slate-500">No notification events have been recorded.</p>}
      </Card>
    </div>
  );
}
