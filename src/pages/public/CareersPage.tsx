import { useMemo, useState } from 'react';
import { useVacancies } from '@/hooks/useVacancies';
import { isAcceptingApplications } from '@/lib/dates';
import type { Vacancy } from '@/types/careers';
import { VacancyCard } from '@/components/careers/VacancyCard';
import { ApplicationTrackingPanel } from '@/components/careers/ApplicationTrackingPanel';
import { VacancyFilters, type VacancyFilterValues } from '@/components/careers/VacancyFilters';
import { WhyWorkWithUs } from '@/components/careers/WhyWorkWithUs';
import { PageHero } from '@/components/shared/PageHero';

const ALL = 'all';

const initialFilters: VacancyFilterValues = {
  query: '',
  department: ALL,
  positionType: ALL,
  employmentType: ALL,
};

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

export function CareersPage() {
  const { data, isPending, isError } = useVacancies();
  const [filters, setFilters] = useState<VacancyFilterValues>(initialFilters);

  // Only vacancies still accepting applications appear in the listing.
  const openVacancies = useMemo<Vacancy[]>(
    () => (data ?? []).filter((vacancy) => isAcceptingApplications(vacancy.deadline)),
    [data],
  );

  const options = useMemo(
    () => ({
      departments: uniqueSorted(openVacancies.map((v) => v.department)),
      positionTypes: uniqueSorted(openVacancies.map((v) => v.positionType)),
      employmentTypes: uniqueSorted(openVacancies.map((v) => v.employmentType)),
    }),
    [openVacancies],
  );

  const results = useMemo(() => {
    const term = filters.query.trim().toLowerCase();
    return openVacancies.filter((vacancy) => {
      const matchesTerm =
        term === '' || vacancy.title.toLowerCase().includes(term) || vacancy.department.toLowerCase().includes(term);
      const matchesDepartment = filters.department === ALL || vacancy.department === filters.department;
      const matchesPosition = filters.positionType === ALL || vacancy.positionType === filters.positionType;
      const matchesEmployment = filters.employmentType === ALL || vacancy.employmentType === filters.employmentType;
      return matchesTerm && matchesDepartment && matchesPosition && matchesEmployment;
    });
  }, [openVacancies, filters]);

  return (
    <>
      <PageHero eyebrow="Careers" title="Shape the future of education." description="Join a community of educators, researchers, and professionals committed to inspiring minds and creating meaningful impact." actions={<a href="#current-opportunities" className="inline-flex min-h-12 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover">Explore opportunities</a>} />

      <WhyWorkWithUs />
      <ApplicationTrackingPanel />

      <section id="current-opportunities" aria-labelledby="opportunities-heading" className="scroll-mt-24 bg-portal-paper">
        <div className="public-container py-20 md:py-24">
          <h2 id="opportunities-heading" className="text-3xl font-semibold tracking-tight md:text-4xl">
            Current opportunities
          </h2>
          <p className="mt-3 max-w-2xl text-ink-muted">
            Explore current university vacancies and submit an application online.
          </p>

          <div className="mt-10">
            <VacancyFilters
              values={filters}
              departments={options.departments}
              positionTypes={options.positionTypes}
              employmentTypes={options.employmentTypes}
              onChange={setFilters}
            />
          </div>

          <div aria-live="polite" className="mt-8 text-sm text-ink-muted">
            {!isPending && !isError && `${results.length} ${results.length === 1 ? 'vacancy' : 'vacancies'} found`}
          </div>

          <div className="mt-2">
            {isPending && <p className="py-12 text-ink-muted">Loading vacancies…</p>}

            {isError && (
              <p role="alert" className="py-12 text-ink-muted">
                Vacancies could not be loaded. Please refresh the page and try again.
              </p>
            )}

            {!isPending && !isError && results.length === 0 && (
              <div className="border-t border-ink/15 py-12">
                <p className="font-medium">No vacancies match your search.</p>
                <p className="mt-2 text-ink-muted">Try a different keyword or clear the filters to see all current openings.</p>
                <button
                  type="button"
                  onClick={() => setFilters(initialFilters)}
                  className="mt-6 inline-flex min-h-11 items-center rounded-full border border-primary px-5 text-sm font-medium text-primary hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Clear all filters
                </button>
              </div>
            )}

            {results.map((vacancy) => (
              <VacancyCard key={vacancy.id} vacancy={vacancy} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
