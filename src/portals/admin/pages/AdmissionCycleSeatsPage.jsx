import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useAdmissionsLookups, useCycle, useCycleMutations } from '@/features/admissions/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, ErrorState, PageHeader, Select, Skeleton, StatusBadge } from '@/shared/ui';
import { Input } from '@/shared/ui/Field';
import { formatDate } from '@/shared/lib/format';

function SeatEditor({ cycle, lookups, onSave, busy }) {
  const [rows, setRows] = useState([]);

  useEffect(() => {
    setRows(
      (cycle?.programs ?? []).map((item) => ({
        programId: String(item.programId),
        totalSeats: item.totalSeats,
        requiresTest: Boolean(item.requiresTest),
        requiresInterview: Boolean(item.requiresInterview),
        eligibilityRuleSetId: item.eligibilityRuleSetId ? String(item.eligibilityRuleSetId) : '',
        meritFormulaId: item.meritFormulaId ? String(item.meritFormulaId) : '',
        quotas: Object.fromEntries(
          lookups.quotas.map((q) => [q.id, item.quotas.find((x) => x.quotaTypeId === q.id)?.seats ?? 0]),
        ),
      })),
    );
  }, [cycle?.id, cycle?.programs, lookups.quotas]);

  const edit = (index, key, value) =>
    setRows((items) => items.map((item, i) => (i === index ? { ...item, [key]: value } : item)));

  const submit = () =>
    onSave(
      rows.map((row) => ({
        programId: Number(row.programId),
        totalSeats: Number(row.totalSeats),
        requiresTest: row.requiresTest,
        requiresInterview: row.requiresInterview,
        eligibilityRuleSetId: row.eligibilityRuleSetId ? Number(row.eligibilityRuleSetId) : null,
        meritFormulaId: row.meritFormulaId ? Number(row.meritFormulaId) : null,
        quotas: Object.entries(row.quotas)
          .filter(([, seats]) => Number(seats) > 0)
          .map(([quotaTypeId, seats]) => ({ quotaTypeId: Number(quotaTypeId), seats: Number(seats) })),
      })),
    );

  const totalSeatsSum = rows.reduce((sum, row) => sum + (Number(row.totalSeats) || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-ink-200 bg-white px-4 py-3 shadow-xs">
        <div>
          <h2 className="font-display text-base font-semibold text-ink-900">Programmes &amp; seat configuration</h2>
          <p className="text-xs text-ink-500">
            Choose programmes, quota allocations, eligibility and merit settings before opening the cycle.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-md border border-ink-200 bg-ink-25 px-2.5 py-1 text-xs font-medium text-ink-700">
            {rows.length} {rows.length === 1 ? 'programme' : 'programmes'} · {totalSeatsSum} seats
          </span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              setRows((items) => [
                ...items,
                {
                  programId: '',
                  totalSeats: 30,
                  requiresTest: true,
                  requiresInterview: false,
                  eligibilityRuleSetId: '',
                  meritFormulaId: '',
                  quotas: {},
                },
              ])
            }
          >
            <Plus className="size-4" />
            Add programme
          </Button>
        </div>
      </div>

      {!rows.length ? (
        <div className="rounded-md border border-dashed border-ink-300 bg-white py-12 text-center text-sm text-ink-500">
          Add a programme to configure this intake.
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map((row, index) => {
            const allocatedSeats = lookups.quotas.reduce((sum, q) => sum + (Number(row.quotas[q.id]) || 0), 0);
            const totalSeats = Number(row.totalSeats) || 0;
            const allocationState =
              allocatedSeats === totalSeats ? 'balanced' : allocatedSeats > totalSeats ? 'over' : 'under';

            return (
              <div
                key={`${row.programId}-${index}`}
                className="overflow-hidden rounded-md border border-ink-200/90 bg-white shadow-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 bg-ink-25 px-4 py-3">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-50 text-xs font-semibold text-brand-700">
                      {index + 1}
                    </span>
                    <div className="min-w-[220px] max-w-md flex-1">
                      <Select
                        aria-label="Programme"
                        value={row.programId}
                        onChange={(e) => edit(index, 'programId', e.target.value)}
                        className="h-9 text-sm"
                      >
                        <option value="">Choose programme…</option>
                        {lookups.programs.map((program) => (
                          <option key={program.id} value={program.id}>
                            {program.code} · {program.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {row.programId && (() => {
                      const saved = cycle?.programs?.find((item) => String(item.programId) === row.programId);
                      if (!saved) return null;
                      return saved.intakeBatch
                        ? <span className="rounded-md bg-ink-100 px-2.5 py-1 font-mono text-xs text-ink-700" title="Enrolled students join this Academic batch">{saved.intakeBatch.code}</span>
                        : <Link to="/admin/academic/batches" className="rounded-md bg-warning-50 px-2.5 py-1 text-xs font-medium text-warning-700 hover:underline" title="Enrollment is blocked until the intake batch exists">No intake batch</Link>;
                    })()}
                    <span
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums ${
                        allocationState === 'balanced'
                          ? 'bg-success-50 text-success-700'
                          : allocationState === 'over'
                            ? 'bg-danger-50 text-danger-700'
                            : 'bg-ink-100 text-ink-700'
                      }`}
                    >
                      Allocated: {allocatedSeats} / {totalSeats}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-ink-500 hover:bg-danger-50 hover:text-danger-700"
                      onClick={() => setRows((items) => items.filter((_, i) => i !== index))}
                    >
                      <Trash2 className="size-4" />
                      Remove
                    </Button>
                  </div>
                </div>

                <div className="space-y-4 p-4">
                  <div className="grid gap-3 sm:grid-cols-[140px_1fr_1fr]">
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-ink-700">Total seats</span>
                      <Input
                        aria-label="Total seats"
                        type="number"
                        min="1"
                        value={row.totalSeats}
                        onChange={(e) => edit(index, 'totalSeats', e.target.value)}
                        className="h-9 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-ink-700">Eligibility rules</span>
                      <Select
                        aria-label="Eligibility rules"
                        value={row.eligibilityRuleSetId}
                        onChange={(e) => edit(index, 'eligibilityRuleSetId', e.target.value)}
                        className="h-9 text-sm"
                      >
                        <option value="">Select eligibility rules…</option>
                        {lookups.ruleSets.map((set) => (
                          <option key={set.id} value={set.id}>
                            {set.name}
                          </option>
                        ))}
                      </Select>
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-ink-700">Merit formula</span>
                      <Select
                        aria-label="Merit formula"
                        value={row.meritFormulaId}
                        onChange={(e) => edit(index, 'meritFormulaId', e.target.value)}
                        className="h-9 text-sm"
                      >
                        <option value="">Select merit formula…</option>
                        {lookups.formulas.map((formula) => (
                          <option key={formula.id} value={formula.id}>
                            {formula.name}
                          </option>
                        ))}
                      </Select>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 border-t border-ink-100 pt-3 text-sm text-ink-700">
                    <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        className="size-4 accent-brand-600"
                        checked={row.requiresTest}
                        onChange={(e) => edit(index, 'requiresTest', e.target.checked)}
                      />
                      Admission test required
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        className="size-4 accent-brand-600"
                        checked={row.requiresInterview}
                        onChange={(e) => edit(index, 'requiresInterview', e.target.checked)}
                      />
                      Interview required
                    </label>
                  </div>

                  {lookups.quotas.length > 0 ? (
                    <div className="border-t border-ink-100 pt-3">
                      <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ink-500">
                        Quota seat allocations
                      </p>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {lookups.quotas.map((quota) => (
                          <label key={quota.id} className="flex flex-col justify-between gap-1.5">
                            <span className="line-clamp-2 text-sm font-medium text-ink-700">{quota.name}</span>
                            <Input
                              className="h-9 text-sm"
                              type="number"
                              min="0"
                              value={row.quotas[quota.id] ?? 0}
                              onChange={(e) =>
                                edit(index, 'quotas', { ...row.quotas, [quota.id]: e.target.value })
                              }
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-ink-200 pt-4">
        <Button variant="secondary" asChild>
          <Link to="/admin/admissions/cycles">Back to cycles</Link>
        </Button>
        <Button onClick={submit} loading={busy} disabled={rows.some((r) => !r.programId)}>
          Save programme seats
        </Button>
      </div>
    </div>
  );
}

/** A-302b Cycle programme seats configuration page. */
export default function AdmissionCycleSeatsPage() {
  const { id } = useParams();
  const cycle = useCycle(id);
  const lookups = useAdmissionsLookups();
  const mutations = useCycleMutations();

  useDocumentTitle(cycle.data ? `${cycle.data.code} · Programme seats` : 'Programme seats');

  const savePrograms = async (programs) => {
    try {
      await mutations.savePrograms.mutateAsync({ id, programs });
      toast.success('Programme seats saved');
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <div>
      <PageHeader
        title={cycle.data ? `${cycle.data.code} · ${cycle.data.name}` : 'Programme seats'}
        description={
          cycle.data
            ? `Intake window: ${formatDate(cycle.data.opensAt)} – ${formatDate(cycle.data.closesAt)}`
            : 'Configure programmes, quota allocations, eligibility rules and merit formulas.'
        }
        actions={
          <div className="flex items-center gap-2.5">
            {cycle.data?.status ? <StatusBadge status={cycle.data.status} /> : null}
            <Button variant="secondary" size="sm" asChild>
              <Link to="/admin/admissions/cycles">
                <ArrowLeft className="size-4" />
                Back to cycles
              </Link>
            </Button>
          </div>
        }
      />

      <div className="mt-6">
        {cycle.isLoading || lookups.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : cycle.isError ? (
          <ErrorState error={cycle.error} onRetry={cycle.refetch} />
        ) : lookups.isError ? (
          <ErrorState error={lookups.error} onRetry={lookups.refetch} />
        ) : cycle.data && lookups.data ? (
          <SeatEditor
            cycle={cycle.data}
            lookups={lookups.data}
            onSave={savePrograms}
            busy={mutations.savePrograms.isPending}
          />
        ) : null}
      </div>
    </div>
  );
}
