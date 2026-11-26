import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Clock,
  DollarSign,
  Info,
  Receipt,
  RefreshCw,
  Search,
  User,
} from 'lucide-react';
import {
  getFinesSummary,
  getMemberHistory,
  getOverdueReport,
} from '@/services/libraryService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/services/apiErrors';

export function LibraryFinesTab() {
  const [memberIdInput, setMemberIdInput] = useState('');
  const [queriedMemberId, setQueriedMemberId] = useState<number | null>(null);

  const finesSummaryQuery = useQuery({
    queryKey: ['library', 'reports', 'fines-summary'],
    queryFn: getFinesSummary,
  });

  const overdueQuery = useQuery({
    queryKey: ['library', 'reports', 'overdue', 'fines'],
    queryFn: () => getOverdueReport({ page: 1, pageSize: 20 }),
  });

  const memberHistoryQuery = useQuery({
    queryKey: ['library', 'member-history', queriedMemberId],
    queryFn: () => getMemberHistory(queriedMemberId!, { page: 1, pageSize: 50 }),
    enabled: Boolean(queriedMemberId),
  });

  const summary = finesSummaryQuery.data ?? [];
  const overdueLoans = overdueQuery.data?.items ?? [];
  const memberLoans = memberHistoryQuery.data?.items ?? [];

  function handleSearchMember(e: React.FormEvent) {
    e.preventDefault();
    const id = Number(memberIdInput.trim());
    if (id > 0) {
      setQueriedMemberId(id);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Library Fines & Overdues</h2>
          <p className="text-sm text-slate-500">Summary of accrued overdue penalties, active overdue fines, and member fine histories.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void finesSummaryQuery.refetch();
            void overdueQuery.refetch();
            if (queriedMemberId) void memberHistoryQuery.refetch();
          }}
        >
          <RefreshCw className="mr-1.5 size-4" />
          Refresh
        </Button>
      </div>

      {/* Contract note */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-800">
        <Info className="mt-0.5 size-4 shrink-0 text-blue-600" />
        <div>
          <span className="font-semibold">Backend Endpoint Contract Notice:</span> The backend exposes fines through <code className="font-mono text-blue-900 font-semibold">GET /api/v1/admin/library/reports/fines-summary</code> and <code className="font-mono text-blue-900 font-semibold">GET /api/v1/admin/library/reports/overdue</code>. A flat admin fine transaction list (<code className="font-mono text-blue-900 font-semibold">GET /api/v1/admin/library/fines</code>) is not provided by the backend route table; member-specific fine records can be reviewed using the Member History lookup below.
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {summary.map((item) => (
          <div key={item.status} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {item.status} FINES
              </span>
              <div className={`rounded-lg p-2 ${
                item.status === 'UNPAID' ? 'bg-rose-50 text-rose-600' : item.status === 'POSTED' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
              }`}>
                <DollarSign className="size-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">${Number(item.totalAmount || 0).toFixed(2)}</p>
            <p className="mt-1 text-xs text-slate-500">{item.fineCount} total record{item.fineCount === 1 ? '' : 's'}</p>
          </div>
        ))}
        {summary.length === 0 && !finesSummaryQuery.isLoading && (
          <div className="col-span-3 rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            No fine accruals recorded in the system yet.
          </div>
        )}
      </div>

      {/* Two Column Section: Overdue Loans with Fines & Member Lookup */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Overdue Loans with Accrued Fines */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <Clock className="size-4 text-amber-600" />
            <h3 className="font-semibold text-slate-900">Overdue Loans with Accruing Fines</h3>
          </div>

          <div className="mt-4 space-y-3">
            {overdueQuery.isLoading ? (
              <p className="py-8 text-center text-sm text-slate-500">Loading overdue loans…</p>
            ) : overdueLoans.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No overdue loans currently have fines.</p>
            ) : (
              overdueLoans.map((loan) => (
                <div key={loan.loanId} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-800">{loan.title}</p>
                    <p className="text-slate-500">Barcode: <span className="font-mono text-slate-700">{loan.barcode}</span> · Member #{loan.memberId}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs font-bold text-rose-600">${Number(loan.fineAmount || 0).toFixed(2)}</p>
                    <span className="text-[11px] text-amber-700 font-medium">{loan.overdueDays} days late</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Member Fine Lookup */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <User className="size-4 text-blue-600" />
            <h3 className="font-semibold text-slate-900">Member History & Fines Lookup</h3>
          </div>

          <form onSubmit={handleSearchMember} className="mt-4 flex gap-2">
            <Input
              type="number"
              value={memberIdInput}
              onChange={(e) => setMemberIdInput(e.target.value)}
              placeholder="Enter Member ID"
              className="flex-1"
            />
            <Button type="submit">Search</Button>
          </form>

          <div className="mt-4">
            {!queriedMemberId ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Enter a member ID above to view loan history and fine records.
              </p>
            ) : memberHistoryQuery.isLoading ? (
              <p className="py-8 text-center text-xs text-slate-500">Loading member records…</p>
            ) : memberHistoryQuery.isError ? (
              <p className="py-8 text-center text-xs text-rose-600">{getApiErrorMessage(memberHistoryQuery.error)}</p>
            ) : memberLoans.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">No loan records found for Member #{queriedMemberId}.</p>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">Member #{queriedMemberId} Loans & Fines:</p>
                {memberLoans.map((l) => (
                  <div key={l.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2.5 text-xs">
                    <div>
                      <p className="font-medium text-slate-800">{l.title}</p>
                      <p className="text-slate-400 font-mono">Loan #{l.id} · Barcode: {l.barcode}</p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        l.status === 'ACTIVE' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {l.status}
                      </span>
                      <p className="mt-0.5 font-mono text-rose-600">Fine: ${Number(l.fineAmount || 0).toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
