import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle,
  Coins,
  Hourglass,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { runAccrueFinesJob, runExpireHoldsJob } from '@/services/libraryService';
import type { LibraryJobResult } from '@/types/library';
import { Button } from '@/components/ui/button';
import { getApiErrorMessage } from '@/services/apiErrors';

export function LibraryJobsTab() {
  const queryClient = useQueryClient();

  const [confirmJob, setConfirmJob] = useState<'ACCRUE' | 'EXPIRE' | null>(null);
  const [lastResult, setLastResult] = useState<{
    job: 'ACCRUE' | 'EXPIRE';
    success: boolean;
    message: string;
    data: LibraryJobResult;
  } | null>(null);
  const [jobError, setJobError] = useState('');

  const accrueMutation = useMutation({
    mutationFn: runAccrueFinesJob,
    onSuccess: (res) => {
      setLastResult({
        job: 'ACCRUE',
        success: res.success,
        message: res.message,
        data: res.data,
      });
      setJobError('');
      setConfirmJob(null);
      void queryClient.invalidateQueries({ queryKey: ['library'] });
    },
    onError: (err: unknown) => {
      setJobError(getApiErrorMessage(err, 'Failed to run daily fine accrual job.'));
      setConfirmJob(null);
    },
  });

  const expireMutation = useMutation({
    mutationFn: runExpireHoldsJob,
    onSuccess: (res) => {
      setLastResult({
        job: 'EXPIRE',
        success: res.success,
        message: res.message,
        data: res.data,
      });
      setJobError('');
      setConfirmJob(null);
      void queryClient.invalidateQueries({ queryKey: ['library'] });
    },
    onError: (err: unknown) => {
      setJobError(getApiErrorMessage(err, 'Failed to run hold expiration job.'));
      setConfirmJob(null);
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">Library Automated Maintenance Jobs</h2>
        <p className="text-sm text-slate-500">
          Trigger batch reconciliation jobs for overdue fine accrual and hold queue expirations with optimistic lock protection.
        </p>
      </div>

      {/* Error alert */}
      {jobError && (
        <div role="alert" className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
          <AlertCircle className="size-5 shrink-0 text-rose-600" />
          <span>{jobError}</span>
        </div>
      )}

      {/* Result Banner */}
      {lastResult && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-xs">
          <div className="flex items-center gap-2 text-emerald-800">
            <CheckCircle className="size-5 text-emerald-600" />
            <h3 className="font-bold">{lastResult.message}</h3>
          </div>
          <div className="mt-3 grid gap-3 rounded-xl bg-white p-4 text-xs sm:grid-cols-3">
            <div>
              <span className="text-slate-400 font-semibold uppercase text-[10px]">Lock Claim Status</span>
              <p className="mt-0.5 font-bold text-slate-800">
                {lastResult.data.claimed ? 'Claimed and Executed' : 'Already Processed for Current Period'}
              </p>
            </div>
            {lastResult.job === 'ACCRUE' && (
              <div>
                <span className="text-slate-400 font-semibold uppercase text-[10px]">Total Accrued Amount</span>
                <p className="mt-0.5 font-mono text-base font-bold text-rose-600">
                  ${Number(lastResult.data.accrued || 0).toFixed(2)}
                </p>
              </div>
            )}
            {lastResult.job === 'EXPIRE' && (
              <div>
                <span className="text-slate-400 font-semibold uppercase text-[10px]">Expired Holds Released</span>
                <p className="mt-0.5 font-mono text-base font-bold text-purple-600">
                  {lastResult.data.expired || 0} hold reservation(s)
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Job Cards */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Accrue Fines Job */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                <Coins className="size-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Accrue Daily Overdue Fines</h3>
                <p className="text-xs text-slate-500">POST /api/v1/admin/library/jobs/accrue-fines</p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate-600">
              Scans all active library loans past their due date, checks configured daily fine rates and fine caps for the borrower's member type, and increments fine balances for the current date. Claimed once per calendar day.
            </p>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <Button
              onClick={() => setConfirmJob('ACCRUE')}
              disabled={accrueMutation.isPending || expireMutation.isPending}
              className="w-full gap-2 bg-amber-600 hover:bg-amber-700 text-white"
            >
              <Play className="size-4" />
              {accrueMutation.isPending ? 'Running Accrual Job…' : 'Execute Daily Fine Accrual'}
            </Button>
          </div>
        </div>

        {/* Expire Holds Job */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                <Hourglass className="size-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Expire Overdue Reservation Holds</h3>
                <p className="text-xs text-slate-500">POST /api/v1/admin/library/jobs/expire-holds</p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate-600">
              Scans reserved copies whose 48-hour pickup window has lapsed, marks the hold as EXPIRED, and either allocates the copy to the next patron in queue or returns the copy to AVAILABLE inventory status.
            </p>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <Button
              onClick={() => setConfirmJob('EXPIRE')}
              disabled={accrueMutation.isPending || expireMutation.isPending}
              className="w-full gap-2 bg-purple-600 hover:bg-purple-700 text-white"
            >
              <Play className="size-4" />
              {expireMutation.isPending ? 'Running Expiry Job…' : 'Execute Hold Expiration'}
            </Button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">
              Confirm Maintenance Job Execution
            </h3>
            <p className="mt-2 text-xs text-slate-600">
              {confirmJob === 'ACCRUE'
                ? 'Are you sure you want to run the Daily Overdue Fine Accrual job? This will post daily fine adjustments to all overdue active loans.'
                : 'Are you sure you want to run the Hold Expiration job? This will cancel holds older than 48 hours and promote the next reservation in queue.'}
            </p>

            <div className="mt-6 flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmJob(null)}
                disabled={accrueMutation.isPending || expireMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  if (confirmJob === 'ACCRUE') {
                    accrueMutation.mutate();
                  } else {
                    expireMutation.mutate();
                  }
                }}
                disabled={accrueMutation.isPending || expireMutation.isPending}
                className={confirmJob === 'ACCRUE' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-purple-600 hover:bg-purple-700'}
              >
                {accrueMutation.isPending || expireMutation.isPending ? 'Processing…' : 'Yes, Run Job Now'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
