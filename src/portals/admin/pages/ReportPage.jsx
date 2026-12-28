import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { useParams, useSearchParams } from 'react-router-dom';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { hasPermission, useMe } from '@/features/identity/queries';
import { useReport, useReportExport } from '@/features/reports/queries';
import { downloadCsv } from '@/features/students/csv';
import { Button, EmptyState, ErrorState, Input, PageHeader, StatusBadge } from '@/shared/ui';
import { DataTable, FilterSelect, TableCard } from '@/shared/ui/DataTable';
import { PageSkeleton } from '@/shared/ui/Loader';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatMoney, formatNumber, humanize } from '@/shared/lib/format';
import { downloadXlsx } from '@/shared/lib/xlsx';
import { BAR_RADIUS, ChartPanel, OverviewPanel, OverviewTooltip, RankedList, chartAxis, chartCursor, chartGrid } from '../components/ModuleOverview';

const FILTERS = { term: ['termId', 'Term'], cycle: ['cycleId', 'Cycle'], month: ['runId', 'Month'], program: ['programId', 'Programme'], department: ['departmentId', 'Department'] };
const REQUIRED = ['term', 'cycle', 'month'];
const NUMERIC = ['number', 'money', 'percent'];
const KEYS = [...Object.values(FILTERS).map(([key]) => key), 'from', 'to'];

/** One value as words: on the page, in the print and in the files. */
function show(value, type) {
  if (value === null || value === undefined || value === '') return '—';
  if (type === 'money') return formatMoney(value);
  if (type === 'percent') return `${formatNumber(value)}%`;
  if (type === 'number') return formatNumber(value);
  if (type === 'date') return formatDate(value);
  return type === 'words' || type === 'status' ? humanize(value) : value;
}

/** A-921 one report — docs/13 RP1–RP4. The filters live in the URL, so a report can be shared as a link. */
export default function ReportPage() {
  const { key } = useParams();
  const [search, setSearch] = useSearchParams();
  const params = Object.fromEntries(KEYS.map((name) => [name, search.get(name)]).filter(([, value]) => value));
  const { data: me } = useMe();
  const query = useReport(key, params);
  const file = useReportExport();
  const report = query.data?.key === key ? query.data : null;
  useDocumentTitle(report?.title ?? 'Report');
  if (query.isError) return <ErrorState error={query.error} onRetry={query.refetch} />;
  if (!report) return <PageSkeleton />;

  const set = (name, value) => setSearch((current) => { const next = new URLSearchParams(current); if (value) next.set(name, value); else next.delete(name); return next; }, { replace: true });
  const save = (kind) => file.mutate({ key, ...report.chosen }, {
    onSuccess: ({ title, columns, rows }) => {
      const heads = columns.map((column) => column.label);
      const cells = rows.map((row) => columns.map(({ key: name, type }) => (NUMERIC.includes(type) ? row[name] ?? '' : show(row[name], type))));
      if (kind === 'csv') downloadCsv(`${key}.csv`, [heads, ...cells]);
      else downloadXlsx(`${key}.xlsx`, title.slice(0, 31), heads, cells, columns.map(({ type }) => (NUMERIC.includes(type) ? 15 : 26)));
    },
    onError: (error) => toast.error(error.message),
  });
  const chosen = report.filters.flatMap((filter) => {
    if (filter === 'dates') return [`${formatDate(report.chosen.from)} to ${formatDate(report.chosen.to)}`];
    const match = report.options[FILTERS[filter][0]].find((option) => Number(option.id) === report.chosen[FILTERS[filter][0]]);
    return match ? [match.label] : [];
  });

  return (
    <>
      <div className="print:hidden">
        <PageHeader title={report.title} breadcrumbs={[{ label: 'Reports', to: '/admin/reports' }, { label: report.module }]}
          actions={<>
            {hasPermission(me, 'reports.catalogue.export') && <><Button variant="secondary" onClick={() => save('csv')} disabled={!report.rows.length || file.isPending}><Download />CSV</Button><Button variant="secondary" onClick={() => save('xlsx')} disabled={!report.rows.length || file.isPending}><FileSpreadsheet />Excel</Button></>}
            <Button onClick={() => window.print()} disabled={!report.rows.length}><Printer />Print</Button>
          </>} />
        {report.filters.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            {report.filters.map((filter) => (filter === 'dates' ? (
              <span key={filter} className="flex flex-wrap items-center gap-2 text-sm text-ink-500">
                <Input type="date" aria-label="From" className="h-9 w-40" value={report.chosen.from} max={report.chosen.to} onChange={(event) => event.target.value && set('from', event.target.value)} />to
                <Input type="date" aria-label="To" className="h-9 w-40" value={report.chosen.to} min={report.chosen.from} onChange={(event) => event.target.value && set('to', event.target.value)} />
              </span>
            ) : (
              <FilterSelect key={filter} label={FILTERS[filter][1]} value={String(report.chosen[FILTERS[filter][0]] ?? '')} onChange={(value) => set(FILTERS[filter][0], value)}
                required={REQUIRED.includes(filter)} options={report.options[FILTERS[filter][0]].map((option) => ({ value: String(option.id), label: option.label }))} />
            )))}
          </div>
        )}
        <div className="space-y-4">
          {report.chart && new Set(report.rows.map((row) => row[report.chart.value])).size > 1 && <Chart report={report} />}
          <TableCard>
            <DataTable caption={report.title} rowKey="id" rows={report.rows.map((row, id) => ({ id, ...row }))} paginate defaultPageSize={25}
              columns={report.columns.map(({ key: name, label, type }, index) => ({
                key: name, header: label, align: NUMERIC.includes(type) ? 'right' : undefined, priority: index < 4 ? index + 1 : undefined, wrap: !NUMERIC.includes(type) && report.rows.some((row) => String(row[name] ?? '').length > 28),
                cell: (row) => (type === 'status' ? <StatusBadge status={row[name]} /> : index === 0 ? <span className="font-medium text-ink-900">{show(row[name], type)}</span> : show(row[name], type)),
              }))}
              totals={Object.keys(report.totals).length && report.rows.length > 1 ? Object.fromEntries(report.columns.map(({ key: name, type }) => [name, name in report.totals ? show(report.totals[name], type) : ''])) : undefined}
              empty={<EmptyState title="Nothing to report" description={chosen.length ? `No records for ${chosen.join(', ')}.` : undefined} className="border-0" />} />
          </TableCard>
          {report.more && <p className="text-[13px] text-ink-500">Only the first {formatNumber(report.rows.length)} rows are shown. The files carry more.</p>}
        </div>
      </div>
      <Sheet report={report} chosen={chosen} />
    </>
  );
}

