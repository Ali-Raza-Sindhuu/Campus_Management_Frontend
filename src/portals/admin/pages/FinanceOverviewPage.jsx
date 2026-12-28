import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CalendarClock, FileStack, HandCoins, Landmark, ReceiptText, Wallet } from 'lucide-react';
import { useFinanceLookups, useFinanceOverview } from '@/features/finance/queries';
import { Section, rupees, methodLabel } from '@/features/finance/components/FinanceUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, QueryState, Skeleton } from '@/shared/ui';
import { FilterSelect } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatNumber, humanize, plural } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { Masthead, MetricRow } from '../components/ModuleOverview';

/** A-601 Finance overview — docs/13 §10.0: KPIs for the term, weekly collections, ageing, programmes, needs attention. */
export default function FinanceOverviewPage() {
  useDocumentTitle('Finance overview');
  const [params, setParams] = useSearchParams();
  const termId = params.get('term') || undefined;
  const lookups = useFinanceLookups();
  const overview = useFinanceOverview(termId);
  return (
    <div className="space-y-4">
      <Masthead title="Finance" photo="finance"
        facts={overview.data ? [{ label: 'collected of what was billed', value: `${Number(overview.data.collectionRate).toFixed(1)}%` }, { label: overview.data.invoices === 1 ? 'invoice' : 'invoices', value: formatNumber(overview.data.invoices) }] : undefined}
        actions={<>
          <FilterSelect label="Term" value={termId ?? String(overview.data?.term?.id ?? '')} onChange={(value) => setParams(value ? { term: value } : {})} required
            options={(lookups.data?.terms ?? []).map((term) => ({ value: String(term.id), label: `${term.code}, ${term.name}` }))} />
          <Button can="finance.invoices.create" asChild><Link to="/admin/finance/invoices?bill=1"><FileStack className="size-4" />Bill a term</Link></Button>
        </>} />
      <QueryState query={overview} loading={<Skeleton className="h-[640px] rounded-xl" />}>{(data) => <Overview data={data} />}</QueryState>
    </div>
  );
}

