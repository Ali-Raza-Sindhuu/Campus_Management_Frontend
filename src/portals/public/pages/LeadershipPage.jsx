import { useState } from 'react';
import { Quote } from 'lucide-react';
import { useLeadership } from '@/features/content/queries';
import { Dialog, QueryState } from '@/shared/ui';
import { CoverArt, PageHero, Section } from '@/shared/ui/public';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const initials = (name) => name.replace(/^(Prof\.|Dr\.|Mr\.|Ms\.)\s*/g, '').split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('');

/** P-02 Leadership — docs/12. */
export default function LeadershipPage() {
  useDocumentTitle('Leadership');
  const query = useLeadership();
  const [selected, setSelected] = useState(null);
  return (
    <>
      <PageHero title="University leadership" description="The people who guide Northbridge’s academic and administrative direction." breadcrumbs={[{ label: 'About', to: '/about' }, { label: 'Leadership' }]} />
      <Section>
        <QueryState query={query}>
          {(leaders) => {
            const [head, ...rest] = leaders;
            return (
              <>
                {head && (
                  <div className="grid items-center gap-10 rounded-2xl bg-ink-50 p-6 md:grid-cols-[280px_1fr] md:p-10">
                    <div className="aspect-[4/5] overflow-hidden rounded-xl"><CoverArt src={head.photoUrl} seed={head.name} label={initials(head.name)} alt={head.name} className="object-top" /></div>
                    <div>
                      <p className="pub-index">{head.title}</p>
                      <h2 className="mt-2 text-[34px] font-medium leading-tight">{head.name}</h2>
                      <Quote className="mt-6 size-8 text-brand-600" aria-hidden="true" />
                      <p className="mt-3 text-lg leading-8 text-ink-700">{head.message}</p>
                    </div>
                  </div>
                )}
                <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((leader) => (
                    <button key={leader.name} type="button" onClick={() => setSelected(leader)} className="group overflow-hidden rounded-xl border border-ink-200 bg-white text-left transition hover:-translate-y-1 hover:shadow-raised">
                      <div className="aspect-[4/3] overflow-hidden"><CoverArt src={leader.photoUrl} seed={leader.name} label={initials(leader.name)} alt={leader.name} className="object-top transition duration-500 group-hover:scale-105" /></div>
                      <div className="p-5"><h3 className="text-lg font-semibold">{leader.name}</h3><p className="text-ink-500">{leader.title}</p><span className="mt-3 inline-block text-sm font-semibold text-brand-600">Read message</span></div>
                    </button>
                  ))}
                </div>
              </>
            );
          }}
        </QueryState>
      </Section>
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)} title={selected?.name} description={selected?.title}>
        <p className="text-lg leading-8 text-ink-700">{selected?.message}</p>
      </Dialog>
    </>
  );
}
