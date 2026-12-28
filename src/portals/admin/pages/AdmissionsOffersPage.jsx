import { useState } from 'react';
import { toast } from 'sonner';
import { Check, Clock3, Send, X, ThumbsUp } from 'lucide-react';
import {
  useAdmissionsOperations,
  useCycle,
  useCycles,
  useMeritRuns,
  useOffers,
  useSeatLedger,
} from '@/features/admissions/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, DateTimePicker, EmptyState, PageHeader, Select, StatusBadge, usePrompt } from '@/shared/ui';
import { DataTable, TableToolbar } from '@/shared/ui/DataTable';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useChallanPayment } from '@/features/admissions/components/ChallanList';

/** A-310 Offer issue and response tracking, with the Academic intake seat ledger. */
export default function AdmissionsOffersPage() {
  const [ask, promptDialog] = usePrompt();
  useDocumentTitle('Admission offers');
  const [cycleId, setCycleId] = useState('');
  const [runId, setRunId] = useState('');
  const [expiry, setExpiry] = useState('');
  const [ledgerId, setLedgerId] = useState('');
  const cycles = useCycles({ page: 1, pageSize: 100, sort: '-opens' });
  const selectedCycle = useCycle(cycleId);
  const runs = useMeritRuns(cycleId ? { cycleId: Number(cycleId) } : {});
  const offers = useOffers(cycleId ? { cycleId: Number(cycleId) } : {});
  const ledger = useSeatLedger(ledgerId);
  const ops = useAdmissionsOperations();
  const [pay, payDialog] = useChallanPayment(ops.payChallan);

  const act = async (id, action, body = {}) => {
    try {
      await ops.offerAction.mutateAsync({ id, action, body });
      toast.success(
        action === 'confirm-enrollment' ? 'Enrollment confirmed and sent to Academic' : 'Offer updated',
      );
    } catch (e) {
      toast.error(e.message);
    }
  };

  const issue = async () => {
    try {
      await ops.issue.mutateAsync({ meritRunId: Number(runId), expiresAt: new Date(expiry).toISOString() });
      toast.success('Offers issued');
    } catch (e) {
      toast.error(e.message);
    }
  };

  const rows = offers.data ?? [];

  const columns = [
    {
      key: 'offerNo',
      header: 'Offer',
      className: 'font-mono whitespace-nowrap',
      cell: (o) => (
        <div>
          <span className="font-semibold text-ink-900">{o.offerNo}</span>
          <div className="text-xs text-ink-500">{o.applicationNo}</div>
          <div className="font-sans text-xs text-ink-500">Expires {formatDate(o.expiresAt)}</div>
        </div>
      ),
    },
    {
      key: 'applicantName',
      header: 'Applicant',
      cell: (o) => (
        <div>
          <span className="font-medium text-ink-900">{o.applicantName}</span>
          <div className="text-xs text-ink-500">{o.programCode} · {o.quotaName}</div>
          <div className="text-xs text-ink-500">{o.verifiedRequiredDocuments} documents verified</div>
        </div>
      ),
    },
    {
      key: 'challan',
      header: 'Admission fee',
      cell: (o) => (o.challanNo ? (
        <div className="space-y-1">
          <div className="font-mono text-[12px] text-ink-900">{o.challanNo}</div>
          <div className="text-xs text-ink-500">{formatMoney(o.challanAmount)}{o.challanStatus === 'unpaid' ? ` · due ${formatDate(o.challanDueOn)}` : ''}</div>
          {o.challanStatus === 'unpaid' && ['issued', 'accepted'].includes(o.status) ? (
            <Button can="admissions.applications.update" size="sm" variant="soft" onClick={() => pay({ id: o.challanId, challanNo: o.challanNo, kind: 'admission', amount: o.challanAmount })}>Mark paid</Button>
          ) : <StatusBadge status={o.challanStatus} />}
        </div>
      ) : <StatusBadge status={o.feeStatus} />),
    },
    {
      key: 'intake',
      header: 'Intake batch',
      className: 'whitespace-nowrap',
      cell: (o) => (o.registrationNo ? (
        <div><span className="font-mono text-[12px] text-ink-900">{o.registrationNo}</span><div className="text-xs text-ink-500">{o.intakeBatchCode ?? '—'}</div></div>
      ) : o.intakeBatchCode ? <span className="font-mono text-[12px]">{o.intakeBatchCode}</span> : <span className="text-xs font-medium text-warning-700" title="Create the batch in Academics → Term planning → Batches">No batch yet</span>),
    },
    { key: 'status', header: 'Status', cell: (o) => <StatusBadge status={o.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (o) =>
        ['issued', 'accepted', 'fee_paid'].includes(o.status) ? (
          <div className="flex justify-end gap-1">
            {o.status !== 'fee_paid' && (
            <Button can="admissions.offers.update"
              size="sm"
              variant="secondary"
              title="Extend expiry"
              onClick={async () => {
                const values = await ask({
                  title: 'Extend offer expiry', description: `${o.offerNo ?? 'Offer'} — choose the new deadline for the applicant's response.`, submitLabel: 'Extend offer',
                  fields: [{ name: 'expiresAt', label: 'New expiry', type: 'datetime', required: true, defaultValue: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16) }],
                });
                if (values) act(o.id, 'extend', { expiresAt: new Date(values.expiresAt).toISOString() });
              }}
            >
              <Clock3 className="size-4" />
            </Button>
            )}
            {o.status === 'issued' && (
              <Button can="admissions.offers.update"
                size="sm"
                variant="secondary"
                title="Record acceptance at the counter"
                onClick={async () => {
                  const values = await ask({
                    title: `Record acceptance — ${o.applicantName ?? o.offerNo}`,
                    description: 'Use this when the applicant accepts in person. Online applicants accept from the applicant portal.',
                    submitLabel: 'Record acceptance',
                    fields: [{ name: 'reason', label: 'Note (optional)', type: 'textarea', placeholder: 'Accepted at the admissions counter' }],
                  });
                  if (values) act(o.id, 'accept', { reason: values.reason || undefined });
                }}
              >
                <ThumbsUp className="size-4" />
              </Button>
            )}
            <Button can="admissions.offers.update"
              size="sm"
              variant="secondary"
              title={o.status === 'issued' ? 'Record the acceptance first' : o.status !== 'fee_paid' ? 'Admission fee is not paid yet' : !o.intakeBatchCode ? 'No intake batch — create it in Academics first' : 'Confirm enrollment'}
              disabled={o.status !== 'fee_paid' || !o.intakeBatchCode}
              onClick={() => act(o.id, 'confirm-enrollment')}
            >
              <Check className="size-4" />
            </Button>
            <Button can="admissions.offers.update"
              size="sm"
              variant="ghost"
              title="Revoke offer"
              onClick={async () => {
                const values = await ask({
                  title: `Revoke ${o.offerNo}`, description: 'The seat goes back to the merit list and any unpaid admission challan is voided. This cannot be undone.', submitLabel: 'Revoke offer', danger: true,
                  fields: [{ name: 'reason', label: 'Reason', type: 'textarea', required: true, defaultValue: 'Revoked by admissions' }],
                });
                if (values) act(o.id, 'revoke', { reason: values.reason });
              }}
            >
              <X className="size-4" />
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div>
      {promptDialog}
      {payDialog}
      <PageHeader
        title="Offers & enrollment"
      />

      <section className="rounded-2xl border border-ink-200 bg-white p-4">
        <h2 className="font-display text-base font-semibold text-ink-900">Issue offers</h2>
        <div className="mt-3 grid items-center gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
          <Select
            aria-label="Admission cycle"
            value={cycleId}
            onChange={(e) => {
              setCycleId(e.target.value);
              setRunId('');
            }}
          >
            <option value="">Choose cycle…</option>
            {(cycles.data?.items ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name}
              </option>
            ))}
          </Select>
          <Select aria-label="Published merit run" value={runId} onChange={(e) => setRunId(e.target.value)}>
            <option value="">Published merit list…</option>
            {(runs.data ?? [])
              .filter((r) => r.status === 'published')
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.programCode} · {r.quotaName} · merit list {r.runNo}
                </option>
              ))}
          </Select>
          <DateTimePicker aria-label="Offer expiry" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
          <Button can="admissions.offers.issue" onClick={issue} disabled={!runId || !expiry} loading={ops.issue.isPending}>
            <Send className="size-4" />
            Issue offers
          </Button>
        </div>
      </section>

      <section className="mt-5 overflow-hidden rounded-2xl border border-ink-200 bg-white">
        <TableToolbar
          actions={
            <Select
              aria-label="Seat ledger programme cycle"
              className="w-64"
              value={ledgerId}
              onChange={(e) => setLedgerId(e.target.value)}
            >
              <option value="">View seat ledger by programme…</option>
              {(selectedCycle.data?.programs ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {selectedCycle.data.code} · {p.programCode}
                </option>
              ))}
            </Select>
          }
        >
          <h2 className="font-display text-base font-semibold text-ink-900">Offer register</h2>
        </TableToolbar>

        <DataTable
          caption="Offer register"
          columns={columns}
          rows={rows}
          paginate
          loading={offers.isLoading}
          error={offers.error}
          onRetry={offers.refetch}
          empty={<EmptyState title="No offers" description="Select a published merit run to issue offers." />}
        />
      </section>

      {ledgerId && (
        <section className="mt-5 rounded-2xl border border-ink-200 bg-white p-4">
          <h2 className="font-display text-base font-semibold text-ink-900">Seat ledger</h2>
          {ledger.error ? (
            <p className="mt-2 text-sm text-danger-700">{ledger.error.message}</p>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {(ledger.data ?? []).map((row) => (
                <article key={row.quotaTypeId} className="rounded-md border border-ink-200 bg-ink-25 p-3">
                  <p className="font-semibold text-ink-900">{row.quotaName}</p>
                  <p className="mt-1 text-sm text-ink-500">
                    {row.confirmed} enrolled · {row.held} held
                  </p>
                  <p className="text-sm font-medium text-ink-700">
                    {row.available} of {row.seats} seats available
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
