import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { faqsData } from '@/data/universityData';
import { PageHero } from '@/components/shared/PageHero';
import { Input } from '@/components/ui/input';

const categories = ['All', 'Admissions', 'Fee & Scholarships', 'Academics', 'Campus Life', 'International'];

export function FaqPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [query, setQuery] = useState('');
  const filtered = faqsData.filter((item) => {
    const categoryMatches = activeCategory === 'All' || item.category === activeCategory;
    const textMatches = `${item.question} ${item.answer}`.toLowerCase().includes(query.trim().toLowerCase());
    return categoryMatches && textMatches;
  });
  const groups = [...new Set(filtered.map((item) => item.category))];

  return (
    <>
      <PageHero title="Frequently asked questions" description="Find practical answers about admissions, study options, tuition, scholarships, and life at NorthBridge." />
      <section className="public-container mt-12 max-w-4xl space-y-8 pb-20 md:pb-24">
        <div>
          <label htmlFor="faq-search" className="mb-2 block text-sm font-medium">Search questions</label>
          <Input id="faq-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try “application”, “fees”, or “campus”" className="h-12" />
        </div>
        <div role="group" aria-label="Filter by topic" className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <button key={category} type="button" aria-pressed={activeCategory === category} onClick={() => setActiveCategory(category)} className={`min-h-11 rounded-full border px-4 text-xs font-semibold transition-colors ${activeCategory === category ? 'border-primary bg-primary text-white' : 'border-line bg-white text-ink hover:border-primary hover:text-primary'}`}>
              {category}
            </button>
          ))}
        </div>
        {groups.length ? groups.map((category) => (
          <section key={category} aria-label={`${category} questions`}>
            <h2 className="mb-3 text-lg font-semibold">{category}</h2>
            <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
              {filtered.filter((item) => item.category === category).map((item) => (
                <details key={item.id} className="group p-5">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink marker:hidden hover:text-primary">
                    {item.question}
                    <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="max-w-3xl pt-3 text-sm leading-6 text-ink-muted">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )) : <p role="status" className="rounded-2xl bg-primary-soft p-6 text-sm text-ink-muted">No questions match your search. Try another word or topic.</p>}
      </section>
    </>
  );
}
