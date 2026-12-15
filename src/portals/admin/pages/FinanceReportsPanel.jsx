import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { get } from '@/shared/api/httpClient';
import { Input, Select } from '@/shared/ui';
const money = (value) => `PKR ${Number(value ?? 0).toLocaleString()}`;
const titles = {
  'trial-balance': 'Trial balance',
  'income-statement': 'Income statement',
  'balance-sheet': 'Balance sheet',
  aging: 'Receivables aging',
  collections: 'Collections',
  defaulters: 'Defaulters',
  scholarships: 'Scholarship awards',
};
export default function FinanceReportsPanel() {
  const [report, setReport] = useState('trial-balance');
  const [dates, setDates] = useState({ fromDate: '', toDate: '' });
  const query = useQuery({
    queryKey: ['finance', 'report', report, dates],
    queryFn: ({ signal }) => get(`admin/finance/reports/${report}`, dates, signal),
  });
  const rows = query.data ?? [];
  const columns = rows.length ? Object.keys(rows[0]) : [];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Select aria-label="Finance report" value={report} onChange={(e) => setReport(e.target.value)}>
          {Object.entries(titles).map(([key, title]) => (
            <option value={key} key={key}>
              {title}
            </option>
          ))}
        </Select>
        {['trial-balance', 'income-statement', 'collections'].includes(report) && (
          <>
            <Input
              aria-label="From date"
              type="date"
              value={dates.fromDate}
              onChange={(e) => setDates({ ...dates, fromDate: e.target.value })}
            />
            <Input
              aria-label="To date"
              type="date"
              value={dates.toDate}
              onChange={(e) => setDates({ ...dates, toDate: e.target.value })}
            />
          </>
        )}
      </div>
      <section className="overflow-auto rounded-xl border bg-white">
        <h2 className="border-b p-4 font-semibold">{titles[report]}</h2>
        {query.isLoading ? (
          <p className="p-4">Loading report…</p>
        ) : query.isError ? (
          <p role="alert" className="p-4">
            {query.error.message}
          </p>
        ) : rows.length ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {columns.map((key) => (
                  <th className="p-3" key={key}>
                    {key
                      .replace(/[A-Z]/g, (c) => ` ${c}`)
                      .replaceAll('_', ' ')
                      .replace(/^./, (c) => c.toUpperCase())}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr className="border-t" key={row.id ?? row.code ?? row.invoiceNo ?? `${report}-${index}`}>
                  {columns.map((key) => (
                    <td className="p-3" key={key}>
                      {typeof row[key] === 'number' &&
                      ['amount', 'balance', 'debit', 'credit', 'debitTotal', 'creditTotal', 'awardedValue'].includes(key)
                        ? money(row[key])
                        : (row[key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="p-5 text-sm text-ink-500">No rows for this report.</p>
        )}
      </section>
    </div>
  );
}
