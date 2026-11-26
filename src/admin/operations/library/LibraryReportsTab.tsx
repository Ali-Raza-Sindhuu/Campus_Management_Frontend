import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  getFinesSummary,
  getMemberHistory,
  getMostBorrowedReport,
  getOverdueReport,
} from '@/services/libraryService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/services/apiErrors';

type ReportType = 'OVERDUE' | 'MOST_BORROWED' | 'FINES_SUMMARY' | 'MEMBER_HISTORY';

const pageSize = 20;

function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCsv = (val: string | number | null | undefined) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };
  const csvContent = [headers.join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function LibraryReportsTab() {
  const [activeReport, setActiveReport] = useState<ReportType>('OVERDUE');
  const [page, setPage] = useState(1);
  const [memberIdInput, setMemberIdInput] = useState('');
  const [queriedMemberId, setQueriedMemberId] = useState<number | null>(null);

  // Queries
  const overdueQuery = useQuery({
    queryKey: ['library', 'reports', 'overdue', page],
    queryFn: () => getOverdueReport({ page, pageSize }),
    enabled: activeReport === 'OVERDUE',
  });

  const mostBorrowedQuery = useQuery({
    queryKey: ['library', 'reports', 'most-borrowed', page],
    queryFn: () => getMostBorrowedReport({ page, pageSize }),
    enabled: activeReport === 'MOST_BORROWED',
  });

  const finesSummaryQuery = useQuery({
    queryKey: ['library', 'reports', 'fines-summary'],
    queryFn: getFinesSummary,
    enabled: activeReport === 'FINES_SUMMARY',
  });

  const memberHistoryQuery = useQuery({
    queryKey: ['library', 'reports', 'member-history', queriedMemberId, page],
    queryFn: () => getMemberHistory(queriedMemberId!, { page, pageSize }),
    enabled: activeReport === 'MEMBER_HISTORY' && Boolean(queriedMemberId),
  });

  function handleExportCsv() {
    if (activeReport === 'OVERDUE') {
      const items = overdueQuery.data?.items ?? [];
      const headers = ['Loan ID', 'Member ID', 'Member Type', 'Barcode', 'Title', 'Issued At', 'Due At', 'Overdue Days', 'Fine Amount'];
      const rows = items.map((i) => [
        i.loanId,
        i.memberId,
        i.memberType,
        i.barcode,
        i.title,
        i.issuedAt,
        i.dueAt,
        i.overdueDays,
        i.fineAmount,
      ]);
      exportToCsv(`library-overdue-report-p${page}`, headers, rows);
    } else if (activeReport === 'MOST_BORROWED') {
      const items = mostBorrowedQuery.data?.items ?? [];
      const headers = ['Title ID', 'Book Title', 'ISBN', 'Borrow Count'];
      const rows = items.map((i) => [i.id, i.title, i.isbn || '', i.borrowCount]);
      exportToCsv(`library-most-borrowed-titles-p${page}`, headers, rows);
    } else if (activeReport === 'FINES_SUMMARY') {
      const items = finesSummaryQuery.data ?? [];
      const headers = ['Status', 'Fine Count', 'Total Amount'];
      const rows = items.map((i) => [i.status, i.fineCount, i.totalAmount]);
      exportToCsv('library-fines-summary', headers, rows);
    } else if (activeReport === 'MEMBER_HISTORY') {
      const items = memberHistoryQuery.data?.items ?? [];
      const headers = ['Loan ID', 'Copy ID', 'Barcode', 'Title', 'Issued Date', 'Due Date', 'Returned Date', 'Renew Count', 'Status', 'Fine Amount'];
      const rows = items.map((i) => [
        i.id,
        i.copyId,
        i.barcode || '',
        i.title || '',
        i.issuedAt,
        i.dueAt,
        i.returnedAt || '',
        i.renewCount,
        i.status,
        i.fineAmount,
      ]);
      exportToCsv(`library-member-${queriedMemberId}-history`, headers, rows);
    }
  }

  const isLoading =
    (activeReport === 'OVERDUE' && overdueQuery.isLoading) ||
    (activeReport === 'MOST_BORROWED' && mostBorrowedQuery.isLoading) ||
    (activeReport === 'FINES_SUMMARY' && finesSummaryQuery.isLoading) ||
    (activeReport === 'MEMBER_HISTORY' && memberHistoryQuery.isLoading);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Library Analytics & Reports</h2>
          <p className="text-sm text-slate-500">Live operational reporting with dynamic CSV generation directly from API records.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv} disabled={isLoading}>
            <Download className="mr-1.5 size-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Report Selector Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'OVERDUE', label: 'Overdue Loans' },
          { key: 'MOST_BORROWED', label: 'Most Borrowed Titles' },
          { key: 'FINES_SUMMARY', label: 'Fines Summary' },
          { key: 'MEMBER_HISTORY', label: 'Member Loan History' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveReport(tab.key as ReportType);
              setPage(1);
            }}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              activeReport === tab.key
                ? 'bg-slate-900 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Member History Filter Bar */}
      {activeReport === 'MEMBER_HISTORY' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const id = Number(memberIdInput.trim());
            if (id > 0) setQueriedMemberId(id);
          }}
          className="flex max-w-md gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <Input
            type="number"
            value={memberIdInput}
            onChange={(e) => setMemberIdInput(e.target.value)}
            placeholder="Enter Member ID (e.g. 1)"
            required
            className="flex-1"
          />
          <Button type="submit">Load History</Button>
        </form>
      )}

      {/* Report Content Container */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {/* OVERDUE REPORT */}
        {activeReport === 'OVERDUE' && (
          <div>
            {overdueQuery.isLoading ? (
              <p className="py-12 text-center text-sm text-slate-500">Loading overdue report…</p>
            ) : overdueQuery.isError ? (
              <p className="py-12 text-center text-sm text-rose-600">{getApiErrorMessage(overdueQuery.error)}</p>
            ) : (overdueQuery.data?.items ?? []).length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">No overdue loans currently found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-700">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Loan ID</th>
                      <th className="px-4 py-3">Book Title</th>
                      <th className="px-4 py-3">Barcode</th>
                      <th className="px-4 py-3">Member ID</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3">Overdue Days</th>
                      <th className="px-4 py-3 text-right">Fine Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overdueQuery.data!.items.map((row) => (
                      <tr key={row.loanId} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3 font-mono font-medium text-slate-900">#{row.loanId}</td>
                        <td className="px-4 py-3 font-medium text-slate-800">{row.title}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">{row.barcode}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          #{row.memberId} ({row.memberType})
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{new Date(row.dueAt).toLocaleDateString()}</td>
                        <td className="px-4 py-3">
                          <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                            {row.overdueDays} days
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-rose-600 font-semibold">
                          ${Number(row.fineAmount || 0).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {!overdueQuery.isLoading && !overdueQuery.isError && (overdueQuery.data?.items ?? []).length > 0 && (
              <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
                <span>Showing {overdueQuery.data!.items.length} items on page {page}</span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="size-3.5" /> Previous
                  </Button>
                  <span>Page {page}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={overdueQuery.data!.items.length < pageSize}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MOST BORROWED REPORT */}
        {activeReport === 'MOST_BORROWED' && (
          <div>
            {mostBorrowedQuery.isLoading ? (
              <p className="py-12 text-center text-sm text-slate-500">Loading most borrowed titles…</p>
            ) : mostBorrowedQuery.isError ? (
              <p className="py-12 text-center text-sm text-rose-600">{getApiErrorMessage(mostBorrowedQuery.error)}</p>
            ) : (mostBorrowedQuery.data?.items ?? []).length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">No borrowing frequency data recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-700">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Rank</th>
                      <th className="px-4 py-3">Title ID</th>
                      <th className="px-4 py-3">Book Title</th>
                      <th className="px-4 py-3">ISBN</th>
                      <th className="px-4 py-3 text-right">Borrow Count</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {mostBorrowedQuery.data!.items.map((row, idx) => (
                      <tr key={row.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3 font-bold text-slate-500">{(page - 1) * pageSize + idx + 1}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">#{row.id}</td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{row.title}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">{row.isbn || '—'}</td>
                        <td className="px-4 py-3 text-right">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                            {row.borrowCount} loans
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!mostBorrowedQuery.isLoading && !mostBorrowedQuery.isError && (mostBorrowedQuery.data?.items ?? []).length > 0 && (
              <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
                <span>Showing {mostBorrowedQuery.data!.items.length} titles on page {page}</span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="size-3.5" /> Previous
                  </Button>
                  <span>Page {page}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={mostBorrowedQuery.data!.items.length < pageSize}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* FINES SUMMARY */}
        {activeReport === 'FINES_SUMMARY' && (
          <div>
            {finesSummaryQuery.isLoading ? (
              <p className="py-12 text-center text-sm text-slate-500">Loading fines summary…</p>
            ) : finesSummaryQuery.isError ? (
              <p className="py-12 text-center text-sm text-rose-600">{getApiErrorMessage(finesSummaryQuery.error)}</p>
            ) : (finesSummaryQuery.data ?? []).length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">No fine ledgers on record.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-700">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Fine Status</th>
                      <th className="px-4 py-3">Total Records</th>
                      <th className="px-4 py-3 text-right">Total Accrued Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {finesSummaryQuery.data!.map((row) => (
                      <tr key={row.status} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3 font-semibold text-slate-800">{row.status}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{row.fineCount} records</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                          ${Number(row.totalAmount || 0).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* MEMBER LOAN HISTORY */}
        {activeReport === 'MEMBER_HISTORY' && (
          <div>
            {!queriedMemberId ? (
              <p className="py-12 text-center text-sm text-slate-400">
                Enter a Member ID above and click "Load History" to generate the member history report.
              </p>
            ) : memberHistoryQuery.isLoading ? (
              <p className="py-12 text-center text-sm text-slate-500">Loading member history…</p>
            ) : memberHistoryQuery.isError ? (
              <p className="py-12 text-center text-sm text-rose-600">{getApiErrorMessage(memberHistoryQuery.error)}</p>
            ) : (memberHistoryQuery.data?.items ?? []).length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">No loan records found for Member #{queriedMemberId}.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-700">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Loan ID</th>
                      <th className="px-4 py-3">Book Title</th>
                      <th className="px-4 py-3">Barcode</th>
                      <th className="px-4 py-3">Issued Date</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3">Returned Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Fine</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {memberHistoryQuery.data!.items.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3 font-mono font-medium text-slate-900">#{row.id}</td>
                        <td className="px-4 py-3 font-semibold text-slate-800">{row.title}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">{row.barcode}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{new Date(row.issuedAt).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{new Date(row.dueAt).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {row.returnedAt ? new Date(row.returnedAt).toLocaleDateString() : 'Active'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                            row.status === 'ACTIVE' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {row.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs">
                          {Number(row.fineAmount || 0) > 0 ? (
                            <span className="font-bold text-rose-600">${Number(row.fineAmount).toFixed(2)}</span>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
