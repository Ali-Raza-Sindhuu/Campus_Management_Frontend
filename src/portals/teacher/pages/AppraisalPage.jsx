import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Award } from 'lucide-react';
import { saveSelfAssessment, useMyAppraisal, useTeacherMutation } from '@/features/teaching/api';
import { Section } from '@/features/hr/components/HrUi';
import { Button, EmptyState, ErrorState, Field, PageHeader, Skeleton, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';

/** T-13 — docs/13 §11.0 HR18: the teacher's own words while the cycle is open, and the approved reviews. */
export function AppraisalPage() {
  useDocumentTitle('Appraisal');
  const { data, error, refetch, isLoading } = useMyAppraisal();
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  return (
    <>
      <PageHeader title="Appraisal" />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {data.cycle ? <SelfAssessment cycle={data.cycle} self={data.self} /> : <EmptyState icon={Award} title="No appraisal is open now" description="Human Resources opens it once a year." />}
        <Section title="Past reviews">
          {data.reviews.length ? <ul className="divide-y divide-ink-100">{data.reviews.map((row) => <Review key={row.id} row={row} />)}</ul> : <p className="py-4 text-[14px] text-ink-600">A review appears here after it is approved.</p>}
        </Section>
      </div>
    </>
  );
}

function SelfAssessment({ cycle, self }) {
  const save = useTeacherMutation(saveSelfAssessment);
  const saved = { achievements: self?.achievements ?? '', plans: self?.plans ?? '', supportNeeded: self?.supportNeeded ?? '' };
  const [form, setForm] = useState(saved);
  useEffect(() => { setForm(saved); }, [self?.submittedAt]); // the saved text changed
  const field = (key, label, rows, required) => <Field label={label} required={required}>{(control) => <Textarea id={control.id} rows={rows} readOnly={!cycle.canWrite} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />}</Field>;
  const submit = (event) => { event.preventDefault(); save.mutate({ achievements: form.achievements.trim(), plans: form.plans.trim(), supportNeeded: form.supportNeeded.trim() || undefined }, { onSuccess: () => toast.success('Self-assessment saved'), onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message) }); };
  const state = !cycle.canWrite ? `Reviewed by ${cycle.reviewerName}${cycle.reviewStatus === 'approved' ? '' : ', waiting for approval'}` : self ? `Saved ${formatDate(self.submittedAt)}. You can change it until your review is written.` : `Open until ${formatDate(cycle.endsOn)}`;
  return (
    <Section title={cycle.name} description={state}>
      <form onSubmit={submit} className="space-y-4">
        {field('achievements', 'What did you achieve this year?', 5, true)}
        {field('plans', 'What do you plan for next year?', 3, true)}
        {field('supportNeeded', 'What support do you need?', 2)}
        {cycle.canWrite && <div className="flex justify-end"><Button type="submit" loading={save.isPending} disabled={form.achievements.trim().length < 20 || form.plans.trim().length < 10}>Save</Button></div>}
      </form>
    </Section>
  );
}

function Review({ row }) {
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-4"><span className="font-medium text-ink-900">{row.cycleName}</span><span className="text-[20px] font-semibold tabular-nums text-ink-900">{Number(row.totalRating).toFixed(2)}<span className="text-[13px] font-normal text-ink-500"> of 5</span></span></div>
      <dl className="mt-3 space-y-2">{row.scores.map((score) => (
        <div key={score.criterion} className="grid grid-cols-[5.5rem_minmax(0,1fr)_1.5rem] items-center gap-3 text-[13px]"><dt className="text-ink-600">{score.criterion}</dt><dd className="h-1.5 rounded-full bg-ink-100"><span className="block h-full rounded-full bg-brand-600" style={{ width: `${Number(score.rating) * 20}%` }} /></dd><dd className="text-right font-medium tabular-nums">{score.rating}</dd></div>
      ))}</dl>
      {row.comments && <p className="mt-3 text-[14px] text-ink-700">{row.comments}</p>}
      <p className="mt-2 text-[12.5px] text-ink-500">{row.reviewerName}{row.outcome ? `, ${row.outcome}` : ''}</p>
    </li>
  );
}
