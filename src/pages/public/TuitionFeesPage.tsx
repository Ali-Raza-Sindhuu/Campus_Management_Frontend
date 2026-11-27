import { Link } from 'react-router-dom';
import { PageHero } from '@/components/shared/PageHero';
import { paths } from '@/routes/paths';

export function TuitionFeesPage() {
  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <PageHero
        title="Tuition and Fees"
        subtitle="Published fee schedules are not available yet."
      />
      <section className="public-container py-16">
        <div role="status" className="rounded-2xl border border-dashed border-slate-300 bg-white p-8">
          <h2 className="text-lg font-semibold text-slate-900">Fee information is unavailable</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            No approved public fee schedule is connected to this page. Contact admissions for current information.
          </p>
          <Link to={paths.contact} className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover">
            Contact admissions
          </Link>
        </div>
      </section>
    </div>
  );
}
