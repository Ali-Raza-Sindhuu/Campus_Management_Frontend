import { Suspense, lazy } from 'react';
import { Skeleton } from '@/shared/ui';

const TrendChart = lazy(() => import('./TrendChart'));
const gpa = (value) => (value === null || value === undefined ? '' : Number(value).toFixed(2));

/** Semester GPA with the CGPA beside it, oldest term first — the results page (S-06) and an advisee's page (T-08). */
export function GpaTrend({ terms }) {
  const rows = terms.map((row) => ({ label: row.termCode, title: row.termName, own: Number(row.sgpa), other: Number(row.cgpa) }));
  return (
    <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
      <TrendChart data={rows} ownLabel="Semester GPA" otherLabel="CGPA" ticks={[0, 1, 2, 3, 4]} format={gpa} />
    </Suspense>
  );
}
