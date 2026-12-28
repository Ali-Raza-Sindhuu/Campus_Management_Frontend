import { FormProvider, useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { correctApplication } from '@/features/applicant/api';
import { useApplicationMutation, useMyApplication } from '@/features/applicant/queries';
import { AcademicsSection, GuardianSection, PersonalSection, SectionLayoutProvider } from '@/features/admissions/components/ApplicationSections';
import { correctionSchema } from '@/features/admissions/schemas';
import { Button, QueryState, Skeleton } from '@/shared/ui';
import { Section } from '@/shared/ui/public';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AccountHead } from './ApplicantShell';

/** `/apply/applications/:id/edit` — AD18: only while a correction is requested. */
export default function ApplicantCorrectPage() {
  useDocumentTitle('Correct details');
  const { id } = useParams();
  const query = useMyApplication(id);
  return (
    <Section className="!pt-8">
      <AccountHead title="Correct your details" back={{ to: `/apply/applications/${id}`, label: 'Back to the application' }} />
      <QueryState query={query} loading={<Skeleton className="h-96 rounded-md" />}>
        {(app) => (app.can.correct ? <CorrectForm app={app} /> : <Navigate to={`/apply/applications/${id}`} replace />)}
      </QueryState>
    </Section>
  );
}

const text = (value) => (value === null || value === undefined ? '' : String(value));

function CorrectForm({ app }) {
  const navigate = useNavigate();
  const save = useApplicationMutation(correctApplication);
  const { personal, guardian } = app;
  const form = useForm({
    resolver: zodResolver(correctionSchema), mode: 'onTouched',
    defaultValues: {
      personal: Object.fromEntries(['fullName', 'cnic', 'dateOfBirth', 'gender', 'email', 'phone', 'address', 'city'].map((key) => [key, text(personal[key])])),
      guardian: Object.fromEntries(['name', 'relation', 'phone', 'occupation'].map((key) => [key, text(guardian[key])])),
      isInternational: app.isInternational,
      qualifications: app.qualifications.map((row) => ({ level: row.level, boardUniversity: row.boardUniversity, institution: row.institution, passingYear: text(row.passingYear), rollNo: text(row.rollNo), totalMarks: text(row.totalMarks), obtainedMarks: text(row.obtainedMarks) })),
    },
  });
  const submit = form.handleSubmit((values) => save.mutate({ id: app.publicId, ...values }, {
    onSuccess: () => { toast.success('Details saved. Now send the application back.'); navigate(`/apply/applications/${app.publicId}`); },
    onError: (error) => { applyServerErrors(error, form.setError); toast.error(error.message); },
  }), () => toast.error('Please complete the highlighted fields.'));
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="max-w-4xl">
        <SectionLayoutProvider value="split">
          <PersonalSection locked={['cnic', 'email']} />
          <GuardianSection />
          <AcademicsSection />
        </SectionLayoutProvider>
        <div className="mt-8 flex justify-end gap-3 border-t border-ink-200 pt-6">
          <Button asChild variant="ghost"><Link to={`/apply/applications/${app.publicId}`}>Cancel</Link></Button>
          <Button type="submit" variant="public-cta" loading={save.isPending}>Save details</Button>
        </div>
      </form>
    </FormProvider>
  );
}
