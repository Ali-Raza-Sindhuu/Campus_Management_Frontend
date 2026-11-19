import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardTitle } from '@/components/ui/card';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getAdmissionOptions } from '@/services/studentAdmissionService';
import {
  getMyInternationalApplications,
  saveInternationalApplication,
  submitInternationalApplication,
} from '@/services/internationalAdmissionsService';
import { paths } from '@/routes/paths';
import type { InternationalApplication, InternationalApplicationData } from '@/types/international';

const queryKey = ['international-student-application'];
const documentRequirements = ['Passport', 'Academic transcripts', 'Certificates', 'Photograph'];

const emptyData: InternationalApplicationData = {
  nationality: '',
  countryOfResidence: '',
  passportNumber: '',
  passportExpiryDate: '',
  internationalEmail: '',
  internationalPhone: '',
  institutionName: '',
  institutionCountry: '',
  qualificationType: '',
  gradingSystem: '',
  academicResults: '',
  englishProficiency: '',
  languageTestDetails: '',
  admissionSessionId: 0,
  programAdmissionSessionId: 0,
  equivalenceDocumentation: '',
  sponsorshipDetails: '',
  fundingInformation: '',
  visaDocumentation: '',
  documents: [],
};

function Field({ label, value, onChange, required = false, type = 'text' }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input type={type} required={required} value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-md border border-slate-900/15 px-3 py-2 font-normal" />
    </label>
  );
}

