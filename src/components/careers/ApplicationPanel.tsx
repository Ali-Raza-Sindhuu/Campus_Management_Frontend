import { useState } from 'react';
import type { FormEvent } from 'react';
import { apiDataClient } from '@/services/apiClient';
import { formatDeadline, isAcceptingApplications } from '@/lib/dates';
import type { Vacancy } from '@/types/careers';
import { FileUpload } from '@/components/ui/file-upload';

type ApplicationResult = { applicationNumber: string; trackingToken: string; status: string };
type ApiEnvelope<T> = { success: boolean; message: string; data: T };

const primaryButton =
  'inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
const fieldClass = 'mt-1 h-11 w-full rounded-lg border border-line px-3 text-sm';

export function ApplicationPanel({ vacancy }: { vacancy: Vacancy }) {
  const open = isAcceptingApplications(vacancy.deadline);
  const [formOpen, setFormOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ApplicationResult | null>(null);

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    const form = new FormData(event.currentTarget);
    const files = form.getAll('documents').filter((value): value is File => value instanceof File && value.size > 0);
    const qualification = {
      level: String(form.get('qualificationLevel') ?? ''),
      degreeTitle: String(form.get('degreeTitle') ?? ''),
      fieldOfStudy: String(form.get('fieldOfStudy') ?? ''),
      institution: String(form.get('institution') ?? ''),
      endYear: Number(form.get('endYear')),
      division: String(form.get('division') ?? 'NOT_APPLICABLE'),
    };
    const experienceEmployer = String(form.get('experienceEmployer') ?? '').trim();
    const experienceRole = String(form.get('experienceRole') ?? '').trim();
    const experienceStart = String(form.get('experienceStart') ?? '');
    const experienceEnd = String(form.get('experienceEnd') ?? '');
    if ([experienceEmployer, experienceRole, experienceStart, experienceEnd].some(Boolean)
      && !(experienceEmployer && experienceRole && experienceStart)) {
      setError('Complete the employer, role, and start date fields, or leave experience blank.');
      setIsSubmitting(false);
      return;
    }
    const experiences = experienceEmployer && experienceRole && experienceStart
      ? [{
          employer: experienceEmployer,
          roleTitle: experienceRole,
          experienceType: String(form.get('experienceType') ?? 'TEACHING'),
          startDate: experienceStart,
          endDate: experienceEnd || null,
        }]
      : [];
    form.append('profile', JSON.stringify({ qualifications: [qualification], experiences, publications: [] }));
    form.append('documentTypes', JSON.stringify(files.map((_, index) => index === 0 ? 'CV' : 'OTHER')));
    try {
      const response = await apiDataClient.post<ApiEnvelope<ApplicationResult>>(
        `/public/hr/recruitment/vacancies/${encodeURIComponent(vacancy.slug)}/applications`,
        form,
      );
      if (!response.data.success) throw new Error(response.data.message);
      setResult(response.data.data);
      setFormOpen(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Your application could not be submitted.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <aside aria-labelledby="application-heading" className="rounded-2xl border border-line bg-white p-6 shadow-sm md:p-8">
      <h2 id="application-heading" className="font-semibold text-lg">How to apply</h2>
      <p className="mt-4 text-sm leading-relaxed text-ink-muted">{vacancy.applicationInstructions}</p>

      {!open ? (
        <p role="status" className="mt-6 text-sm font-medium text-ink-muted">
          Applications for this vacancy closed on {formatDeadline(vacancy.deadline)}.
        </p>
      ) : result ? (
        <div className="mt-6 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-semibold">Application received: {result.applicationNumber}</p>
          <p>Save this private tracking token. It is shown only once and is required to check or withdraw your application.</p>
          <code className="block break-all rounded-lg bg-white p-3 text-xs">{result.trackingToken}</code>
          <a href="/careers#application-tracking" className="inline-block font-semibold underline">Track or withdraw this application</a>
        </div>
      ) : (
        <>
          {!formOpen && (
            <button type="button" onClick={() => setFormOpen(true)} className={`${primaryButton} mt-6 w-full`}>
              Apply Now
            </button>
          )}
          {formOpen && (
            <form onSubmit={submitApplication} className="mt-6 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium">First name<input name="firstName" required maxLength={80} className={fieldClass} /></label>
                <label className="text-sm font-medium">Last name<input name="lastName" required maxLength={80} className={fieldClass} /></label>
              </div>
              <label className="block text-sm font-medium">Email<input name="email" type="email" required maxLength={150} className={fieldClass} /></label>
              <label className="block text-sm font-medium">Phone<input name="phone" type="tel" required maxLength={40} className={fieldClass} /></label>
              <label className="block text-sm font-medium">CNIC (optional)<input name="cnic" inputMode="numeric" pattern="[0-9]{13}" maxLength={13} className={fieldClass} /></label>
              <fieldset className="space-y-3 rounded-xl border border-line p-4">
                <legend className="px-1 text-sm font-semibold">Highest qualification</legend>
                <label className="block text-sm font-medium">Degree level
                  <select name="qualificationLevel" required className={fieldClass}>
                    <option value="">Select a degree level</option>
                    <option value="BACHELOR">Bachelor</option><option value="MASTER">Master</option><option value="MPHIL">MPhil</option>
                    <option value="PHD">PhD</option><option value="POST_DOC">Postdoctoral</option><option value="DIPLOMA">Diploma</option>
                  </select>
                </label>
                <label className="block text-sm font-medium">Degree title<input name="degreeTitle" required maxLength={150} className={fieldClass} /></label>
                <label className="block text-sm font-medium">Field of study<input name="fieldOfStudy" required maxLength={150} className={fieldClass} /></label>
                <label className="block text-sm font-medium">Institution<input name="institution" required maxLength={180} className={fieldClass} /></label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium">Completion year<input name="endYear" type="number" min="1900" max="2100" required className={fieldClass} /></label>
                  <label className="text-sm font-medium">Division
                    <select name="division" className={fieldClass}>
                      <option value="NOT_APPLICABLE">Not applicable</option><option value="FIRST">First</option><option value="SECOND">Second</option><option value="THIRD">Third</option>
                    </select>
                  </label>
                </div>
              </fieldset>
              <fieldset className="space-y-3 rounded-xl border border-line p-4">
                <legend className="px-1 text-sm font-semibold">Most recent experience (optional)</legend>
                <label className="block text-sm font-medium">Employer<input name="experienceEmployer" maxLength={180} className={fieldClass} /></label>
                <label className="block text-sm font-medium">Role<input name="experienceRole" maxLength={150} className={fieldClass} /></label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium">Start date<input name="experienceStart" type="date" className={fieldClass} /></label>
                  <label className="text-sm font-medium">End date<input name="experienceEnd" type="date" className={fieldClass} /></label>
                </div>
              </fieldset>
              <div className="block text-sm font-medium">
                <span className="mb-2 block">Supporting documents</span>
                <FileUpload name="documents" multiple accept=".pdf,.jpg,.jpeg,.png" ariaLabel="Supporting documents" title="Upload supporting documents" description="Up to six PDF, JPEG, or PNG files; maximum 5 MB each." />
              </div>
              <label className="flex items-start gap-2 text-xs leading-5 text-ink-muted">
                <input name="privacyConsent" type="checkbox" required value="true" className="mt-1" />
                I consent to the university processing the information and documents in this application for recruitment purposes.
              </label>
              {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
              <div className="flex gap-2">
                <button type="button" onClick={() => { setFormOpen(false); setError(''); }} className="min-h-11 flex-1 rounded-full border border-line px-4 text-sm font-medium">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className={`${primaryButton} min-h-11 flex-1 disabled:opacity-60`}>
                  {isSubmitting ? 'Submitting…' : 'Submit application'}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </aside>
  );
}
