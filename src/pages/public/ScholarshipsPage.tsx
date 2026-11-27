import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getPublicScholarships } from '@/services/publicContentService';

export function ScholarshipsPage() {
  const [page, setPage] = useState(1);
  const scholarships = useQuery({ queryKey: ['public-scholarships', page], queryFn: () => getPublicScholarships(page) });
  const totalPages = scholarships.data ? Math.max(1, Math.ceil(scholarships.data.total / scholarships.data.pageSize)) : 1;
  return <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
    <header className="mb-8"><p className="text-sm font-semibold uppercase tracking-wide text-primary">Financial aid</p><h1 className="mt-2 text-3xl font-bold text-slate-900">Scholarships</h1><p className="mt-3 max-w-3xl text-slate-600">Explore currently published scholarship opportunities.</p></header>
    {scholarships.isError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{getApiErrorMessage(scholarships.error, 'Scholarships could not be loaded.')}</p>}
    {scholarships.isPending ? <p role="status" className="rounded-xl border bg-white p-6 text-sm text-slate-600">Loading scholarships…</p>
      : !scholarships.isError && scholarships.data?.items.length === 0 ? <p className="rounded-xl border border-dashed bg-white p-8 text-center text-sm text-slate-600">No active scholarships are available.</p>
        : <div className="grid gap-4 md:grid-cols-2">{scholarships.data?.items.map((scheme) => <article key={scheme.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="text-lg font-semibold text-slate-900">{scheme.name}</h2><span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">{scheme.category ?? scheme.code}</span></div>
          {scheme.description && <p className="mt-3 text-sm text-slate-600">{scheme.description}</p>}
          <p className="mt-3 text-sm font-medium text-slate-800">Benefit: {scheme.benefitType === 'FULL' ? 'Full award' : scheme.benefitType === 'PERCENT' ? `${scheme.benefitValue ?? 'Variable'}%` : `${scheme.currency} ${scheme.benefitValue ?? 'Variable'}`}{scheme.maxBenefitValue != null ? ` · maximum ${scheme.currency} ${scheme.maxBenefitValue}` : ''}</p>
          {(scheme.applicationStart || scheme.applicationEnd) && <p className="mt-2 text-xs text-slate-500">Application period: {scheme.applicationStart ?? 'Not specified'} – {scheme.applicationEnd ?? 'Not specified'}</p>}
        </article>)}</div>}
    {!scholarships.isPending && !scholarships.isError && scholarships.data && scholarships.data.total > scholarships.data.pageSize && <nav aria-label="Scholarships pagination" className="mt-6 flex items-center justify-between">
      <p className="text-sm text-slate-600">Page {page} of {totalPages} · {scholarships.data.total} scholarships</p>
      <div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50">Previous</button><button type="button" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50">Next</button></div>
    </nav>}
  </section>;
}
