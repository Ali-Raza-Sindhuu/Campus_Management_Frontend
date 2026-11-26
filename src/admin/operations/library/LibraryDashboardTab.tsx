import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, BookOpen, Clock, DollarSign, Library, RefreshCw, TrendingUp, Users } from 'lucide-react';
import { getFinesSummary, getMostBorrowedReport, getOverdueReport } from '@/services/libraryService';
import { Button } from '@/components/ui/button';

interface LibraryDashboardTabProps {
  onNavigate: (module: string) => void;
}

export function LibraryDashboardTab({ onNavigate }: LibraryDashboardTabProps) {
  const finesSummaryQuery = useQuery({
    queryKey: ['library', 'reports', 'fines-summary'],
    queryFn: getFinesSummary,
  });

  const overdueQuery = useQuery({
    queryKey: ['library', 'reports', 'overdue', 1],
    queryFn: () => getOverdueReport({ page: 1, pageSize: 10 }),
  });

  const mostBorrowedQuery = useQuery({
    queryKey: ['library', 'reports', 'most-borrowed', 1],
    queryFn: () => getMostBorrowedReport({ page: 1, pageSize: 5 }),
  });

  const finesData = finesSummaryQuery.data ?? [];
  const unpaidFines = finesData.filter((item) => item.status === 'UNPAID' || item.status === 'POSTED');
  const totalUnpaidAmount = unpaidFines.reduce((acc, curr) => acc + Number(curr.totalAmount || 0), 0);
  const totalUnpaidCount = unpaidFines.reduce((acc, curr) => acc + Number(curr.fineCount || 0), 0);

  const overdueItems = overdueQuery.data?.items ?? [];
  const mostBorrowedItems = mostBorrowedQuery.data?.items ?? [];

  const isLoading = finesSummaryQuery.isLoading || overdueQuery.isLoading || mostBorrowedQuery.isLoading;
  const hasError = finesSummaryQuery.isError || overdueQuery.isError || mostBorrowedQuery.isError;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Library Overview</h2>
          <p className="text-sm text-slate-500">Live circulation, overdue loans, and fines metrics derived directly from report endpoints.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void finesSummaryQuery.refetch();
            void overdueQuery.refetch();
            void mostBorrowedQuery.refetch();
          }}
          disabled={isLoading}
        >
          <RefreshCw className={`mr-1.5 size-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh Metrics
        </Button>
      </div>

      {hasError && (
        <div role="alert" className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="size-5 shrink-0 text-rose-600" />
          <span>Some library metrics could not be loaded from the backend API. Please check network connectivity and backend service status.</span>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Overdue Loans</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Clock className="size-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {overdueQuery.isLoading ? '—' : overdueItems.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {overdueItems.length === 1 ? '1 active overdue loan in page' : `${overdueItems.length} overdue loans listed`}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Outstanding Fines</span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <DollarSign className="size-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {finesSummaryQuery.isLoading ? '—' : `$${totalUnpaidAmount.toFixed(2)}`}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totalUnpaidCount} unpaid/posted fine record{totalUnpaidCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Fine Categories</span>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <TrendingUp className="size-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {finesSummaryQuery.isLoading ? '—' : finesData.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Ledger status groupings tracked</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Top Borrowed Books</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <BookOpen className="size-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {mostBorrowedQuery.isLoading ? '—' : mostBorrowedItems.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Titles ranked by loan frequency</p>
        </div>
      </div>

      {/* Quick Action Navigation Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('circulation')}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-slate-300 hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
              <Library className="size-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Circulation Desk</h3>
              <p className="text-xs text-slate-500">Scan barcodes to issue, return, or renew loans</p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1 text-xs font-medium text-blue-600">
            Open Desk <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('catalogue')}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-slate-300 hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600 transition-colors group-hover:bg-purple-600 group-hover:text-white">
              <BookOpen className="size-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Title Catalogue & Copies</h3>
              <p className="text-xs text-slate-500">Manage titles, authors, and individual copy barcodes</p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1 text-xs font-medium text-purple-600">
            Browse Catalogue <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('members')}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all hover:border-slate-300 hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-teal-50 p-2.5 text-teal-600 transition-colors group-hover:bg-teal-600 group-hover:text-white">
              <Users className="size-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Members & Clearance</h3>
              <p className="text-xs text-slate-500">Enroll students/staff and verify graduation clearance</p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1 text-xs font-medium text-teal-600">
            Manage Members <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </button>
      </div>

      {/* Side-by-side Tables: Overdue Preview and Most Borrowed Preview */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Overdue loans preview */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-amber-600" />
              <h3 className="font-semibold text-slate-900">Overdue Loans</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              View Full Report
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {overdueQuery.isLoading ? (
              <p className="py-6 text-center text-sm text-slate-400">Loading overdue report…</p>
            ) : overdueItems.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No overdue loans found. All loans are within term.</p>
            ) : (
              overdueItems.slice(0, 5).map((loan) => (
                <div key={loan.loanId} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-800">{loan.title}</p>
                    <p className="text-slate-500">Barcode: <span className="font-mono text-slate-700">{loan.barcode}</span> · Member #{loan.memberId} ({loan.memberType})</p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                      {loan.overdueDays}d overdue
                    </span>
                    <p className="mt-0.5 font-mono text-rose-600">${Number(loan.fineAmount || 0).toFixed(2)} fine</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Most borrowed titles preview */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="size-4 text-emerald-600" />
              <h3 className="font-semibold text-slate-900">Most Borrowed Titles</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              View Full Report
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {mostBorrowedQuery.isLoading ? (
              <p className="py-6 text-center text-sm text-slate-400">Loading popular titles…</p>
            ) : mostBorrowedItems.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No borrowing records accumulated yet.</p>
            ) : (
              mostBorrowedItems.slice(0, 5).map((title, index) => (
                <div key={title.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="flex size-6 items-center justify-center rounded-full bg-slate-200 font-mono text-xs font-bold text-slate-700">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-800">{title.title}</p>
                      {title.isbn && <p className="font-mono text-slate-400">ISBN: {title.isbn}</p>}
                    </div>
                  </div>
                  <div className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    {title.borrowCount} loan{title.borrowCount === 1 ? '' : 's'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