function Overview({ data }) {
  const { data: me } = useMe();
  const maxWeek = Math.max(1, ...data.weekly.map((row) => Number(row.amount)));
  const maxProgramme = Math.max(1, ...data.programmes.map((row) => Number(row.billed)));
  const agingTotal = data.aging.reduce((sum, row) => sum + Number(row.amount), 0) || 1;
  const attention = { ...data.attention, drafts: hasPermission(me, 'finance.journals.view') ? data.attention.drafts : [] };
  const attentionCount = attention.payments.length + attention.refunds.length + attention.drafts.length + (data.expiringVouchers ? 1 : 0);
  return (
    <>
      <MetricRow items={[
        { label: `Billed in ${data.term?.code ?? 'this term'}`, value: rupees(data.billed), icon: ReceiptText, to: '/admin/finance/invoices' },
        { label: 'Collected', value: rupees(data.collected), icon: Wallet, to: '/admin/finance/payments' },
        { label: 'Outstanding', value: rupees(data.outstanding), icon: AlertTriangle, footer: Number(data.overdue) > 0 ? `${rupees(data.overdue)} is past due` : 'Nothing past due', to: '/admin/finance/reports?report=defaulters' },
        { label: 'To verify', value: data.pendingVerification.n, icon: HandCoins, footer: data.pendingVerification.n ? rupees(data.pendingVerification.amount) : 'All payments verified', to: '/admin/finance/payments?status=pending_verification' },
      ]} />

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Section title="Collections by week">
          {data.weekly.length === 0 ? <p className="text-sm text-ink-500">No payments in the last eight weeks.</p> : (
            <ol className="flex h-48 items-end gap-3" aria-label="Collections by week">
              {data.weekly.map((row) => (
                <li key={row.week} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[11.5px] font-medium tabular-nums text-ink-700">{rupees(row.amount).replace('PKR ', '')}</span>
                  <span className="w-full max-w-14 rounded-t-md bg-brand-600" style={{ height: `${Math.max(4, (Number(row.amount) / maxWeek) * 100)}%` }} title={`${plural(row.payments, 'payment')}`} />
                  <span className="text-[11.5px] text-ink-500">{formatDate(row.weekStart).replace(/ \d{4}$/, '')}</span>
                </li>
              ))}
            </ol>
          )}
        </Section>
        <Section title="Receivables ageing">
          <div className="flex h-3 overflow-hidden rounded-full bg-ink-100" aria-hidden="true">
            {data.aging.map((row, index) => <span key={row.bucket} className={cn(['bg-ink-200', 'bg-ink-400', 'bg-ink-600', 'bg-ink-800', 'bg-brand-600'][index] ?? 'bg-ink-400')} style={{ width: `${(Number(row.amount) / agingTotal) * 100}%` }} />)}
          </div>
          <table className="mt-4 w-full text-[13px]">
            <caption className="sr-only">Receivables ageing</caption>
            <tbody className="divide-y divide-ink-100">
              {data.aging.length === 0 && <tr><td className="py-2 text-ink-500">Nothing outstanding.</td></tr>}
              {data.aging.map((row) => <tr key={row.bucket}><th scope="row" className="py-2 text-left font-normal text-ink-700">{row.bucket === 'Not due' ? 'Not yet due' : `${row.bucket} days`}</th><td className="py-2 text-right text-ink-500">{row.invoices} inv.</td><td className="py-2 text-right font-medium tabular-nums text-ink-900">{rupees(row.amount)}</td></tr>)}
            </tbody>
          </table>
          <Link to="/admin/finance/reports?report=defaulters" className="mt-3 inline-block text-[13px] font-medium text-brand-700 hover:underline">See who owes</Link>
        </Section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Section title="Billed and collected by programme" >
          {data.programmes.length === 0 ? <EmptyState icon={FileStack} title="Nothing billed for this term" description="Use Bill a term to issue the semester vouchers." /> : (
            <ul className="space-y-4">
              {data.programmes.map((row) => (
                <li key={row.code}>
                  <div className="flex items-baseline justify-between gap-3 text-[13px]"><span className="font-medium text-ink-900">{row.code} <span className="font-normal text-ink-500">· {row.name}</span></span><span className="tabular-nums text-ink-600">{rupees(row.collected)} of {rupees(row.billed)}</span></div>
                  <div className="relative mt-1.5 h-2 rounded-full bg-ink-100" style={{ width: `${(Number(row.billed) / maxProgramme) * 100}%` }}>
                    <span className="absolute inset-y-0 left-0 rounded-full bg-brand-600" style={{ width: `${Number(row.billed) ? (Number(row.collected) / Number(row.billed)) * 100 : 0}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Needs attention" description={attentionCount ? `${plural(attentionCount, 'item')} waiting` : 'All clear'}>
          {attentionCount === 0 ? <p className="text-sm text-ink-500">No payments, refunds or journals waiting.</p> : (
            <ul className="divide-y divide-ink-100 text-[13px]">
              {attention.payments.map((row) => <Item key={`p${row.id}`} icon={HandCoins} to="/admin/finance/payments?status=pending_verification" title={`Verify ${row.receiptNo} · ${rupees(row.amount)}`} hint={`${row.payerName ?? '—'} · ${methodLabel(row.method)} · recorded by ${row.recordedByName}`} />)}
              {attention.refunds.map((row) => <Item key={`r${row.id}`} icon={Wallet} to="/admin/finance/refunds" title={`Refund ${rupees(row.amount)} · ${row.status}`} hint={row.payerName} />)}
              {attention.drafts.map((row) => <Item key={`j${row.id}`} icon={Landmark} to={`/admin/finance/accounting?journal=${row.id}`} title={`Post journal · ${row.narration}`} hint={`Draft${row.sourceType ? ` from ${row.sourceType === 'payroll_run' ? 'HR payroll' : row.sourceType === 'separation' ? 'HR final settlement' : humanize(row.sourceType).toLowerCase()}` : ', written by hand'} · ${formatDate(row.entryDate)}`} />)}
              {data.expiringVouchers > 0 && <Item icon={CalendarClock} to="/admin/finance/invoices?status=unpaid" title={`${plural(data.expiringVouchers, 'voucher')} ${data.expiringVouchers === 1 ? 'expires' : 'expire'} this week`} hint="Reissue with a new due date if the student needs more time." />}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}

const Item = ({ icon: Icon, to, title, hint }) => (
  <li><Link to={to} className="flex items-start gap-3 rounded-md py-2.5 hover:bg-ink-50 focus-visible:shadow-focus focus-visible:outline-none">
    <Icon className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" />
    <span className="min-w-0"><span className="block font-medium text-ink-900">{title}</span>{hint && <span className="block truncate text-ink-500">{hint}</span>}</span>
  </Link></li>
);
