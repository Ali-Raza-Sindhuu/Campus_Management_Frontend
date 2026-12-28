import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { useJobOffer, useJobOfferAnswer } from '@/features/hr/queries';
import { Button, Dialog, ErrorState, Field, Skeleton, Textarea } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { formatDate, formatMoney, humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const CLOSED = {
  accepted: ['Offer accepted', 'The HR office will contact you about your first day.'],
  declined: ['Offer declined', 'Thank you for telling us.'],
  expired: ['The reply date has passed', 'Ask the HR office for a new link.'],
  closed: ['This offer is no longer open', 'Ask the HR office if you have a question.'],
};

/** `/careers/offers/:token` — docs/12 P-11, rule HR22. The token goes to the API in the request body only. */
export default function JobOfferPage() {
  const { token } = useParams();
  useDocumentTitle('Job offer');
  useEffect(() => {
    const tag = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' });
    document.head.append(tag);
    return () => tag.remove();
  }, []);
  const query = useJobOffer(token);
  const answer = useJobOfferAnswer(token);
  const [asking, setAsking] = useState(null);
  const [reason, setReason] = useState('');
  const offer = query.data;
  const close = () => { setAsking(null); answer.reset(); };
  const send = () => answer.mutate({ decision: asking, ...(asking === 'declined' ? { reason: reason.trim() } : {}) }, { onSuccess: () => setAsking(null) });

  if (query.isPending) return <Section><Skeleton className="h-96" /></Section>;
  if (query.isError) return <><PageHero title="Job offer" breadcrumbs={[{ label: 'Careers', to: '/careers' }, { label: 'Job offer' }]} /><Section><ErrorState error={query.error} onRetry={query.error.status === 404 ? undefined : query.refetch} /></Section></>;

  const facts = offer.state === 'closed' ? [] : [
    ['Department', offer.departmentName ?? 'University office'], ['Designation', offer.designationTitle], ['Type', humanize(offer.employmentType)],
    ['Monthly salary', formatMoney(offer.salary)], ['Joining date', formatDate(offer.joiningDate)],
  ].filter(([, value]) => value);
  const [title, text] = CLOSED[offer.state] ?? [];
  return (
    <>
      <PageHero title={offer.title} breadcrumbs={[{ label: 'Careers', to: '/careers' }, { label: 'Job offer' }]} />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_340px]">
          <div>
            <h2 className="text-[30px] font-medium leading-tight text-ink-950">{offer.fullName}</h2>
            {offer.state === 'open' && <p className="mt-2 text-[17px] text-ink-700">We would like you to join us.</p>}
            {facts.length > 0 && (
              <dl className="mt-8 divide-y divide-ink-200 border-y border-ink-200">
                {facts.map(([label, value]) => <div key={label} className="flex items-baseline justify-between gap-6 py-4"><dt className="text-[15px] text-ink-600">{label}</dt><dd className="text-right text-[17px] font-semibold text-ink-950">{value}</dd></div>)}
              </dl>
            )}
          </div>
          <aside className="self-start border border-ink-200" aria-live="polite">
            {offer.state === 'open' ? (
              <>
                <div className="bg-side-900 px-6 py-5 text-night-0"><p className="text-[14px] text-night-0">Reply by</p><p className="font-display text-[28px] font-medium leading-tight">{formatDate(offer.replyBy)}</p></div>
                <div className="space-y-3 p-6">
                  <Button variant="public-cta" size="lg" className="w-full" onClick={() => setAsking('accepted')}><Check aria-hidden="true" />Accept</Button>
                  <Button variant="secondary" size="lg" className="w-full" onClick={() => setAsking('declined')}><X aria-hidden="true" />Decline</Button>
                </div>
              </>
            ) : (
              <div className="p-6"><p className="text-[20px] font-semibold text-ink-950">{title}</p>{offer.decidedAt && <p className="mt-1 text-[14.5px] text-ink-600">{formatDate(offer.decidedAt)}</p>}<p className="mt-3 text-[15.5px] leading-7 text-ink-700">{text}</p></div>
            )}
          </aside>
        </div>
      </Section>
      <Dialog open={Boolean(asking)} onOpenChange={(open) => !open && close()} title={asking === 'declined' ? 'Decline this offer?' : 'Accept this offer?'} description="Your answer cannot be changed later." className="max-w-lg">
        {asking === 'declined' && <Field label="Reason" required>{(field) => <Textarea id={field.id} rows={3} maxLength={400} value={reason} onChange={(event) => setReason(event.target.value)} />}</Field>}
        {answer.error && <p role="alert" className="mt-3 text-[14px] text-danger-700">{answer.error.message}</p>}
        <div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={close}>Back</Button><Button loading={answer.isPending} disabled={asking === 'declined' && !reason.trim()} onClick={send}>{asking === 'declined' ? 'Decline offer' : 'Accept offer'}</Button></div>
      </Dialog>
    </>
  );
}
