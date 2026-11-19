import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getCurrentAdmission } from '@/services/authService';
import { isDemoMode } from '@/lib/dataMode';
import { university } from '@/data/university';
import { getApplicationPayments, getMyApplications } from '@/services/studentAdmissionService';
import { getApiErrorMessage, isUnauthorizedError } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import type { ApplicationDocument, ApplicationPayment, StudentApplication } from '@/types/admission';
import { AdmissionStepper } from './AdmissionStepper';

const stepLabel: Record<number, string> = {
  1: 'Personal and guardian information',
  2: 'Photograph and signature',
  3: 'Academic records',
  4: 'Programme selection and fee',
  5: 'Supporting documents',
};

function display(value: unknown): string {
  if (value === null || value === undefined || String(value).trim() === '') return 'Not provided';
  return String(value);
}

function SummaryField({ label, value, missing = false, optional = false }: { label: string; value: unknown; missing?: boolean; optional?: boolean }) {
  const isEmpty = value === null || value === undefined || String(value).trim() === '';
  const isMissing = !optional && (missing || isEmpty);
  return (
    <div className="min-w-0 border-b border-slate-900/10 py-2.5">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className={`mt-1 break-words text-sm ${isMissing ? 'font-medium text-amber-800' : isEmpty ? 'text-slate-500' : 'text-slate-950'}`}>
        {isMissing ? 'Missing — complete this field' : display(value)}
      </dd>
    </div>
  );
}

