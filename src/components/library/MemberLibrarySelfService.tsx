import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  Library,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  cancelStaffReservation,
  cancelStudentReservation,
  getStaffCatalogue,
  getStaffFines,
  getStaffLoans,
  getStaffReservations,
  getStudentCatalogue,
  getStudentFines,
  getStudentLoans,
  getStudentReservations,
  renewStaffLoan,
  renewStudentLoan,
  reserveStaffTitle,
  reserveStudentTitle,
} from '@/services/libraryService';
import type {
  LibraryFine,
  LibraryLoan,
  LibraryReservation,
  LibraryTitle,
} from '@/types/library';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/services/apiErrors';

interface MemberLibrarySelfServiceProps {
  portalType: 'student' | 'staff';
}

const pageSize = 12;

export function MemberLibrarySelfService({ portalType }: MemberLibrarySelfServiceProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'catalogue' | 'loans' | 'reservations' | 'fines'>('catalogue');

  // Search & Catalogue state
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  // User feedback states
  const [actionSuccess, setActionSuccess] = useState('');
  const [refusalError, setRefusalError] = useState('');

  // Service Dispatchers based on portalType
  const fetchCatalogue = portalType === 'student' ? getStudentCatalogue : getStaffCatalogue;
  const fetchLoans = portalType === 'student' ? getStudentLoans : getStaffLoans;
  const fetchReservations = portalType === 'student' ? getStudentReservations : getStaffReservations;
  const fetchFines = portalType === 'student' ? getStudentFines : getStaffFines;

  const reserveTitleApi = portalType === 'student' ? reserveStudentTitle : reserveStaffTitle;
  const renewLoanApi = portalType === 'student' ? renewStudentLoan : renewStaffLoan;
  const cancelReservationApi = portalType === 'student' ? cancelStudentReservation : cancelStaffReservation;

  // Queries
  const catalogueQuery = useQuery({
    queryKey: ['library', portalType, 'catalogue', { page, search }],
    queryFn: () => fetchCatalogue({ page, pageSize, search: search.trim() || undefined }),
    enabled: activeTab === 'catalogue',
  });

  const loansQuery = useQuery({
    queryKey: ['library', portalType, 'loans'],
    queryFn: fetchLoans,
    enabled: activeTab === 'loans',
  });

  const reservationsQuery = useQuery({
    queryKey: ['library', portalType, 'reservations'],
    queryFn: fetchReservations,
    enabled: activeTab === 'reservations',
  });

  const finesQuery = useQuery({
    queryKey: ['library', portalType, 'fines'],
    queryFn: fetchFines,
    enabled: activeTab === 'fines',
  });

  // Mutations
  const reserveMutation = useMutation({
    mutationFn: (titleId: number) => reserveTitleApi(titleId),
    onSuccess: (res) => {
      setActionSuccess(`Reservation queued successfully (Position #${res.queuePosition}). You will be notified when a copy is available.`);
      setRefusalError('');
      void queryClient.invalidateQueries({ queryKey: ['library', portalType] });
    },
    onError: (err: unknown) => {
      setActionSuccess('');
      setRefusalError(getApiErrorMessage(err, 'Reservation refused by library rules.'));
    },
  });

  const renewMutation = useMutation({
    mutationFn: (loanId: number) => renewLoanApi(loanId),
    onSuccess: (res) => {
      setActionSuccess(`Loan renewed successfully! New due date: ${new Date(res.dueAt).toLocaleDateString()}.`);
      setRefusalError('');
      void queryClient.invalidateQueries({ queryKey: ['library', portalType] });
    },
    onError: (err: unknown) => {
      setActionSuccess('');
      setRefusalError(getApiErrorMessage(err, 'Renewal refused by library rules.'));
    },
  });

  const cancelReservationMutation = useMutation({
    mutationFn: (reservationId: number) => cancelReservationApi(reservationId),
    onSuccess: () => {
      setActionSuccess('Reservation cancelled successfully.');
      setRefusalError('');
      void queryClient.invalidateQueries({ queryKey: ['library', portalType] });
    },
    onError: (err: unknown) => {
      setActionSuccess('');
      setRefusalError(getApiErrorMessage(err, 'Could not cancel reservation.'));
    },
  });

  const titles = catalogueQuery.data?.items ?? [];
  const loans = loansQuery.data ?? [];
  const reservations = reservationsQuery.data ?? [];
  const fines = finesQuery.data ?? [];

  const unpaidFinesTotal = fines
    .filter((f) => f.status === 'UNPAID' || f.status === 'POSTED')
    .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-3 text-white shadow-xs">
              <Library className="size-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                {portalType === 'student' ? 'Student Library Portal' : 'Faculty & Staff Library Portal'}
              </h2>
              <p className="text-xs text-slate-500">
                Search catalogue with live copy availability, renew active loans, reserve held titles, and review fines.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setActionSuccess('');
              setRefusalError('');
              void queryClient.invalidateQueries({ queryKey: ['library', portalType] });
            }}
          >
            <RefreshCw className="mr-1.5 size-4" />
            Refresh
          </Button>
        </div>

        {/* Global Feedback Banners */}
        {actionSuccess && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
            <CheckCircle className="size-4 shrink-0 text-emerald-600" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {refusalError && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
            <div>
              <span className="font-bold">Transaction Refused: </span>
              <span>{refusalError}</span>
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => {
            setActiveTab('catalogue');
            setActionSuccess('');
            setRefusalError('');
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === 'catalogue'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Search className="size-4" />
          Catalogue Search
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('loans');
            setActionSuccess('');
            setRefusalError('');
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === 'loans'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="size-4" />
          My Loans ({loans.length})
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('reservations');
            setActionSuccess('');
            setRefusalError('');
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === 'reservations'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Bookmark className="size-4" />
          Reservations ({reservations.length})
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('fines');
            setActionSuccess('');
            setRefusalError('');
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === 'fines'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <DollarSign className="size-4" />
          My Fines {unpaidFinesTotal > 0 && `($${unpaidFinesTotal.toFixed(2)})`}
        </button>
      </div>

      {/* TAB 1: CATALOGUE SEARCH */}
      {activeTab === 'catalogue' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="relative max-w-lg">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search titles, authors, keywords..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            {catalogueQuery.isLoading ? (
              <p className="py-12 text-center text-sm text-slate-500">Searching catalogue…</p>
            ) : catalogueQuery.isError ? (
              <div role="alert" className="p-8 text-center text-rose-600">
                <p className="text-sm font-semibold">Failed to search library catalogue.</p>
                <p className="mt-1 text-xs text-slate-500">{getApiErrorMessage(catalogueQuery.error)}</p>
              </div>
            ) : titles.length === 0 ? (
              <div className="py-16 text-center">
                <BookOpen className="mx-auto size-10 text-slate-300" />
                <h3 className="mt-3 text-sm font-semibold text-slate-700">No Titles Found</h3>
                <p className="mt-1 text-xs text-slate-500">
                  {search ? 'No titles matched your query.' : 'No catalogue titles are currently listed.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {titles.map((title) => (
                  <div key={title.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center hover:bg-slate-50/50">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900">{title.title}</h3>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          (title.availabilityCount ?? 0) > 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          {(title.availabilityCount ?? 0) > 0
                            ? `${title.availabilityCount} available`
                            : 'All copies checked out'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{title.authors.join(', ')}</p>
                      <p className="text-xs text-slate-400">
                        Category: {title.category || 'General'} · ISBN: {title.isbn || '—'}
                      </p>
                      {title.description && (
                        <p className="line-clamp-2 text-xs text-slate-500">{title.description}</p>
                      )}
                    </div>

                    <div className="shrink-0">
                      <Button
                        size="sm"
                        onClick={() => reserveMutation.mutate(title.id)}
                        disabled={reserveMutation.isPending}
                        className="w-full sm:w-auto"
                      >
                        <Bookmark className="mr-1.5 size-4" />
                        {reserveMutation.isPending ? 'Reserving…' : 'Reserve Title'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {!catalogueQuery.isLoading && !catalogueQuery.isError && titles.length > 0 && (
              <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
                <span>Showing {titles.length} title{titles.length === 1 ? '' : 's'} on page {page}</span>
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
                    disabled={titles.length < pageSize}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MY LOANS */}
      {activeTab === 'loans' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {loansQuery.isLoading ? (
            <p className="py-12 text-center text-sm text-slate-500">Loading your loans…</p>
          ) : loansQuery.isError ? (
            <div role="alert" className="p-8 text-center text-rose-600">
              <p className="text-sm font-semibold">Failed to load active loans.</p>
              <p className="mt-1 text-xs text-slate-500">{getApiErrorMessage(loansQuery.error)}</p>
            </div>
          ) : loans.length === 0 ? (
            <div className="py-16 text-center">
              <BookOpen className="mx-auto size-10 text-slate-300" />
              <h3 className="mt-3 text-sm font-semibold text-slate-700">No Active Loans</h3>
              <p className="mt-1 text-xs text-slate-500">You currently do not have any borrowed books.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Book Title</th>
                    <th className="px-4 py-3">Barcode</th>
                    <th className="px-4 py-3">Issued Date</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Renewals</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loans.map((loan) => (
                    <tr key={loan.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3.5 font-semibold text-slate-900">{loan.title}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600">{loan.barcode}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{new Date(loan.issuedAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-800">
                        {new Date(loan.dueAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{loan.renewCount} renewals</td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                          loan.status === 'ACTIVE' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {loan.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {loan.status === 'ACTIVE' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => renewMutation.mutate(loan.id)}
                            disabled={renewMutation.isPending}
                            className="gap-1 text-xs"
                          >
                            <RotateCcw className="size-3.5" /> Renew
                          </Button>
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

      {/* TAB 3: RESERVATIONS */}
      {activeTab === 'reservations' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {reservationsQuery.isLoading ? (
            <p className="py-12 text-center text-sm text-slate-500">Loading your reservations…</p>
          ) : reservationsQuery.isError ? (
            <div role="alert" className="p-8 text-center text-rose-600">
              <p className="text-sm font-semibold">Failed to load reservations.</p>
              <p className="mt-1 text-xs text-slate-500">{getApiErrorMessage(reservationsQuery.error)}</p>
            </div>
          ) : reservations.length === 0 ? (
            <div className="py-16 text-center">
              <Bookmark className="mx-auto size-10 text-slate-300" />
              <h3 className="mt-3 text-sm font-semibold text-slate-700">No Reservations</h3>
              <p className="mt-1 text-xs text-slate-500">You have no pending book holds or queue reservations.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {reservations.map((res) => (
                <div key={res.id} className="flex items-center justify-between p-4 hover:bg-slate-50/50">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{res.title}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        res.status === 'HOLD'
                          ? 'bg-purple-100 text-purple-800'
                          : res.status === 'QUEUED'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {res.status === 'HOLD' ? 'READY FOR PICKUP' : res.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Queue Position: #{res.queuePosition} · Reserved on {new Date(res.createdAt).toLocaleDateString()}
                      {res.expiresAt && ` · Pickup expires: ${new Date(res.expiresAt).toLocaleDateString()}`}
                    </p>
                  </div>

                  {(res.status === 'QUEUED' || res.status === 'HOLD') && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (window.confirm('Cancel this reservation?')) {
                          cancelReservationMutation.mutate(res.id);
                        }
                      }}
                      disabled={cancelReservationMutation.isPending}
                      className="text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="mr-1 size-3.5" /> Cancel
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: FINES */}
      {activeTab === 'fines' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {finesQuery.isLoading ? (
            <p className="py-12 text-center text-sm text-slate-500">Loading fine statements…</p>
          ) : finesQuery.isError ? (
            <div role="alert" className="p-8 text-center text-rose-600">
              <p className="text-sm font-semibold">Failed to load fines.</p>
              <p className="mt-1 text-xs text-slate-500">{getApiErrorMessage(finesQuery.error)}</p>
            </div>
          ) : fines.length === 0 ? (
            <div className="py-16 text-center">
              <CheckCircle className="mx-auto size-10 text-emerald-400" />
              <h3 className="mt-3 text-sm font-semibold text-slate-700">No Fines on Record</h3>
              <p className="mt-1 text-xs text-slate-500">Your library account is in good standing with zero overdue penalties.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {fines.map((fine) => (
                <div key={fine.id} className="flex items-center justify-between p-4 hover:bg-slate-50/50">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{fine.title}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        fine.status === 'UNPAID' || fine.status === 'POSTED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {fine.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Reason: {fine.reason} · Barcode: {fine.barcode}
                      {fine.accrualDate && ` · Accrual Date: ${fine.accrualDate}`}
                    </p>
                  </div>
                  <span className="font-mono text-base font-bold text-rose-600">
                    ${Number(fine.amount || 0).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
