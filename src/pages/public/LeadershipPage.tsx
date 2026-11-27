import { PageHero } from '@/components/shared/PageHero';

export function LeadershipPage() {
  return (
    <>
      <PageHero title="University Leadership" description="Published leadership profiles will appear here." />
      <section className="public-container py-16">
        <p role="status" className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">
          No leadership profiles are currently published.
        </p>
      </section>
    </>
  );
}