function Section({ title, step, onEdit, children }: {
  title: string;
  step?: number;
  onEdit?: (step: number) => void;
  children: React.ReactNode;
}) {
  return (
    <section className="break-inside-avoid border-t-2 border-primary/70 pt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
        {step && onEdit && (
          <button type="button" onClick={() => onEdit(step)} className="text-sm font-medium text-primary underline underline-offset-2">
            Edit {stepLabel[step]}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function isUploaded(document: ApplicationDocument | undefined): boolean {
  return Boolean(document && document.verificationStatus !== 'REJECTED' && document.verificationStatus !== 'CORRECTION_REQUIRED');
}

export function Step6ReviewApplicationPage({ draftId }: { draftId: number | undefined }) {
  const navigate = useNavigate();
  const [application, setApplication] = useState<StudentApplication | null>(null);
  const [payments, setPayments] = useState<ApplicationPayment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [paymentsLoadError, setPaymentsLoadError] = useState('');
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [declared, setDeclared] = useState(false);
  const [formError, setFormError] = useState('');
  const [continuing, setContinuing] = useState(false);

  useEffect(() => {
    let active = true;
    if (!draftId) {
      setLoading(false);
      return () => { active = false; };
    }

    Promise.all([getMyApplications(), getCurrentAdmission()])
      .then(([applications, current]) => {
        if (!active) return;
        const selected = applications.find((item) => item.id === draftId);
        if (!selected) {
          setLoadError('This application could not be found in your account.');
          return;
        }
        setApplication(selected);
        setApplicantName(selected.student?.name ?? current.account.name);
        setApplicantEmail(selected.student?.email ?? current.account.email);
        getApplicationPayments(selected.id)
          .then((paymentRecords) => {
            if (active) setPayments(paymentRecords);
          })
          .catch((requestError: unknown) => {
            if (!active) return;
            if (isUnauthorizedError(requestError)) navigate(paths.student.login, { replace: true });
            else setPaymentsLoadError(getApiErrorMessage(requestError, 'Payment history could not be loaded.'));
          })
          .finally(() => {
            if (active) setPaymentsLoading(false);
          });
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        if (isUnauthorizedError(requestError)) navigate(paths.student.login, { replace: true });
        else setLoadError(getApiErrorMessage(requestError, 'Your application could not be loaded.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [draftId, navigate]);

  const profile = {
    ...(application?.student?.studentProfile ?? {}),
    ...(application?.applicantProfile ?? {}),
  };
  const guardian = {
    ...(application?.student?.guardians?.[0] ?? {}),
    ...(application?.applicantGuardian ?? {}),
  };
  const academics = application?.academicRecords ?? [];
  const documents = application?.documents ?? [];
  const photo = [...documents].reverse().find((document) => document.documentType === 'PHOTOGRAPH');
  const signature = [...documents].reverse().find((document) => document.documentType === 'SIGNATURE');
  const requiredDocuments = application?.programAdmissionSession?.requiredDocuments ?? [];
  const requiredQualifications = application?.programAdmissionSession?.requiredQualifications ?? [];

  const missingFields = useMemo(() => {
    if (!application) return [];
    const missing: Array<{ label: string; step: number }> = [];
    const add = (label: string, value: unknown, step: number) => {
      if (value === undefined || value === null || String(value).trim() === '') missing.push({ label, step });
    };

    add('Admission session', application.admissionSession?.name, 4);
    add('Programme', application.programAdmissionSession?.program?.name, 4);

    if (isDemoMode) {
      add('First name', profile?.firstName, 1);
      add('Last name', profile?.lastName, 1);
      add('Email address', applicantEmail || profile?.email, 1);
      add('Phone number', application.student?.phone || profile?.phone, 1);
      add('Gender', profile?.gender, 1);
      add('Nationality', profile?.nationality, 1);
      add('City', profile?.city, 1);
      add('State / province', profile?.stateProvince, 1);
      add('Postal code', profile?.postalCode, 1);
      add('Country', profile?.country, 1);
    }
    add('Date of birth', profile?.dateOfBirth, 1);
    add('CNIC / B-Form', profile?.cnic, 1);
    add('Present address', profile?.address, 1);
    add('Guardian name', guardian?.guardianName, 1);
    add('Guardian relationship', guardian?.relationship, 1);
    add('Guardian phone', guardian?.phone, 1);

    if (!requiredQualifications.length) {
      missing.push({ label: 'Programme academic requirements are not configured', step: 4 });
    }
    for (const qualification of requiredQualifications) {
      const record = academics.find((item) => item.qualificationLevel === qualification);
      if (!record) {
        missing.push({ label: `${qualification} academic record`, step: 3 });
        continue;
      }
      add(`${qualification}: institution`, record.institutionName, 3);
      add(`${qualification}: board / university`, record.board, 3);
      add(`${qualification}: passing year`, record.passingYear, 3);
      add(`${qualification}: obtained marks`, record.obtainedMarks, 3);
      add(`${qualification}: total marks`, record.totalMarks, 3);
    }

    for (const requirement of requiredDocuments.filter((item) => item.required)) {
      const matching = documents.find((document) => document.documentType === requirement.documentType);
      if (!isUploaded(matching)) missing.push({ label: `${requirement.documentType.replaceAll('_', ' ')} document`, step: requirement.documentType === 'PHOTOGRAPH' || requirement.documentType === 'SIGNATURE' ? 2 : 5 });
    }
    return missing;
  }, [application, applicantEmail, academics, documents, guardian, profile, requiredDocuments, requiredQualifications]);

  function goToStep(step: number) {
    if (draftId) navigate(paths.student.applicationStep(step, draftId));
  }

  function handleContinue() {
    setFormError('');
    if (missingFields.length) {
      setFormError('Complete the mandatory information listed below before proceeding to submission.');
      return;
    }
    if (!declared) {
      setFormError('Please confirm the declaration before continuing.');
      return;
    }
    if (!draftId) {
      setFormError('No saved application was found. Return to Step 1 to begin.');
      return;
    }
    setContinuing(true);
    navigate(paths.student.applicationStep(7, draftId));
  }

  if (loading) return <p role="status" className="py-12 text-center text-sm text-slate-500">Loading your saved application…</p>;
  if (!draftId || loadError || !application) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
          {loadError || 'No saved application was found. Complete Step 1 and save your application before reviewing it.'}
        </div>
        <button type="button" onClick={() => goToStep(1)} className="mt-4 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-white">Go to Step 1</button>
      </div>
    );
  }

  const program = application.programAdmissionSession?.program;
  const requiredPhoto = requiredDocuments.some((document) => document.documentType === 'PHOTOGRAPH' && document.required);
  const requiredSignature = requiredDocuments.some((document) => document.documentType === 'SIGNATURE' && document.required);

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6">
        <AdmissionStepper currentStep={6} />
      </div>
      {formError && <p role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">{formError}</p>}

      <article className="border border-slate-900/10 bg-white px-5 py-6 shadow-sm sm:px-10 sm:py-10 print:border-0 print:p-0 print:shadow-none">
        <header className="border-b-2 border-primary pb-6">
          <div className="flex flex-col-reverse gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <div role="img" aria-label={`${university.name} logo`} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-primary text-xl font-bold text-primary">
                {university.logo.text}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">University admission application</p>
                <h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">{university.name}</h1>
              </div>
            </div>
            <div className="flex w-full shrink-0 items-start gap-4 sm:w-auto sm:flex-col sm:items-end">
              <div className="flex h-28 w-24 shrink-0 items-center justify-center overflow-hidden border border-slate-900/15 bg-slate-50 sm:h-32 sm:w-28">
                {(photo?.previewDataUrl || photo?.fileUrl) ? (
                  <img src={photo.previewDataUrl ?? photo.fileUrl} alt="Applicant photograph" className="h-full w-full object-cover" />
                ) : (
                  <span className="px-2 text-center text-xs text-slate-500">Applicant photograph {photo ? 'unavailable' : 'not uploaded'}</span>
                )}
              </div>
              <div className="text-sm sm:text-right">
                <p className="font-semibold">{application.applicationNumber ?? `Draft application ${application.id}`}</p>
                <p className="mt-1 text-slate-600">{application.admissionSession?.name ?? 'Admission session not selected'}</p>
              </div>
            </div>
          </div>
          <div className="mt-5 grid gap-x-8 sm:grid-cols-2">
            <p className="text-sm"><span className="font-medium">Applicant: </span>{display(applicantName)}</p>
            <p className="mt-1 text-sm sm:mt-0"><span className="font-medium">Application status: </span>{application.applicationStatus}</p>
          </div>
          <p className="mt-2 text-xs text-slate-500">Review each section carefully. Only information saved to this application record is displayed.</p>
        </header>

        <div className="mt-7 space-y-8">
          {missingFields.length > 0 && (
            <section aria-labelledby="missing-information-heading" className="rounded-md border border-amber-300 bg-amber-50 p-4">
              <h2 id="missing-information-heading" className="font-semibold text-amber-950">Mandatory information to complete ({missingFields.length})</h2>
              <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                {missingFields.map((field) => (
                  <li key={`${field.step}-${field.label}`} className="flex items-center justify-between gap-3 text-amber-950">
                    <span>{field.label}</span>
                    <button type="button" onClick={() => goToStep(field.step)} className="shrink-0 font-medium underline">Edit Step {field.step}</button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Section title="1. Personal information" step={1} onEdit={goToStep}>
            <dl className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              <SummaryField label="Full name" value={[profile?.firstName, profile?.middleName, profile?.lastName].filter(Boolean).join(' ') || applicantName} />
              <SummaryField label="Father's name" value={profile?.fatherName} />
              <SummaryField label="Email address" value={applicantEmail || profile?.email} />
              <SummaryField label="Phone number" value={application.student?.phone || profile?.phone} />
              <SummaryField label="Date of birth" value={profile?.dateOfBirth} />
              <SummaryField label="Gender" value={profile?.gender} />
              <SummaryField label="Nationality" value={profile?.nationality} />
              <SummaryField label="CNIC / B-Form" value={profile?.cnic} />
              <SummaryField label="Present address" value={profile?.address} />
              <SummaryField label="Permanent address" value={profile?.permanentAddress} optional />
              <SummaryField label="City" value={profile?.city} />
              <SummaryField label="State / province" value={profile?.stateProvince} />
              <SummaryField label="Postal code" value={profile?.postalCode} />
              <SummaryField label="Country" value={profile?.country} />
            </dl>
          </Section>

          <Section title="2. Guardian information" step={1} onEdit={goToStep}>
            <dl className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              <SummaryField label="Guardian name" value={guardian?.guardianName} />
              <SummaryField label="Relationship" value={guardian?.relationship} />
              <SummaryField label="Phone" value={guardian?.phone} />
              <SummaryField label="Address" value={guardian?.address} optional />
              <SummaryField label="Occupation" value={guardian?.occupation} optional />
            </dl>
          </Section>

          <Section title="3. Photograph and signature" step={2} onEdit={goToStep}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-3 rounded-md border border-slate-900/10 p-3 text-sm">
                <span>Photograph {requiredPhoto ? '(required)' : '(optional)'}</span>
                <span className={photo && isUploaded(photo) ? 'font-medium text-success' : requiredPhoto ? 'font-medium text-amber-800' : 'text-slate-500'}>
                  {photo ? photo.verificationStatus : 'Not uploaded'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-md border border-slate-900/10 p-3 text-sm">
                <span>Signature {requiredSignature ? '(required)' : '(optional)'}</span>
                <span className={signature && isUploaded(signature) ? 'font-medium text-success' : requiredSignature ? 'font-medium text-amber-800' : 'text-slate-500'}>
                  {signature ? signature.verificationStatus : 'Not uploaded'}
                </span>
              </div>
            </div>
          </Section>

          <Section title="4. Academic records" step={3} onEdit={goToStep}>
            {academics.length ? (
              <div className="space-y-4">
                {academics.map((record, index) => (
                  <div key={`${record.qualificationLevel}-${index}`} className="rounded-md border border-slate-900/10 p-4">
                    <h3 className="font-semibold">{record.qualificationLevel}</h3>
                    <dl className="mt-2 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
                      <SummaryField label="Institution" value={record.institutionName} />
                      <SummaryField label="Board / university" value={record.board} />
                      <SummaryField label="Roll number" value={record.rollNumber} optional />
                      <SummaryField label="Passing year" value={record.passingYear} />
                      <SummaryField label="Obtained marks" value={record.obtainedMarks} />
                      <SummaryField label="Total marks" value={record.totalMarks} />
                      <SummaryField label="Grade / percentage" value={record.grade} />
                    </dl>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm font-medium text-amber-800">No academic records are saved.</p>}
          </Section>

          <Section title="5. Programme selection and payment" step={4} onEdit={goToStep}>
            <dl className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              <SummaryField label="Admission session" value={application.admissionSession?.name} />
              <SummaryField label="Programme" value={program?.name} />
              <SummaryField label="Department" value={program?.department?.name} />
              <SummaryField label="Degree" value={program?.degree?.name} />
              <SummaryField label="Application status" value={application.applicationStatus} />
              <SummaryField label="Payment status" value={application.paymentStatus} />
              <SummaryField label="Voucher number" value={application.voucher?.voucherNumber} />
              <SummaryField label="Processing fee" value={application.voucher ? `${application.voucher.currency ?? ''} ${application.voucher.amount}` : undefined} />
              <SummaryField label="Voucher status" value={application.voucher?.status} />
              <SummaryField label="Submission date" value={application.submittedAt ? new Date(application.submittedAt).toLocaleString() : undefined} />
            </dl>
            {paymentsLoading ? (
              <p role="status" className="mt-3 text-sm text-slate-500">Loading payment history…</p>
            ) : paymentsLoadError ? (
              <p role="alert" className="mt-3 text-sm text-red-700">{paymentsLoadError}</p>
            ) : payments.length ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <caption className="mb-2 text-left font-medium">Payment history</caption>
                  <thead><tr className="border-b text-xs text-slate-500"><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Method</th><th className="py-2 pr-3">Reference</th><th className="py-2">Status</th></tr></thead>
                  <tbody>{payments.map((payment) => (
                    <tr key={payment.id} className="border-b last:border-0">
                      <td className="py-2 pr-3">{payment.createdAt ? new Date(payment.createdAt).toLocaleDateString() : 'Not recorded'}</td>
                      <td className="py-2 pr-3">{display(payment.paymentMethod)}</td>
                      <td className="py-2 pr-3">{display(payment.transactionReference)}</td>
                      <td className="py-2">{payment.paymentStatus}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className="mt-3 text-sm text-slate-500">No payment transactions have been recorded for this application.</p>}
          </Section>

          <Section title="6. Uploaded supporting documents" step={5} onEdit={goToStep}>
            {documents.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[440px] text-left text-sm">
                  <thead><tr className="border-b text-xs text-slate-500"><th className="py-2 pr-3">Document</th><th className="py-2 pr-3">File</th><th className="py-2 pr-3">Uploaded</th><th className="py-2">Verification</th></tr></thead>
                  <tbody>{documents.map((document) => (
                    <tr key={document.id} className="border-b last:border-0">
                      <td className="py-2 pr-3">{document.documentType.replaceAll('_', ' ')}</td>
                      <td className="py-2 pr-3">{display(document.originalFilename)}</td>
                      <td className="py-2 pr-3">{document.uploadedAt ? new Date(document.uploadedAt).toLocaleDateString() : 'Not recorded'}</td>
                      <td className="py-2">{document.verificationStatus}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className="text-sm font-medium text-amber-800">No supporting documents are saved.</p>}
            <Link to={`${paths.student.applicationDetails(application.id)}#documents`} className="mt-3 inline-block text-sm text-primary underline">View uploaded documents</Link>
          </Section>

          <Section title="7. Declaration">
            <label className="flex items-start gap-3 text-sm leading-relaxed text-slate-600">
              <input type="checkbox" checked={declared} onChange={(event) => setDeclared(event.target.checked)} className="mt-1 h-4 w-4 accent-brand" />
              <span>I declare that the information shown in this application is accurate and complete to the best of my knowledge, and I understand that submitted information may be reviewed by the university.</span>
            </label>
          </Section>
        </div>
      </article>

      <div className="mt-5 flex flex-col-reverse gap-3 border-t border-slate-900/10 pt-5 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <button type="button" onClick={() => goToStep(5)} className="rounded-md border border-slate-900/15 px-5 py-2.5 text-sm font-medium">Previous</button>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {missingFields.length > 0 && <span className="text-sm text-amber-800">Complete {missingFields.length} mandatory item(s) to continue.</span>}
          <button type="button" onClick={handleContinue} disabled={continuing || missingFields.length > 0} className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50">
            {continuing ? 'Continuing…' : 'Continue to submission'}
          </button>
        </div>
      </div>
    </div>
  );
}
