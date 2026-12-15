import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { get, post } from '@/shared/api/httpClient';
import { Button, EmptyState, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

export default function HrRecruitmentPage() {
  useDocumentTitle('Recruitment — Admin');
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['hr', 'recruitment'],
    queryFn: ({ signal }) => get('admin/hr/recruitment', undefined, signal).then((x) => x.data),
  });
  const update = useMutation({
    mutationFn: ({ path, body }) => post(path, body),
    onSuccess: () => {
      toast.success('Recruitment updated');
      client.invalidateQueries({ queryKey: ['hr', 'recruitment'] });
    },
  });
  return (
    <div className="space-y-5">
      <PageHeader title="Recruitment" description="Publish vacancies and move applicants through the hiring pipeline." />
      {query.isError && (
        <EmptyState
          title="Could not load recruitment"
          description={query.error.message}
          action={<Button onClick={() => query.refetch()}>Try again</Button>}
        />
      )}
      <section className="rounded-xl border border-ink-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Vacancies</h2>
        {(query.data?.vacancies ?? []).map((v) => (
          <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3">
            <div>
              <b>{v.title}</b>
              <p className="text-sm text-ink-500">
                {v.departmentName ?? 'Department pending'} · {v.positions} position(s) · closes {v.closesOn}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={v.status} />
              {v.status === 'draft' && (
                <Button size="sm" onClick={() => update.mutate({ path: `admin/hr/recruitment/vacancies/${v.id}/published` })}>
                  Publish
                </Button>
              )}
              {v.status === 'published' && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => update.mutate({ path: `admin/hr/recruitment/vacancies/${v.id}/closed` })}
                >
                  Close
                </Button>
              )}
            </div>
          </div>
        ))}
      </section>
      <section className="rounded-xl border border-ink-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Candidate pipeline</h2>
        {(query.data?.applications ?? []).map((a) => (
          <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3">
            <div>
              <b>{a.fullName}</b>
              <p className="text-sm text-ink-500">
                {a.vacancyTitle} · {a.referenceNo} · {a.email}
              </p>
              <p className="text-sm">
                {a.highestQualification} · {a.experienceYears} years
              </p>
            </div>
            <Select
              value={a.stage}
              onChange={(e) =>
                update.mutate({ path: `admin/hr/recruitment/applications/${a.id}/stage`, body: { stage: e.target.value } })
              }
            >
              {['applied', 'shortlisted', 'interview', 'selected', 'offered', 'hired', 'rejected'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </div>
        ))}
        {query.data && !query.data.applications.length && <p className="text-sm text-ink-500">No applications received.</p>}
      </section>
    </div>
  );
}
