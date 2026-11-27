import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { GraduationCap } from "lucide-react";
import { PageHero } from "@/components/shared/PageHero";
import { getApiErrorMessage } from "@/services/apiErrors";
import { getPublicFaculties } from "@/services/publicContentService";
import { Pagination } from "@/components/ui/data-table/Pagination";

const pageSize = 12;

export function FacultiesPage() {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["public-faculties", page, search.trim(), sort],
    queryFn: () => getPublicFaculties(page, pageSize, search.trim(), sort),
    retry: false,
  });
  const faculties = query.data?.rows ?? [];

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <PageHero title="Academic Faculties" subtitle="Explore the university's academic faculties and departments." />
      <div className="public-container mt-12">
        <div className="mb-6 flex flex-wrap gap-3">
          <label className="flex-1 text-xs font-medium text-ink-muted">Search faculties
            <input className="mt-1 h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
          </label>
          <label className="w-full text-xs font-medium text-ink-muted sm:w-48">Sort by
            <select className="mt-1 h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
              <option value="name">Name (A to Z)</option>
              <option value="-name">Name (Z to A)</option>
            </select>
          </label>
        </div>
        {query.isPending ? (
          <p role="status" className="rounded-2xl bg-white p-6 text-sm text-slate-600">Loading faculties…</p>
        ) : query.isError ? (
          <div role="alert" className="rounded-2xl bg-rose-50 p-6 text-sm text-rose-800">
            {getApiErrorMessage(query.error, "Unable to load faculties.")}
            <button type="button" className="ml-2 font-semibold underline" onClick={() => void query.refetch()}>Retry</button>
          </div>
        ) : faculties.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-sm text-slate-600">No faculties with published programmes are available.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {faculties.map((faculty) => (
              <article className="rounded-2xl border border-line bg-white p-6" key={faculty.id}>
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary"><GraduationCap className="size-5" /></span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{faculty.code}</p>
                    <h2 className="text-xl font-bold text-slate-900">{faculty.name}</h2>
                    {faculty.shortName && <p className="text-sm text-slate-500">{faculty.shortName}</p>}
                  </div>
                </div>
                {faculty.description && <p className="mt-4 text-sm text-slate-600">{faculty.description}</p>}
                <p className="mt-4 text-sm font-medium text-slate-700">{faculty.departmentsCount} {faculty.departmentsCount === 1 ? "department" : "departments"}</p>
              </article>
            ))}
          </div>
        )}
        {!query.isPending && !query.isError && <div className="mt-6"><Pagination page={page} pageSize={pageSize} totalCount={query.data?.total ?? 0} onPageChange={setPage} /></div>}
      </div>
    </div>
  );
}
