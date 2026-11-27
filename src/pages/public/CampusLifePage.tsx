import { PageHero } from '@/components/shared/PageHero';

export function CampusLifePage() {
  return (
    <>
      <PageHero title="Campus Life" description="Published student life and campus activity information will appear here." />
      <section className="public-container py-16">
        <p role="status" className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">
          No campus life information is currently published.
        </p>
      </section>
    </>
  );
}