function Chart({ report }) {
  const { label, value, title } = report.chart;
  const type = report.columns.find((column) => column.key === value).type;
  const name = report.columns.find((column) => column.key === label).type;
  const rows = report.rows.map((row) => ({ label: name === 'date' ? formatDate(row[label]).slice(0, 6) : show(row[label], name), value: Number(row[value]) || 0 }));
  const words = new Set(rows.map((row) => row.label)).size === rows.length && (rows.some((row) => row.label.length > 12) || rows.length > 31);
  if (words || rows.length < 5) return <OverviewPanel title={title}><RankedList items={[...rows].sort((a, b) => b.value - a.value)} format={(number) => show(number, type)} /></OverviewPanel>;
  return (
    <ChartPanel title={title} height={210}>
      <BarChart data={rows} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
        <CartesianGrid {...chartGrid} />
        <XAxis dataKey="label" {...chartAxis} interval="preserveStartEnd" />
        <YAxis {...chartAxis} width={type === 'money' ? 62 : 36} allowDecimals={type !== 'number'} tickFormatter={(number) => new Intl.NumberFormat('en-PK', { notation: 'compact' }).format(number)} />
        <Tooltip cursor={chartCursor} content={<OverviewTooltip format={(number) => show(number, type)} />} />
        <Bar dataKey="value" name={title} fill="var(--chart-key)" radius={BAR_RADIUS} maxBarSize={44} />
      </BarChart>
    </ChartPanel>
  );
}

/** The paper copy: every row, no menus. */
function Sheet({ report, chosen }) {
  return (
    <div className="print-doc hidden print:block"><div className="sheet sheet-a4-landscape">
      <p className="text-[12px] text-ink-600">Northbridge University, {report.module}</p>
      <h1 className="mt-1 text-[20px] font-semibold">{report.title}</h1>
      <p className="mb-4 mt-1 text-[12px] text-ink-600">{[...chosen, `printed ${formatDate(new Date())}`].join(', ')}</p>
      <table className="w-full text-[11.5px]">
        <thead><tr className="border-b border-ink-900 text-left">{report.columns.map(({ key, label, type }) => <th key={key} className={`py-1.5 pr-3 font-semibold ${NUMERIC.includes(type) ? 'text-right' : ''}`}>{label}</th>)}</tr></thead>
        <tbody>{report.rows.map((row, index) => <tr key={index} className="border-b border-ink-200">{report.columns.map(({ key, type }) => <td key={key} className={`py-1.5 pr-3 ${NUMERIC.includes(type) ? 'text-right tabular-nums' : ''}`}>{show(row[key], type)}</td>)}</tr>)}</tbody>
        {Object.keys(report.totals).length > 0 && report.rows.length > 1 && <tfoot><tr className="font-semibold">{report.columns.map(({ key, type }, index) => <td key={key} className={`py-1.5 pr-3 ${NUMERIC.includes(type) ? 'text-right tabular-nums' : ''}`}>{key in report.totals ? show(report.totals[key], type) : index === 0 ? 'Total' : ''}</td>)}</tr></tfoot>}
      </table>
    </div></div>
  );
}
