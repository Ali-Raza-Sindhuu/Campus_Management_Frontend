import { useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Play } from 'lucide-react';
import {
  useAdmissionsLookups,
  useAdmissionsOperations,
  useCycle,
  useCycles,
  useMeritRun,
  useMeritRuns,
} from '@/features/admissions/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Badge, Button, EmptyState, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { DataTable } from '@/shared/ui/DataTable';
import { formatDate } from '@/shared/lib/format';

/** A-309 Merit wizard and published ranking review. */
export default function AdmissionsMeritPage() {
  useDocumentTitle('Merit lists');
  const [cycleId, setCycleId] = useState('');
  const [cycleProgramId, setCycleProgramId] = useState('');
  const [quotaTypeId, setQuotaTypeId] = useState('');
  const [runId, setRunId] = useState(null);
  const cycles = useCycles({ page: 1, pageSize: 100, sort: '-opens' });
  const cycle = useCycle(cycleId);
  const lookups = useAdmissionsLookups();
  const runs = useMeritRuns(cycleId ? { cycleId: Number(cycleId) } : {});
  const selectedRun = useMeritRun(runId);
  const operations = useAdmissionsOperations();
  const formula = cycle.data?.programs.find((item) => String(item.id) === cycleProgramId);

  const run = async () => {
    try {
      const result = await operations.runMerit.mutateAsync({
        cycleProgramId: Number(cycleProgramId),
        quotaTypeId: Number(quotaTypeId),
      });
      setRunId(result.data.id);
      toast.success('Merit calculations saved as a draft');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const publish = async (id) => {
    try {
      await operations.publishMerit.mutateAsync(id);
      toast.success('Merit list published to applicants');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const rows = runs.data ?? [];

  const detail = selectedRun.data;
  const cutOff = Math.max(0, ...(detail?.entries ?? []).filter((entry) => entry.decision === 'offer').map((entry) => entry.position));
  const entryColumns = [
    {
      key: 'position', header: 'Pos', align: 'right', className: 'font-semibold text-ink-900',
      cell: (entry) => (
        <span className="inline-flex items-center gap-2">
          {entry.position === cutOff && <span className="rounded bg-brand-600 px-1.5 py-0.5 text-[10.5px] font-medium text-white">Cut-off</span>}
          {entry.position}
        </span>
      ),
    },
    { key: 'applicationNo', header: 'Application', className: 'font-mono whitespace-nowrap' },
    { key: 'applicantName', header: 'Applicant', className: 'font-medium text-ink-900' },
    {
      key: 'aggregate',
      header: 'Aggregate',
      align: 'right',
      className: 'font-semibold text-ink-900',
      cell: (entry) => Number(entry.aggregate).toFixed(3),
    },
    {
      key: 'components',
      header: 'Components',
      cell: (entry) => (
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(entry.components).map(([key, value]) => (
            <Badge key={key} intent="neutral">
              <span className="capitalize">{key}</span>: {value}
            </Badge>
          ))}
        </div>
      ),
    },
    { key: 'decision', header: 'Decision', cell: (entry) => <StatusBadge status={entry.decision} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Merit lists"
        description="Calculate ranked merit per programme and quota, review the breakdown, then publish the applicant-visible list."
      />

      <section className="mt-5 rounded-lg border border-ink-200 bg-white p-4 shadow-xs">
        <h2 className="font-display text-base font-semibold text-ink-900">Run merit</h2>
        <p className="mt-1 text-sm text-ink-500">
          Select an intake, programme, and quota. Eligible applicants are scored using the formula assigned in cycle setup.
        </p>
        <div className="mt-3 grid gap-3 md:grid-cols-4">
          <Select
            aria-label="Admission cycle"
            value={cycleId}
            onChange={(e) => {
              setCycleId(e.target.value);
              setCycleProgramId('');
            }}
          >
            <option value="">Cycle…</option>
            {(cycles.data?.items ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.code}
              </option>
            ))}
          </Select>
          <Select aria-label="Programme" value={cycleProgramId} onChange={(e) => setCycleProgramId(e.target.value)}>
            <option value="">Programme…</option>
            {(cycle.data?.programs ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.programCode} · {item.programName}
              </option>
            ))}
          </Select>
          <Select aria-label="Quota type" value={quotaTypeId} onChange={(e) => setQuotaTypeId(e.target.value)}>
            <option value="">Quota…</option>
            {(lookups.data?.quotas ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
          <Button onClick={run} loading={operations.runMerit.isPending} disabled={!cycleProgramId || !quotaTypeId}>
            <Play className="size-4" />
            Calculate &amp; save draft
          </Button>
        </div>
        {formula && (
          <div className="mt-3 rounded-md border border-ink-200 bg-ink-25 p-3 text-sm">
            <strong className="font-semibold text-ink-900">{formula.meritFormulaName ?? 'No formula assigned'}</strong>
            <p className="mt-1 text-ink-500">
              {lookups.data?.formulas.find((item) => item.id === formula.meritFormulaId)?.weights &&
                Object.entries(lookups.data.formulas.find((item) => item.id === formula.meritFormulaId).weights)
                  .map(([key, value]) => `${key}: ${value}%`)
                  .join(' · ')}
            </p>
          </div>
        )}
      </section>

      <section className="mt-5 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-xs">
        <div className="border-b border-ink-200 px-4 py-3.5">
          <h2 className="font-display text-base font-semibold text-ink-900">Merit runs</h2>
        </div>
        {rows.length ? (
          <div className="divide-y divide-ink-100">
            {rows.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                <div>
                  <p className="font-semibold text-ink-900">
                    {item.programCode} · {item.quotaName}{' '}
                    <span className="font-normal text-ink-500">Merit list {item.runNo} · {item.cycleCode}</span>
                  </p>
                  <p className="text-sm text-ink-500">
                    {item.entryCount} applicants · {item.publishedAt ? `Published ${formatDate(item.publishedAt)}` : 'Draft'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={item.status} />
                  <Button size="sm" variant="secondary" onClick={() => setRunId(item.id)}>
                    Review
                  </Button>
                  {item.status === 'draft' && (
                    <Button size="sm" onClick={() => publish(item.id)} loading={operations.publishMerit.isPending}>
                      <CheckCircle2 className="size-4" />
                      Publish
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6">
            <EmptyState title="No merit runs" description="A merit run will appear here after calculations are saved." />
          </div>
        )}
      </section>

      {runId && (
        <section className="mt-5 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-ink-200 px-4 py-3.5">
            <div>
              <h2 className="font-display text-base font-semibold text-ink-900">
                {detail ? `${detail.programCode} · ${detail.quotaName} · ${detail.label ?? `Merit list ${detail.runNo}`}` : 'Merit detail'}
              </h2>
              <p className="text-sm text-ink-500">Offers go to everyone above the cut-off; the next applicants wait for seats released by declines or expiries.</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setRunId(null)}>
              Close
            </Button>
          </div>
          {detail?.seats && (
            <dl className="grid grid-cols-2 divide-ink-100 border-b border-ink-200 sm:grid-cols-5 sm:divide-x">
              {[
                ['Quota seats', detail.seats.seats],
                ['Held by offers', detail.seats.held],
                ['Confirmed', detail.seats.confirmed],
                ['Free now', detail.seats.free],
                ['Ranked', detail.entries.length],
              ].map(([label, value]) => (
                <div key={label} className="px-4 py-3">
                  <dt className="text-[12px] text-ink-500">{label}</dt>
                  <dd className="mt-0.5 text-lg font-semibold tabular-nums text-ink-900">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <DataTable
            caption="Merit ranking entries"
            columns={entryColumns}
            rows={selectedRun.data?.entries ?? []}
            paginate
            loading={selectedRun.isLoading}
            error={selectedRun.error}
            onRetry={selectedRun.refetch}
          />
        </section>
      )}
    </div>
  );
}
