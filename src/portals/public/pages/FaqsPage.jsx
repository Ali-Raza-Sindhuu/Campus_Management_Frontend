import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useFaqs } from '@/features/content/queries';
import { Accordion, Button, EmptyState, Input, QueryState } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { cn } from '@/shared/lib/cn';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** P-08 FAQs — docs/12. */
export default function FaqsPage() {
  useDocumentTitle('FAQs');
  const query = useFaqs();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const categories = useMemo(() => [...new Set((query.data ?? []).map((faq) => faq.category))], [query.data]);
  return (
    <>
      <PageHero title="Frequently asked questions" description="Quick answers about admissions, fees, academics and life on campus." breadcrumbs={[{ label: 'FAQs' }]} />
      <Section>
        <div className="mx-auto max-w-3xl">
          <label className="relative block">
            <span className="sr-only">Search questions</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-ink-400" aria-hidden="true" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search questions" className="h-12 pl-10" />
          </label>
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Category">
            {['', ...categories].map((item) => (
              <button key={item || 'all'} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}
                className={cn('rounded-full px-4 py-2 text-sm font-medium ring-1 ring-inset transition', category === item ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-700 ring-ink-200 hover:text-ink-950 hover:ring-ink-400')}>{item || 'All'}</button>
            ))}
          </div>
          <QueryState query={query}>
            {(faqs) => {
              const term = search.trim().toLowerCase();
              const visible = faqs.filter((faq) => (!category || faq.category === category) && (!term || `${faq.question} ${faq.answer}`.toLowerCase().includes(term)));
              return visible.length === 0 ? <EmptyState className="mt-8" title="No questions match" description="Try another word, or ask us directly." /> : (
                <Accordion className="mt-8" items={visible.map((faq) => ({ id: faq.question, title: faq.question, content: <p className="text-ink-600">{faq.answer}</p> }))} />
              );
            }}
          </QueryState>
          <div className="mt-12 rounded-2xl border border-ink-200 bg-ink-50 p-8 text-center">
            <h2 className="text-xl font-medium">Still have a question?</h2>
            <p className="mt-1 text-ink-600">Our team is happy to help.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button asChild variant="public-cta"><Link to="/admissions/inquiry">Ask admissions</Link></Button>
              <Button asChild variant="public-outline"><Link to="/contact">Contact us</Link></Button>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
