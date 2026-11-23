import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, Check, ChevronLeft, ChevronRight, Clock3, LoaderCircle, RefreshCw, Search, X } from 'lucide-react';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getCurrentAdmin } from '@/services/authService';
import {
  getApprovalInboxItem,
  listApprovalInbox,
  requisitionAction,
  retryApprovalRouting,
  type ApprovalInboxRecord,
  type ApprovalInboxTab,
} from '../requisitionApi';

const pageSize = 25;
const tabLabels: Array<{ value: ApprovalInboxTab; label: string }> = [
  { value: 'PENDING', label: 'My Pending Approvals' },
  { value: 'APPROVED', label: 'Approved Requests' },
  { value: 'REJECTED', label: 'Rejected Requests' },
  { value: 'RETURNED', label: 'Returned Requests' },
  { value: 'ALL', label: 'All Requests' },
  { value: 'BLOCKED', label: 'Blocked Routing' },
];

function displayDate(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function displayStatus(status: string) {
  return status.replaceAll('_', ' ').toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}

function statusStyle(status: string) {
  if (status === 'BLOCKED') return 'bg-amber-100 text-amber-800';
  if (status === 'APPROVED' || status === 'OPEN' || status === 'FILLED') return 'bg-emerald-50 text-emerald-700';
  if (status === 'REJECTED' || status === 'CANCELLED') return 'bg-rose-50 text-rose-700';
  if (status === 'NEEDS_CORRECTION') return 'bg-amber-50 text-amber-700';
  if (status === 'SUBMITTED') return 'bg-blue-50 text-blue-700';
  return 'bg-slate-100 text-slate-700';
}

export default function ApprovalInboxPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState<ApprovalInboxTab>('PENDING');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [offset, setOffset] = useState(0);
  const [action, setAction] = useState<'APPROVED' | 'REJECTED' | 'RETURNED' | null>(null);
  const [remarks, setRemarks] = useState('');
  const [actionError, setActionError] = useState('');
  const selectedId = Number(searchParams.get('requisitionId')) || null;
  const currentUser = useQuery({ queryKey: ['current-admin'], queryFn: getCurrentAdmin, retry: false });
  const currentUserId = currentUser.data?.user.id;
  const canViewAll = ['HR_MANAGER', 'HR_OFFICER', 'PAYROLL_OFFICER', 'ADMIN', 'SUPER_ADMIN'].includes(currentUser.data?.user.role ?? '');
  const visibleTabs = tabLabels.filter((item) => (item.value !== 'ALL' && item.value !== 'BLOCKED') || canViewAll);

  const inboxQuery = useQuery({
    queryKey: ['hr-approval-inbox', tab, search, fromDate, toDate, offset],
    queryFn: () => listApprovalInbox({
      tab,
      search: search.trim() || undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      limit: pageSize,
      offset,
    }),
    refetchInterval: 60_000,
  });
  const detailQuery = useQuery({
    queryKey: ['hr-approval-inbox-detail', selectedId],
    queryFn: () => getApprovalInboxItem(selectedId as number),
    enabled: selectedId != null,
  });

  useEffect(() => {
    const id = Number(searchParams.get('requisitionId'));
    if (Number.isInteger(id) && id > 0) setTab('PENDING');
  }, [searchParams]);

  const refresh = () => {
    void inboxQuery.refetch();
    if (selectedId) void detailQuery.refetch();
  };

  const decisionMutation = useMutation({
    mutationFn: async () => {
      if (!selectedId || !action) throw new Error('Select an approval request first.');
      const body = action === 'APPROVED'
        ? { remarks: remarks.trim() || undefined }
        : action === 'REJECTED'
          ? { reason: remarks.trim() }
          : { remarks: remarks.trim() };
      return requisitionAction(selectedId, action === 'APPROVED' ? 'approve' : action === 'REJECTED' ? 'reject' : 'return', body);
    },
    onSuccess: async () => {
      setAction(null);
      setRemarks('');
      setActionError('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['hr-approval-inbox'] }),
        queryClient.invalidateQueries({ queryKey: ['hr-approval-inbox-detail', selectedId] }),
        queryClient.invalidateQueries({ queryKey: ['hr-notifications'] }),
      ]);
    },
    onError: (error) => setActionError(getApiErrorMessage(error, 'The approval decision could not be saved.')),
  });

  const retryMutation = useMutation({
    mutationFn: async (id: number) => retryApprovalRouting(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['hr-approval-inbox'] }),
        queryClient.invalidateQueries({ queryKey: ['hr-approval-inbox-detail', selectedId] }),
        queryClient.invalidateQueries({ queryKey: ['hr-notifications'] }),
      ]);
    },
    onError: (error) => setActionError(getApiErrorMessage(error, 'Approval routing could not be retried.')),
  });

  function chooseTab(nextTab: ApprovalInboxTab) {
    setTab(nextTab);
    setOffset(0);
  }

  function closeDetail() {
    const next = new URLSearchParams(searchParams);
    next.delete('requisitionId');
    setSearchParams(next, { replace: true });
    setAction(null);
    setActionError('');
  }

  const result = inboxQuery.data;
  const detail = detailQuery.data;

  return (
    <main className="space-y-5 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Recruitment / Approvals</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">HR Approval Inbox</h1>
          <p className="mt-1 text-sm text-slate-500">Review requisitions assigned to your account and follow each configured approval stage.</p>
        </div>
        <button type="button" onClick={refresh} disabled={inboxQuery.isFetching} className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-60">
          <RefreshCw size={16} className={inboxQuery.isFetching ? 'animate-spin' : ''} /> Refresh
        </button>
      </header>

      {inboxQuery.isError && <p role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><AlertCircle size={17} />{getApiErrorMessage(inboxQuery.error, 'Unable to load your approval inbox.')}</p>}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {([
          ['Pending Approvals', result?.summary.pending ?? 0, 'text-blue-700', 'bg-blue-50'],
          ['Approved', result?.summary.approved ?? 0, 'text-emerald-700', 'bg-emerald-50'],
          ['Rejected', result?.summary.rejected ?? 0, 'text-rose-700', 'bg-rose-50'],
          ['Returned for Correction', result?.summary.returned ?? 0, 'text-amber-700', 'bg-amber-50'],
        ] as const).map(([label, count, textColor, background]) => (
          <article key={label} className="rounded-xl border bg-white p-4">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className={`mt-2 text-2xl font-bold ${textColor}`}>{count}</p>
            <div className={`mt-3 h-1 w-12 rounded-full ${background}`} />
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-xl border bg-white">
        <div className="flex gap-2 overflow-x-auto border-b px-4 pt-3">
          {visibleTabs.map((item) => (
            <button key={item.value} type="button" onClick={() => chooseTab(item.value)} className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold ${tab === item.value ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {item.label}{item.value === 'BLOCKED' && (result?.summary.blocked ?? 0) > 0 ? <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs text-rose-700">{result?.summary.blocked}</span> : null}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3 border-b p-4">
          <label className="flex min-w-[210px] flex-1 items-center gap-2 rounded-lg border px-3">
            <Search size={16} className="text-slate-400" />
            <input value={search} onChange={(event) => { setSearch(event.target.value); setOffset(0); }} placeholder="Search requisition or designation" className="h-10 w-full text-sm outline-none" />
          </label>
          <label className="text-xs text-slate-500">From <input type="date" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setOffset(0); }} className="ml-2 h-10 rounded-lg border px-2 text-sm text-slate-700" /></label>
          <label className="text-xs text-slate-500">To <input type="date" value={toDate} onChange={(event) => { setToDate(event.target.value); setOffset(0); }} className="ml-2 h-10 rounded-lg border px-2 text-sm text-slate-700" /></label>
        </div>

        {inboxQuery.isPending ? (
          <div className="grid min-h-48 place-items-center"><LoaderCircle className="animate-spin text-primary" /></div>
        ) : result?.items.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1120px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr><th className="px-4 py-3">Requisition Number</th><th className="px-4 py-3">Position / Designation</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Faculty / Unit</th><th className="px-4 py-3">Positions</th><th className="px-4 py-3">Employment</th><th className="px-4 py-3">Submitted By</th><th className="px-4 py-3">Submission Date</th><th className="px-4 py-3">Current Stage</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th></tr>
                </thead>
                <tbody className="divide-y">
                  {result.items.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-4 font-semibold text-slate-800">{row.requisitionNumber}</td>
                      <td className="px-4 py-4"><span className="font-medium">{row.positionName ?? row.designationName ?? '—'}</span>{row.positionName && row.designationName ? <span className="block text-xs text-slate-500">{row.designationName}</span> : null}</td>
                      <td className="px-4 py-4">{row.departmentName ?? '—'}</td>
                      <td className="px-4 py-4">{row.academicUnitName ?? '—'}</td>
                      <td className="px-4 py-4">{row.requestedPositions}</td>
                      <td className="px-4 py-4">{displayStatus(row.employmentType)}</td>
                      <td className="px-4 py-4">{row.submittedByName ?? row.requestedByName ?? '—'}</td>
                      <td className="px-4 py-4">{displayDate(row.submittedAt ?? row.createdAt)}</td>
                      <td className="px-4 py-4">{row.currentApprovalRole ? displayStatus(row.currentApprovalRole) : row.approvalBlockReason ? 'Blocked' : '—'}</td>
                      <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(row.approvalBlockReason ? 'BLOCKED' : row.status)}`}>{displayStatus(row.approvalBlockReason ? 'BLOCKED' : row.status)}</span></td>
                      <td className="px-4 py-4"><button type="button" onClick={() => { setActionError(''); setSearchParams({ requisitionId: String(row.id) }); }} className="font-semibold text-primary hover:underline">Review</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="flex items-center justify-between border-t px-4 py-3 text-xs text-slate-500">
              <span>{result.total ? `${offset + 1}–${Math.min(offset + pageSize, result.total)} of ${result.total}` : '0 requests'}</span>
              <div className="flex gap-2"><button type="button" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - pageSize))} className="rounded border p-2 disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={16} /></button><button type="button" disabled={offset + pageSize >= result.total} onClick={() => setOffset(offset + pageSize)} className="rounded border p-2 disabled:opacity-40" aria-label="Next page"><ChevronRight size={16} /></button></div>
            </footer>
          </>
        ) : (
          <div className="grid min-h-52 place-items-center px-6 text-center">
            <div><Clock3 className="mx-auto size-8 text-slate-300" /><h2 className="mt-3 font-semibold text-slate-800">Nothing to review</h2><p className="mt-1 text-sm text-slate-500">There are no requests matching this inbox view and filter.</p></div>
          </div>
        )}
      </section>

      {selectedId && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDetail(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="approval-review-title" className="h-full w-full max-w-3xl overflow-y-auto bg-slate-50 shadow-2xl">
            <header className="sticky top-0 z-10 flex items-start justify-between border-b bg-white px-5 py-4 sm:px-7">
              <div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Approval review</p><h2 id="approval-review-title" className="mt-1 text-xl font-bold text-slate-900">{detail?.requisitionNumber ?? 'Requisition details'}</h2></div>
              <button type="button" onClick={closeDetail} className="rounded-lg border p-2 text-slate-600 hover:bg-slate-50" aria-label="Close review"><X size={18} /></button>
            </header>
            {detailQuery.isPending ? <div className="grid min-h-60 place-items-center"><LoaderCircle className="animate-spin text-primary" /></div>
              : detailQuery.isError ? <p role="alert" className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{getApiErrorMessage(detailQuery.error, 'Unable to load requisition review details.')}</p>
                : detail && <div className="space-y-4 p-5 sm:p-7">
                  {actionError && <p role="alert" className="flex gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={16} />{actionError}</p>}
                  {detail.approvalBlockReason && <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"><p className="font-semibold">Approval routing is blocked</p><p className="mt-1">{detail.approvalBlockReason}</p>{canViewAll && <button type="button" onClick={() => retryMutation.mutate(detail.id)} disabled={retryMutation.isPending} className="mt-3 rounded-lg bg-amber-800 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{retryMutation.isPending ? 'Retrying…' : 'Retry approver routing'}</button>}</div>}

                  <section className="rounded-xl border bg-white p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-slate-900">Position and organization</h3><p className="mt-1 text-sm text-slate-500">{detail.currentApprovalRole ? `Current stage: ${displayStatus(detail.currentApprovalRole)}` : 'Approval review details'}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(detail.approvalBlockReason ? 'BLOCKED' : detail.status)}`}>{displayStatus(detail.approvalBlockReason ? 'BLOCKED' : detail.status)}</span></div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      {[
                        ['Department', detail.departmentName], ['Faculty / academic unit', detail.academicUnitName], ['Office', detail.officeName],
                        ['Designation', detail.designationName], ['Position', detail.positionName], ['Grade', detail.gradeName],
                        ['Employment type', displayStatus(detail.employmentType)], ['Required positions', detail.requestedPositions],
                        ['Academic rank', detail.academicRank], ['Preferred joining date', displayDate(detail.preferredJoiningDate)],
                        ['Application closing date', displayDate(detail.applicationClosingDate)], ['Submitted by', detail.submittedByName ?? detail.requestedByName],
                      ].map(([label, value]) => <div key={String(label)}><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{value ?? '—'}</p></div>)}
                    </div>
                  </section>

                  <section className="rounded-xl border bg-white p-5">
                    <h3 className="font-semibold text-slate-900">Headcount availability</h3>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                      {[
                        ['Authorized', detail.headcountSummary.authorizedPositions],
                        ['Filled', detail.headcountSummary.filledPositions],
                        ['Reserved', detail.headcountSummary.reservedPositions],
                        ['Vacancies', detail.headcountSummary.availableVacancies],
                        ['Requested', detail.headcountSummary.requestedPositions],
                      ].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-lg font-bold text-slate-800">{value}</p></div>)}
                    </div>
                    {detail.staffingWarnings?.length ? <div className="mt-4 space-y-2">{[...new Map(detail.staffingWarnings.map((warning) => [String(warning.message ?? warning.code), warning])).values()].map((warning) => <p key={String(warning.message ?? warning.code)} className={`rounded-lg p-3 text-sm ${warning.severity === 'CRITICAL' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>{String(warning.message ?? 'Staffing warning')}</p>)}</div> : null}
                  </section>

                  <section className="rounded-xl border bg-white p-5">
                    <h3 className="font-semibold text-slate-900">Requirements and justification</h3>
                    <div className="mt-4 space-y-4">
                      {[
                        ['Required qualification', detail.requiredQualification], ['Required experience', detail.requiredExperience],
                        ['Required skills', detail.requiredSkills], ['Vacancy requirements', detail.vacancyRequirements],
                        ['Job responsibilities', detail.jobResponsibilities], ['Justification', detail.justification], ['Remarks', detail.remarks],
                      ].map(([label, value]) => <div key={String(label)}><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{value || '—'}</p></div>)}
                    </div>
                  </section>

                  <section className="rounded-xl border bg-white p-5">
                    <h3 className="font-semibold text-slate-900">Approval history</h3>
                    {detail.approvalHistory.length ? <ol className="mt-4 space-y-4">{detail.approvalHistory.map((item) => <li key={item.id} className="flex gap-3"><span className={`mt-1 grid size-6 shrink-0 place-items-center rounded-full ${item.decision === 'APPROVED' ? 'bg-emerald-100 text-emerald-700' : item.decision === 'REJECTED' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>{item.decision === 'APPROVED' ? <Check size={14} /> : <Clock3 size={14} />}</span><div><p className="text-sm font-semibold text-slate-800">Cycle {item.approvalCycle} · Stage {item.stageNo}: {displayStatus(item.roleName)}</p><p className="mt-1 text-xs text-slate-500">{displayStatus(item.decision)} · {item.approverName ?? `User ${item.approverId ?? '—'}`} · {new Date(item.decidedAt).toLocaleString()}</p>{item.remarks && <p className="mt-1 text-sm text-slate-600">{item.remarks}</p>}</div></li>)}</ol> : <p className="mt-3 text-sm text-slate-500">No approval decisions have been recorded yet.</p>}
                    <div className="mt-4 border-t pt-4">{detail.approvalChain.map((stage) => <p key={`${detail.approvalCycle}-${stage.stageNo}`} className="py-1 text-xs text-slate-500">Stage {stage.stageNo}: {displayStatus(stage.roleName)}{stage.assignedUserId ? ` · assigned to user ${stage.assignedUserId}` : ''}</p>)}</div>
                  </section>

                  {detail.status === 'SUBMITTED' && detail.currentApproverUserId === currentUserId && !detail.approvalBlockReason && (
                    <section className="sticky bottom-0 flex flex-wrap justify-end gap-2 rounded-xl border bg-white p-4 shadow-lg">
                      <button type="button" onClick={() => { setActionError(''); setRemarks(''); setAction('RETURNED'); }} className="rounded-lg border border-amber-200 px-4 py-2.5 text-sm font-semibold text-amber-800">Return for correction</button>
                      <button type="button" onClick={() => { setActionError(''); setRemarks(''); setAction('REJECTED'); }} className="rounded-lg border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700">Reject</button>
                      <button type="button" onClick={() => { setActionError(''); setRemarks(''); setAction('APPROVED'); }} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white">Approve</button>
                    </section>
                  )}
                </div>}
          </section>
        </div>
      )}

      {action && detail && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/50 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="approval-confirm-title" className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl">
            <h2 id="approval-confirm-title" className="text-lg font-semibold text-slate-900">{action === 'APPROVED' ? 'Approve requisition' : action === 'REJECTED' ? 'Reject requisition' : 'Return for correction'}</h2>
            <p className="mt-1 text-sm text-slate-500">{detail.requisitionNumber} · {detail.designationName ?? 'Position request'}</p>
            <label className="mt-4 block text-sm font-semibold text-slate-700">{action === 'APPROVED' ? 'Remarks (optional)' : action === 'REJECTED' ? 'Rejection reason' : 'Correction comments'}
              <textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={4} required={action !== 'APPROVED'} className="mt-2 w-full rounded-lg border p-3 font-normal outline-none focus:border-primary" />
            </label>
            {actionError && <p role="alert" className="mt-3 text-sm text-rose-700">{actionError}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => { setAction(null); setActionError(''); }} className="rounded-lg border px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
              <button type="button" onClick={() => decisionMutation.mutate()} disabled={decisionMutation.isPending || (action !== 'APPROVED' && remarks.trim().length < 5)} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{decisionMutation.isPending ? 'Saving…' : 'Confirm decision'}</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