export function InternationalApplicationPage() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn: async () => Promise.all([getAdmissionOptions(), getMyInternationalApplications()]),
    retry: false,
  });
  const [values, setValues] = useState<InternationalApplicationData>(emptyData);
  const [savedId, setSavedId] = useState<number>();
  const [savedApplication, setSavedApplication] = useState<InternationalApplication>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const options = query.data?.[0] ?? [];
  const currentApplication = query.data?.[1].find((item) => item.status === 'DRAFT') ?? query.data?.[1][0];
  const selectableSessions = useMemo(() => options.filter((option) => option.status === 'OPEN'), [options]);
  const selectedSession = selectableSessions.find((option) => option.id === values.admissionSessionId) ?? selectableSessions[0];
  const selectedPrograms = selectedSession?.programs.filter((program) => program.isAvailable !== false) ?? [];

  useEffect(() => {
    if (currentApplication) {
      setSavedId(currentApplication.id);
      setSavedApplication(currentApplication);
      setValues(currentApplication.data);
      return;
    }
    if (selectableSessions[0]) {
      setValues((current) => ({
        ...current,
        admissionSessionId: current.admissionSessionId || selectableSessions[0].id,
        programAdmissionSessionId: current.programAdmissionSessionId || selectableSessions[0].programs[0]?.id || 0,
      }));
    }
  }, [currentApplication, selectableSessions]);

  function setField<K extends keyof InternationalApplicationData>(key: K, value: InternationalApplicationData[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function save(submit: boolean) {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const saved = await saveInternationalApplication(values, savedId);
      setSavedId(saved.id);
      if (submit) {
        const result = await submitInternationalApplication(saved.id);
        setSavedApplication(result);
        setMessage('Your illustrative international application was submitted.');
      } else {
        setSavedApplication(saved);
        setMessage('Draft saved in this browser.');
      }
      await queryClient.invalidateQueries({ queryKey });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'The international application could not be saved.'));
    } finally {
      setSaving(false);
    }
  }

  if (query.isLoading) return <p role="status">Loading international application…</p>;
  if (query.isError) return <p role="alert" className="rounded-md bg-red-50 p-4 text-red-800">{getApiErrorMessage(query.error, 'International applications could not be loaded.')}</p>;

  if (savedApplication && savedApplication.status !== 'DRAFT') {
    return (
      <div>
        <p className="text-sm text-slate-500">International application tracking</p>
        <h1 className="mt-1 text-3xl font-semibold">{savedApplication.applicationNumber}</h1>
        <Card className="mt-6">
          <CardTitle>University application status: {savedApplication.status.replaceAll('_', ' ')}</CardTitle>
          <dl className="mt-4 space-y-3 text-sm">
            <div><dt className="inline font-medium">Programme: </dt><dd className="inline">{options.flatMap((session) => session.programs).find((program) => program.id === savedApplication.data.programAdmissionSessionId)?.program?.name ?? 'Not listed'}</dd></div>
            <div><dt className="inline font-medium">Credential equivalence: </dt><dd className="inline">{savedApplication.equivalenceStatus}</dd></div>
            <div><dt className="inline font-medium">External visa status: </dt><dd className="inline">{savedApplication.externalVisaStatus}</dd></div>
          </dl>
          <p className="mt-4 border-t border-slate-900/10 pt-4 text-sm text-slate-600">
            University admission review does not determine credential equivalence or visa outcomes. Contact the relevant external authorities for those procedures; a visa is never guaranteed.
          </p>
          <Link to={paths.student.dashboard} className="mt-4 inline-block text-sm text-primary underline">Back to student dashboard</Link>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-slate-500"><Link to={paths.internationalStudents} className="underline">International admissions</Link> / Application</p>
      <h1 className="mt-2 text-3xl font-semibold">International student application</h1>
      <p className="mt-2 text-sm text-slate-600">Complete the applicable sections. All entries and uploads in demo mode must be fictional and remain in this browser.</p>
      <form className="mt-6 space-y-6" onSubmit={(event) => { event.preventDefault(); void save(true); }}>
        <Card>
          <CardTitle>Personal information</CardTitle>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Nationality" value={values.nationality} onChange={(value) => setField('nationality', value)} required />
            <Field label="Country of residence" value={values.countryOfResidence} onChange={(value) => setField('countryOfResidence', value)} required />
            <Field label="Passport number" value={values.passportNumber} onChange={(value) => setField('passportNumber', value)} required />
            <Field label="Passport expiry date" type="date" value={values.passportExpiryDate} onChange={(value) => setField('passportExpiryDate', value)} required />
            <Field label="International email" type="email" value={values.internationalEmail} onChange={(value) => setField('internationalEmail', value)} required />
            <Field label="International phone" value={values.internationalPhone} onChange={(value) => setField('internationalPhone', value)} required />
          </div>
        </Card>

        <Card>
          <CardTitle>Academic information</CardTitle>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Previous institution" value={values.institutionName} onChange={(value) => setField('institutionName', value)} required />
            <Field label="Institution country" value={values.institutionCountry} onChange={(value) => setField('institutionCountry', value)} required />
            <Field label="Qualification type" value={values.qualificationType} onChange={(value) => setField('qualificationType', value)} required />
            <Field label="Grading system" value={values.gradingSystem} onChange={(value) => setField('gradingSystem', value)} required />
            <label className="block text-sm font-medium sm:col-span-2">Academic results
              <textarea required rows={3} value={values.academicResults} onChange={(event) => setField('academicResults', event.target.value)} className="mt-1 w-full rounded-md border border-slate-900/15 p-3 font-normal" />
            </label>
          </div>
        </Card>

        <Card>
          <CardTitle>Language information (if required)</CardTitle>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="English proficiency" value={values.englishProficiency} onChange={(value) => setField('englishProficiency', value)} />
            <Field label="Language test details (if applicable)" value={values.languageTestDetails} onChange={(value) => setField('languageTestDetails', value)} />
          </div>
        </Card>

        <Card>
          <CardTitle>Programme selection</CardTitle>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">Admission session
              <select required value={selectedSession?.id ?? ''} onChange={(event) => {
                const session = selectableSessions.find((option) => option.id === Number(event.target.value));
                setValues((current) => ({ ...current, admissionSessionId: Number(event.target.value), programAdmissionSessionId: session?.programs[0]?.id ?? 0 }));
              }} className="mt-1 w-full rounded-md border border-slate-900/15 px-3 py-2">
                {selectableSessions.map((session) => <option key={session.id} value={session.id}>{session.name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">Programme
              <select required value={values.programAdmissionSessionId || selectedPrograms[0]?.id || ''} onChange={(event) => setField('programAdmissionSessionId', Number(event.target.value))} className="mt-1 w-full rounded-md border border-slate-900/15 px-3 py-2">
                {selectedPrograms.map((program) => <option key={program.id} value={program.id}>{program.program?.name}</option>)}
              </select>
            </label>
          </div>
          {!selectableSessions.length && <p className="mt-3 text-sm text-amber-800">There is no open session; the application cannot be submitted until one is configured.</p>}
        </Card>

        <Card>
          <CardTitle>Equivalence, sponsorship, funding, and visa documentation</CardTitle>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Equivalence documentation (if applicable)" value={values.equivalenceDocumentation} onChange={(value) => setField('equivalenceDocumentation', value)} />
            <Field label="Sponsorship details (if applicable)" value={values.sponsorshipDetails} onChange={(value) => setField('sponsorshipDetails', value)} />
            <Field label="Funding information" value={values.fundingInformation} onChange={(value) => setField('fundingInformation', value)} />
            <Field label="Visa-related documentation (if applicable)" value={values.visaDocumentation} onChange={(value) => setField('visaDocumentation', value)} />
          </div>
        </Card>

        <Card>
          <CardTitle>Documents</CardTitle>
          <p className="mt-2 text-sm text-slate-500">The current demo checklist is illustrative. File contents are not read, uploaded, or stored.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {documentRequirements.map((document) => {
              const selected = values.documents.includes(document);
              return (
                <label key={document} className="block text-sm">
                  {document}{document === 'Passport' || document === 'Academic transcripts' ? ' (required)' : ''}
                  <input type="file" required={(document === 'Passport' || document === 'Academic transcripts') && !selected} onChange={(event) => {
                    if (event.target.files?.length) setField('documents', [...new Set([...values.documents, document])]);
                  }} className="mt-1 block w-full" />
                  <span className="text-xs text-slate-500">{selected ? 'Marked as simulated upload' : 'Not selected'}</span>
                </label>
              );
            })}
          </div>
        </Card>

        {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {message && <p role="status" className="rounded-md bg-success-soft p-3 text-sm text-success">{message}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={saving} onClick={() => void save(false)} className="rounded-md border border-slate-900/15 px-4 py-2 text-sm font-medium">Save draft</button>
          <button type="submit" disabled={saving || !selectableSessions.length} className="rounded-full bg-primary hover:bg-primary-hover transition-colors px-4 py-2 text-sm font-medium text-white disabled:opacity-60">{saving ? 'Submitting…' : 'Review and submit'}</button>
        </div>
      </form>
    </div>
  );
}
