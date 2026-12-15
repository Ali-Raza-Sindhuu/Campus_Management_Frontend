import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { PageHeader, StatusBadge } from '@/shared/ui';
import { useStudentProfile } from '@/features/students/queries';

/** S-17 Student profile — student identity is resolved from the session. */
export default function StudentProfilePage() {
  useDocumentTitle('My profile');
  const query = useStudentProfile();
  if (query.isLoading) return <div className="p-8">Loading profile…</div>;
  if (query.error) return <div className="rounded-xl bg-danger-50 p-5 text-danger-700">{query.error.message}</div>;
  const s = query.data;
  return (
    <div>
      <PageHeader title="My profile" description="Your academic identity is managed by the Student Information System." />
      <section className="mt-5 rounded-xl border border-ink-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold">{s.fullName}</h2>
            <p className="font-mono text-sm text-ink-500">
              {s.registrationNo} · {s.universityEmail}
            </p>
          </div>
          <StatusBadge status={s.status} />
        </div>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Father name', s.fatherName],
            ['Programme', `${s.programCode} · ${s.programName}`],
            ['Batch', s.batchCode ?? 'Pending assignment'],
            ['Admission term', s.admissionTermCode],
            ['Phone', s.phone],
            ['Personal email', s.personalEmail],
            ['CGPA', Number(s.cgpa).toFixed(2)],
            ['Credits earned', s.earnedCredits],
          ].map(([label, value]) => (
            <div key={label} className="border-t border-ink-100 pt-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">{label}</dt>
              <dd className="mt-1 text-sm font-medium">{value || '—'}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="mt-5 rounded-xl border border-ink-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold">Guardians</h2>
        {s.guardians.length ? (
          <div className="mt-3 space-y-2">
            {s.guardians.map((g, index) => (
              <p key={index} className="text-sm">
                {g.fullName} · {g.relation} · {g.phone}
              </p>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-ink-500">Guardian details are not available on this record yet.</p>
        )}
      </section>
    </div>
  );
}
