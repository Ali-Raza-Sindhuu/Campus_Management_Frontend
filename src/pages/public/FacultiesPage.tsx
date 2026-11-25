import { useQuery } from "@tanstack/react-query";
import { GraduationCap } from "lucide-react";
import { PageHero } from "@/components/shared/PageHero";
import { getApiErrorMessage } from "@/services/apiErrors";
import { getPublicFaculties } from "@/services/publicContentService";

export function FacultiesPage() {
  const query = useQuery({ queryKey: ["public-faculties"], queryFn: getPublicFaculties, retry: false });
  const faculties = query.data ?? [];

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <PageHero title="Academic Faculties" subtitle="Explore the university's academic faculties and departments." />
      <div className="public-container mt-12">
        {query.isPending ? (
          <p role="status" className="rounded-2xl bg-white p-6 text-sm text-slate-600">Loading faculties…</p>
        ) : query.isError ? (
          <div role="alert" className="rounded-2xl bg-rose-50 p-6 text-sm text-rose-800">
            {getApiErrorMessage(query.error, "Unable to load faculties.")}
            <button type="button" className="ml-2 font-semibold underline" onClick={() => void query.refetch()}>Retry</button>
          </div>
        ) : faculties.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-sm text-slate-600">No active faculties are available.</p>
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
      </div>
    </div>
  );
}
