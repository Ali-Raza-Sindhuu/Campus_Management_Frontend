import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { getApiErrorMessage } from '@/services/apiErrors';
import { ApplicantScholarshipsPanel } from '@/pages/student/ApplicantScholarshipsPanel';
import {
  getApplicantInternationalDetails,
  getInternationalApplications,
  internationalDetailsSchema,
  saveApplicantInternationalDetails,
  submitInternationalApplication,
  type InternationalDetails,
} from '@/services/internationalAdmissionsService';

type FormValues = { [Key in keyof InternationalDetails]: string };
const emptyValues: FormValues = {
  nationalityCountry: '',
  passportNumber: '',
  passportIssueDate: '',
  passportExpiryDate: '',
  passportIssuingCountry: '',
  countryOfResidence: '',
  visaStatus: 'NOT_STARTED',
  visaType: '',
  visaNumber: '',
  visaIssueDate: '',
  visaExpiryDate: '',
  equivalenceStatus: 'PENDING',
  equivalenceBody: 'NONE',
  equivalenceCertificateNumber: '',
  equivalenceDueDate: '',
  fundingSource: 'SELF',
  sponsorName: '',
};
const input = 'mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm';

export function InternationalApplicationPage() {
  const client = useQueryClient();
  const applications = useQuery({ queryKey: ['international-applications'], queryFn: getInternationalApplications });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [form, setForm] = useState<FormValues>(emptyValues);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const currentApplication = useMemo(
    () => applications.data?.find((application) => application.id === selectedId),
    [applications.data, selectedId],
  );
  const details = useQuery({
    queryKey: ['applicant-international-details', selectedId],
    queryFn: () => {
      if (selectedId === null) throw new Error('Select an international application first.');
      return getApplicantInternationalDetails(selectedId);
    },
    enabled: selectedId !== null,
  });

  useEffect(() => {
    if (selectedId === null && applications.data?.length) setSelectedId(applications.data[0].id);
  }, [applications.data, selectedId]);

  useEffect(() => {
    if (!details.data) return;
    setForm({ ...emptyValues, ...toFormValues(details.data) });
  }, [details.data]);

  const save = useMutation({
    mutationFn: async () => {
      if (selectedId === null) throw new Error('Select an international application first.');
      const payload = internationalDetailsSchema.safeParse(toPayload(form));
      if (!payload.success) {
        setErrors(payload.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`));
        throw new Error('Please correct the highlighted international application details.');
      }
      setErrors([]);
      return saveApplicantInternationalDetails(selectedId, payload.data);
    },
    onSuccess: async () => {
      setNotice('International application draft saved.');
      await client.invalidateQueries({ queryKey: ['applicant-international-details', selectedId] });
    },
    onError: (cause) => {
      if (!(cause instanceof Error && cause.message.startsWith('Please correct'))) {
        setErrors([getApiErrorMessage(cause, 'Draft could not be saved.')]);
      }
    },
  });
  const submit = useMutation({
    mutationFn: () => {
      if (selectedId === null) throw new Error('Select an international application first.');
      return submitInternationalApplication(selectedId);
    },
    onSuccess: async () => {
      setNotice('Application submitted for review.');
      await client.invalidateQueries({ queryKey: ['international-applications'] });
    },
    onError: (cause) => setErrors([getApiErrorMessage(cause, 'Application could not be submitted.')]),
  });

  function update<Key extends keyof FormValues>(key: Key, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors([]);
    setNotice('');
  }

  if (applications.isPending) return <p className="rounded-xl border bg-white p-6 text-sm text-slate-500">Loading international applications…</p>;
  if (applications.isError) return <ErrorBanner message={getApiErrorMessage(applications.error, 'International applications are unavailable.')} />;
  if (!applications.data?.length) return <section className="rounded-xl border border-slate-200 bg-white p-6"><h1 className="text-xl font-bold">International application</h1><p className="mt-2 text-sm text-slate-600">No international application is linked to this account yet.</p><Link className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white" to="/student/applications/new/1">Start an application</Link></section>;

  return <section className="mx-auto max-w-5xl space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
    <header><p className="text-xs font-bold uppercase tracking-widest text-primary">Applicant self service</p><h1 className="mt-1 text-2xl font-bold text-slate-900">International application</h1><p className="mt-2 text-sm text-slate-600">Save your international applicant details as a draft, then submit them for review.</p></header>
    {applications.data.length > 1 && <label className="block max-w-md text-xs font-semibold text-slate-600">Application<select className={input} value={selectedId ?? ''} onChange={(event) => setSelectedId(Number(event.target.value))}>{applications.data.map((application) => <option key={application.id} value={application.id}>{application.applicationNumber ?? `Application #${application.id}`} · {application.applicationStatus}</option>)}</select></label>}
    {currentApplication && <p className="text-xs text-slate-500">{currentApplication.applicationNumber ?? `Application #${currentApplication.id}`} · {currentApplication.applicationStatus}</p>}
    {details.isError && <ErrorBanner message={getApiErrorMessage(details.error, 'Unable to load saved international details.')} />}
    {errors.length > 0 && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"><div className="flex items-center gap-2 font-semibold"><AlertCircle className="size-4" /> Please review these fields</div><ul className="mt-2 list-inside list-disc">{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
    {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    <fieldset disabled={details.isPending || save.isPending || submit.isPending || ['SUBMITTED', 'UNDER_REVIEW', 'VERIFIED', 'ELIGIBLE', 'OFFERED', 'ENROLLED'].includes(currentApplication?.applicationStatus ?? '')} className="space-y-5 disabled:opacity-70">
      <div><h2 className="font-bold">Passport and nationality</h2><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <TextField label="Nationality country (ISO 2-letter code)" value={form.nationalityCountry} onChange={(value) => update('nationalityCountry', value.toUpperCase())} />
        <TextField label="Passport number" value={form.passportNumber} onChange={(value) => update('passportNumber', value)} />
        <TextField label="Passport issuing country (ISO code)" value={form.passportIssuingCountry} onChange={(value) => update('passportIssuingCountry', value.toUpperCase())} />
        <TextField label="Country of residence (ISO code)" value={form.countryOfResidence} onChange={(value) => update('countryOfResidence', value.toUpperCase())} />
        <TextField label="Passport issue date" type="date" value={form.passportIssueDate} onChange={(value) => update('passportIssueDate', value)} />
        <TextField label="Passport expiry date" type="date" value={form.passportExpiryDate} onChange={(value) => update('passportExpiryDate', value)} />
      </div></div>
      <div className="border-t pt-4"><h2 className="font-bold">Visa details</h2><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <SelectField label="Visa status" value={form.visaStatus} onChange={(value) => update('visaStatus', value)} options={['NOT_REQUIRED', 'NOT_STARTED', 'APPLIED', 'ISSUED', 'REFUSED', 'EXPIRED']} />
        <TextField label="Visa type" value={form.visaType} onChange={(value) => update('visaType', value)} />
        <TextField label="Visa number" value={form.visaNumber} onChange={(value) => update('visaNumber', value)} />
        <TextField label="Visa issue date" type="date" value={form.visaIssueDate} onChange={(value) => update('visaIssueDate', value)} />
        <TextField label="Visa expiry date" type="date" value={form.visaExpiryDate} onChange={(value) => update('visaExpiryDate', value)} />
      </div></div>
      <div className="border-t pt-4"><h2 className="font-bold">Qualification equivalence</h2><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <SelectField label="Equivalence status" value={form.equivalenceStatus} onChange={(value) => update('equivalenceStatus', value)} options={['NOT_REQUIRED', 'PENDING', 'SUBMITTED', 'VERIFIED', 'REJECTED']} />
        <SelectField label="Equivalence body" value={form.equivalenceBody} onChange={(value) => update('equivalenceBody', value)} options={['NONE', 'IBCC', 'HEC']} />
        <TextField label="Certificate number" value={form.equivalenceCertificateNumber} onChange={(value) => update('equivalenceCertificateNumber', value)} />
        <TextField label="Equivalence due date" type="date" value={form.equivalenceDueDate} onChange={(value) => update('equivalenceDueDate', value)} />
      </div></div>
      <div className="border-t pt-4"><h2 className="font-bold">Funding</h2><div className="mt-3 grid gap-3 sm:grid-cols-2">
        <SelectField label="Funding source" value={form.fundingSource} onChange={(value) => update('fundingSource', value)} options={['SELF', 'FAMILY', 'GOVERNMENT_SCHOLARSHIP', 'EMBASSY', 'EMPLOYER', 'OTHER']} />
        <TextField label="Sponsor name (if applicable)" value={form.sponsorName} onChange={(value) => update('sponsorName', value)} />
      </div></div>
    </fieldset>
    <div className="flex flex-wrap gap-2 border-t pt-4">
      <button type="button" disabled={save.isPending || details.isPending} onClick={() => save.mutate()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{save.isPending ? 'Saving draft…' : 'Save draft'}</button>
      <button type="button" disabled={submit.isPending || save.isPending || !details.data || ['SUBMITTED', 'UNDER_REVIEW', 'VERIFIED', 'ELIGIBLE', 'OFFERED', 'ENROLLED'].includes(currentApplication?.applicationStatus ?? '')} onClick={() => submit.mutate()} className="rounded-lg border border-primary px-4 py-2 text-sm font-semibold text-primary disabled:opacity-50">{submit.isPending ? 'Submitting…' : 'Submit application'}</button>
    </div>
    {selectedId !== null && <ApplicantScholarshipsPanel applicationId={selectedId} />}
  </section>;
}

function toPayload(form: FormValues): unknown {
  return {
    ...form,
    passportNumber: form.passportNumber.trim(),
    visaType: form.visaType.trim() || null,
    visaNumber: form.visaNumber.trim() || null,
    visaIssueDate: form.visaIssueDate || null,
    visaExpiryDate: form.visaExpiryDate || null,
    equivalenceCertificateNumber: form.equivalenceCertificateNumber.trim() || null,
    equivalenceDueDate: form.equivalenceDueDate || null,
    sponsorName: form.sponsorName.trim() || null,
  };
}

function toFormValues(value: InternationalDetails): Partial<FormValues> {
  return {
    nationalityCountry: value.nationalityCountry,
    passportNumber: value.passportNumber,
    passportIssueDate: value.passportIssueDate,
    passportExpiryDate: value.passportExpiryDate,
    passportIssuingCountry: value.passportIssuingCountry,
    countryOfResidence: value.countryOfResidence,
    visaStatus: value.visaStatus,
    visaType: value.visaType ?? '',
    visaNumber: value.visaNumber ?? '',
    visaIssueDate: value.visaIssueDate ?? '',
    visaExpiryDate: value.visaExpiryDate ?? '',
    equivalenceStatus: value.equivalenceStatus,
    equivalenceBody: value.equivalenceBody,
    equivalenceCertificateNumber: value.equivalenceCertificateNumber ?? '',
    equivalenceDueDate: value.equivalenceDueDate ?? '',
    fundingSource: value.fundingSource,
    sponsorName: value.sponsorName ?? '',
  };
}

function TextField({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return <label className="text-xs font-semibold text-slate-600">{label}<input className={input} type={type} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return <label className="text-xs font-semibold text-slate-600">{label}<select className={input} value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option} value={option}>{option.replaceAll('_', ' ')}</option>)}</select></label>;
}

function ErrorBanner({ message }: { message: string }) {
  return <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"><AlertCircle className="mt-0.5 size-4 shrink-0" />{message}</div>;
}
