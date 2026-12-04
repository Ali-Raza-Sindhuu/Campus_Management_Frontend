import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Bookmark,
  CheckCircle,
  Clock,
  Info,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { getLibraryCopies, runExpireHoldsJob } from '@/services/libraryService';
import { Button } from '@/components/ui/button';
import { getApiErrorMessage } from '@/services/apiErrors';
import { notifications } from '@/shared/ui/notifications';

export function LibraryReservationsTab() {
  const queryClient = useQueryClient();

  const reservedCopiesQuery = useQuery({
    queryKey: ['library', 'copies', 'reserved'],
    queryFn: () => getLibraryCopies({ status: 'RESERVED', pageSize: 100 }),
  });

  const expireHoldsMutation = useMutation({
    mutationFn: runExpireHoldsJob,
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['library'] });
      notifications.success('Reservation holds expired', res.message || `Expired ${res.data.expired || 0} reservation hold(s).`);
    },
    onError: (err: unknown) => {
      notifications.error('Could not expire reservation holds', getApiErrorMessage(err, 'Failed to run hold expiry job.'));
    },
  });

  const reservedCopies = reservedCopiesQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Reservations & Active Holds</h2>
          <p className="text-sm text-slate-500">Monitor titles currently held for member reservations and manage hold expirations.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void reservedCopiesQuery.refetch()}
            disabled={reservedCopiesQuery.isLoading}
          >
            <RefreshCw className={`mr-1.5 size-4 ${reservedCopiesQuery.isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => {
              if (window.confirm('Run the hold expiration job now to release expired holds back to the queue or shelves?')) {
                expireHoldsMutation.mutate();
              }
            }}
            disabled={expireHoldsMutation.isPending}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <Clock className="mr-1.5 size-4" />
            {expireHoldsMutation.isPending ? 'Expiring…' : 'Run Expire Holds Job'}
          </Button>
        </div>
      </div>

      {/* Backend contract note banner */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-800">
        <Info className="mt-0.5 size-4 shrink-0 text-blue-600" />
        <div>
          <span className="font-semibold">Backend Endpoint Contract Notice:</span> The backend does not expose a global admin reservation queue endpoint (<code className="font-mono text-blue-900 font-semibold">GET /api/v1/admin/library/reservations</code>). Self-service reservation queues are available in the student/staff portals, and currently held reserved copies are monitored below via <code className="font-mono text-blue-900 font-semibold">GET /api/v1/admin/library/copies?status=RESERVED</code>.
        </div>
      </div>

      {/* Reserved Copies Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <h3 className="font-semibold text-slate-800 text-sm">Copies Held for Member Pickup</h3>
        </div>

        {reservedCopiesQuery.isLoading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading reserved copies…</p>
        ) : reservedCopiesQuery.isError ? (
          <div role="alert" className="p-8 text-center text-rose-600">
            <p className="text-sm font-semibold">Failed to load reserved copies.</p>
            <p className="mt-1 text-xs text-slate-500">{getApiErrorMessage(reservedCopiesQuery.error)}</p>
          </div>
        ) : reservedCopies.length === 0 ? (
          <div className="py-16 text-center">
            <Bookmark className="mx-auto size-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-700">No Reserved Copies on Hold</h3>
            <p className="mt-1 text-xs text-slate-500">
              When a returned copy fulfills a member's queue reservation, it is placed on HOLD status here for 48 hours.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Barcode</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Shelf Location</th>
                  <th className="px-4 py-3">Hold Details</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reservedCopies.map((copy) => (
                  <tr key={copy.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3.5 font-mono font-medium text-slate-900">{copy.barcode}</td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">{copy.title}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{copy.shelfLocation || 'Unassigned'}</td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-purple-700">
                        Hold Reservation #{copy.heldForReservationId}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-block rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-800">
                        RESERVED (HOLD)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
