import { useState, useRef, type FormEvent, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Barcode,
  Calendar,
  CheckCircle,
  Clock,
  DollarSign,
  Library,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  issueLibraryCopy,
  renewLibraryLoan,
  returnLibraryLoan,
} from '@/services/libraryService';
import type { LibraryLoan } from '@/types/library';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/services/apiErrors';

type CirculationAction = 'ISSUE' | 'RETURN' | 'RENEW';

export function LibraryCirculationTab() {
  const queryClient = useQueryClient();
  const [activeAction, setActiveAction] = useState<CirculationAction>('ISSUE');

  // Input states
  const [barcode, setBarcode] = useState('');
  const [memberId, setMemberId] = useState('');
  const [loanId, setLoanId] = useState('');

  // Result & Feedback states
  const [lastResult, setLastResult] = useState<{
    action: CirculationAction;
    loan: LibraryLoan;
    message: string;
  } | null>(null);
  const [refusalMessage, setRefusalMessage] = useState<string>('');

  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const loanInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (activeAction === 'ISSUE') {
      barcodeInputRef.current?.focus();
    } else {
      loanInputRef.current?.focus();
    }
  }, [activeAction]);

  // Mutations
  const issueMutation = useMutation({
    mutationFn: () => issueLibraryCopy(barcode.trim(), Number(memberId.trim())),
    onSuccess: (loan) => {
      setLastResult({
        action: 'ISSUE',
        loan,
        message: `Copy barcode "${barcode}" successfully issued to member #${memberId}.`,
      });
      setRefusalMessage('');
      setBarcode('');
      void queryClient.invalidateQueries({ queryKey: ['library'] });
    },
    onError: (err: unknown) => {
      setLastResult(null);
      setRefusalMessage(getApiErrorMessage(err, 'Issue refused by library rules.'));
    },
  });

  const returnMutation = useMutation({
    mutationFn: () => returnLibraryLoan(Number(loanId.trim())),
    onSuccess: (loan) => {
      setLastResult({
        action: 'RETURN',
        loan,
        message: `Loan #${loan.id} returned successfully.`,
      });
      setRefusalMessage('');
      setLoanId('');
      void queryClient.invalidateQueries({ queryKey: ['library'] });
    },
    onError: (err: unknown) => {
      setLastResult(null);
      setRefusalMessage(getApiErrorMessage(err, 'Return failed.'));
    },
  });

  const renewMutation = useMutation({
    mutationFn: () => renewLibraryLoan(Number(loanId.trim())),
    onSuccess: (loan) => {
      setLastResult({
        action: 'RENEW',
        loan,
        message: `Loan #${loan.id} renewed successfully. New due date assigned.`,
      });
      setRefusalMessage('');
      setLoanId('');
      void queryClient.invalidateQueries({ queryKey: ['library'] });
    },
    onError: (err: unknown) => {
      setLastResult(null);
      setRefusalMessage(getApiErrorMessage(err, 'Renewal refused by library rules.'));
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setRefusalMessage('');

    if (activeAction === 'ISSUE') {
      if (!barcode.trim()) {
        setRefusalMessage('Please scan or enter a copy barcode.');
        barcodeInputRef.current?.focus();
        return;
      }
      if (!memberId.trim() || Number(memberId) <= 0) {
        setRefusalMessage('Please enter a valid member ID.');
        return;
      }
      issueMutation.mutate();
    } else if (activeAction === 'RETURN') {
      if (!loanId.trim() || Number(loanId) <= 0) {
        setRefusalMessage('Please enter a valid Loan ID to return.');
        loanInputRef.current?.focus();
        return;
      }
      returnMutation.mutate();
    } else if (activeAction === 'RENEW') {
      if (!loanId.trim() || Number(loanId) <= 0) {
        setRefusalMessage('Please enter a valid Loan ID to renew.');
        loanInputRef.current?.focus();
        return;
      }
      renewMutation.mutate();
    }
  }

  const isSubmitting = issueMutation.isPending || returnMutation.isPending || renewMutation.isPending;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">Circulation Desk</h2>
        <p className="text-sm text-slate-500">
          Barcode-first station for rapid loan issuing, returning, and renewals. Scan or type and press Enter to execute.
        </p>
      </div>

      {/* Action Selector */}
      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => {
            setActiveAction('ISSUE');
            setRefusalMessage('');
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
            activeAction === 'ISSUE'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Barcode className="size-4" />
          Issue Copy
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveAction('RETURN');
            setRefusalMessage('');
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
            activeAction === 'RETURN'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <RotateCcw className="size-4" />
          Return Copy
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveAction('RENEW');
            setRefusalMessage('');
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
            activeAction === 'RENEW'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Calendar className="size-4" />
          Renew Loan
        </button>
      </div>

      {/* Main Interactive Form Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-5">
          {activeAction === 'ISSUE' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Copy Barcode <span className="text-rose-500">*</span>
                </label>
                <div className="relative mt-1">
                  <Barcode className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
                  <Input
                    ref={barcodeInputRef}
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="Scan or type barcode (e.g. BC-1001-01)"
                    className="h-11 pl-10 font-mono text-base"
                    required
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">Barcode scanner input will fill this field automatically.</p>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Member ID <span className="text-rose-500">*</span>
                </label>
                <div className="relative mt-1">
                  <Library className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="number"
                    value={memberId}
                    onChange={(e) => setMemberId(e.target.value)}
                    placeholder="Enter library member ID"
                    className="h-11 pl-10 text-base"
                    required
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">The patron's internal library membership ID.</p>
              </div>
            </div>
          ) : (
            <div className="max-w-md">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Loan ID <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1">
                <Input
                  ref={loanInputRef}
                  type="number"
                  value={loanId}
                  onChange={(e) => setLoanId(e.target.value)}
                  placeholder="Enter Loan ID"
                  className="h-11 font-mono text-base"
                  required
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {activeAction === 'RETURN'
                  ? 'Enter loan identifier to process return and calculate overdue fines.'
                  : 'Enter loan identifier to extend due date by configured loan term.'}
              </p>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <Button
              type="submit"
              disabled={isSubmitting}
              className={`h-11 px-6 text-sm font-semibold ${
                activeAction === 'ISSUE'
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : activeAction === 'RETURN'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {isSubmitting ? (
                'Processing…'
              ) : (
                <>
                  {activeAction === 'ISSUE' && 'Issue Copy (Enter)'}
                  {activeAction === 'RETURN' && 'Process Return (Enter)'}
                  {activeAction === 'RENEW' && 'Renew Loan (Enter)'}
                  <ArrowRight className="ml-2 size-4" />
                </>
              )}
            </Button>
            <span className="text-xs text-slate-400">Pressing Enter in input submits automatically.</span>
          </div>
        </form>

        {/* Refusal / Error Banner */}
        {refusalMessage && (
          <div role="alert" className="mt-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-bold">Transaction Refused</p>
              <p className="mt-0.5 text-xs text-rose-700">{refusalMessage}</p>
            </div>
          </div>
        )}

        {/* Success / Result Panel */}
        {lastResult && (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5">
            <div className="flex items-center gap-2 text-emerald-800">
              <CheckCircle className="size-5 text-emerald-600" />
              <p className="font-bold">{lastResult.message}</p>
            </div>

            <div className="mt-4 grid gap-4 rounded-xl bg-white p-4 text-xs shadow-2xs sm:grid-cols-4">
              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">Loan ID</span>
                <p className="mt-0.5 font-mono text-sm font-bold text-slate-800">#{lastResult.loan.id}</p>
              </div>

              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">Due Date</span>
                <p className="mt-0.5 text-sm font-semibold text-slate-800">
                  {lastResult.loan.dueAt ? new Date(lastResult.loan.dueAt).toLocaleDateString() : '—'}
                </p>
              </div>

              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">Renew Count</span>
                <p className="mt-0.5 text-sm font-semibold text-slate-800">{lastResult.loan.renewCount ?? 0}</p>
              </div>

              <div>
                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-bold">Fine on Return</span>
                <p className="mt-0.5 text-sm font-bold text-rose-600">
                  ${Number(lastResult.loan.fineAmount || 0).toFixed(2)}
                </p>
              </div>
            </div>

            {lastResult.action === 'RETURN' && Number(lastResult.loan.fineAmount || 0) > 0 && (
              <div className="mt-3 flex items-center gap-2 text-xs text-amber-800">
                <Clock className="size-4 text-amber-600" />
                <span>An overdue fine adjustment of ${Number(lastResult.loan.fineAmount).toFixed(2)} was generated.</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
