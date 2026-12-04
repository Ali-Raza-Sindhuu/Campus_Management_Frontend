import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  AlertCircle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  History,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  createLibraryMember,
  getMemberHistory,
  getLibraryMembers,
  getStudentLibraryClearance,
  updateLibraryMemberStatus,
} from '@/services/libraryService';
import type {
  LibraryClearance,
  LibraryMember,
  LibraryMemberStatus,
  LibraryMemberType,
} from '@/types/library';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/services/apiErrors';
import { notifications } from '@/shared/ui/notifications';

const pageSize = 15;

const memberSchema = z.discriminatedUnion('memberType', [
  z.object({
    memberType: z.literal('STUDENT'),
    studentId: z.coerce.number().int().positive('Student ID must be a positive number'),
  }),
  z.object({
    memberType: z.literal('STAFF'),
    hrEmployeeId: z.coerce.number().int().positive('HR Employee ID must be a positive number'),
  }),
]);

export function LibraryMembersTab() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  // Modals & Popups
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [memberType, setMemberType] = useState<LibraryMemberType>('STUDENT');
  const [studentIdInput, setStudentIdInput] = useState('');
  const [hrEmployeeIdInput, setHrEmployeeIdInput] = useState('');
  const [addError, setAddError] = useState('');

  // History Drawer
  const [selectedMemberForHistory, setSelectedMemberForHistory] = useState<LibraryMember | null>(null);

  // Clearance Check Modal
  const [clearanceStudentId, setClearanceStudentId] = useState('');
  const [clearanceResult, setClearanceResult] = useState<LibraryClearance | null>(null);
  const [clearanceLoading, setClearanceLoading] = useState(false);
  const [clearanceError, setClearanceError] = useState('');
  const [isClearanceModalOpen, setIsClearanceModalOpen] = useState(false);

  // Query
  const membersQuery = useQuery({
    queryKey: ['library', 'members', { page, search }],
    queryFn: () => getLibraryMembers({ page, pageSize, search: search.trim() || undefined }),
  });

  const memberHistoryQuery = useQuery({
    queryKey: ['library', 'member-history', selectedMemberForHistory?.id],
    queryFn: () => getMemberHistory(selectedMemberForHistory!.id, { page: 1, pageSize: 50 }),
    enabled: Boolean(selectedMemberForHistory?.id),
  });

  // Mutations
  const createMemberMutation = useMutation({
    mutationFn: createLibraryMember,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'members'] });
      setIsAddModalOpen(false);
      setStudentIdInput('');
      setHrEmployeeIdInput('');
      setAddError('');
    },
    onError: (err: unknown) => {
      setAddError(getApiErrorMessage(err, 'Failed to enroll library member.'));
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: (data: { memberId: number; status: LibraryMemberStatus }) =>
      updateLibraryMemberStatus(data.memberId, data.status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'members'] });
    },
    onError: (err: unknown) => {
      notifications.error('Could not update member status', getApiErrorMessage(err, 'Failed to update member status.'));
    },
  });

  function handleAddMember(e: FormEvent) {
    e.preventDefault();
    setAddError('');

    const inputData =
      memberType === 'STUDENT'
        ? { memberType: 'STUDENT' as const, studentId: Number(studentIdInput) }
        : { memberType: 'STAFF' as const, hrEmployeeId: Number(hrEmployeeIdInput) };

    const parsed = memberSchema.safeParse(inputData);
    if (!parsed.success) {
      setAddError(parsed.error.errors[0]?.message || 'Please enter a valid identifier');
      return;
    }

    createMemberMutation.mutate(parsed.data);
  }

  async function handleCheckClearance(e: FormEvent) {
    e.preventDefault();
    const id = Number(clearanceStudentId);
    if (!id || id <= 0) {
      setClearanceError('Please enter a valid student ID');
      return;
    }

    setClearanceLoading(true);
    setClearanceError('');
    setClearanceResult(null);

    try {
      const res = await getStudentLibraryClearance(id);
      setClearanceResult(res);
    } catch (err: unknown) {
      setClearanceError(getApiErrorMessage(err, 'Could not retrieve clearance details.'));
    } finally {
      setClearanceLoading(false);
    }
  }

  const members = membersQuery.data?.items ?? [];
  const historyItems = memberHistoryQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Library Members</h2>
          <p className="text-sm text-slate-500">Enroll student and staff patrons, review standing, and verify graduation clearance.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setIsClearanceModalOpen(true)}>
            <UserCheck className="mr-1.5 size-4 text-emerald-600" />
            Check Student Clearance
          </Button>
          <Button variant="outline" size="sm" onClick={() => void membersQuery.refetch()} disabled={membersQuery.isLoading}>
            <RefreshCw className={`mr-1.5 size-4 ${membersQuery.isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setIsAddModalOpen(true)}>
            <UserPlus className="mr-1.5 size-4" />
            Enroll Member
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search members by name or member ID..."
            className="pl-9"
          />
        </div>
      </div>

      {/* Members Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {membersQuery.isLoading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading library members…</p>
        ) : membersQuery.isError ? (
          <div role="alert" className="p-8 text-center">
            <p className="text-sm font-semibold text-rose-600">Failed to load library members.</p>
            <p className="mt-1 text-xs text-slate-500">{getApiErrorMessage(membersQuery.error)}</p>
            <Button variant="outline" size="sm" onClick={() => void membersQuery.refetch()} className="mt-4">
              Try Again
            </Button>
          </div>
        ) : members.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="mx-auto size-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-700">No Members Found</h3>
            <p className="mt-1 text-xs text-slate-500">
              {search ? 'No members matched your search.' : 'No students or staff have been enrolled as library members yet.'}
            </p>
            <Button size="sm" onClick={() => setIsAddModalOpen(true)} className="mt-4">
              <UserPlus className="mr-1.5 size-4" /> Enroll First Member
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Member ID</th>
                  <th className="px-4 py-3.5">Name & Affiliation</th>
                  <th className="px-4 py-3.5">Type</th>
                  <th className="px-4 py-3.5">Linked Record</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((member) => (
                  <tr key={member.id} className="transition-colors hover:bg-slate-50/50">
                    <td className="px-4 py-3.5 font-mono font-semibold text-slate-900">#{member.id}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-800">{member.personName || 'Named Person'}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          member.memberType === 'STUDENT' ? 'bg-indigo-50 text-indigo-700' : 'bg-teal-50 text-teal-700'
                        }`}
                      >
                        {member.memberType}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {member.memberType === 'STUDENT' ? `User ID: ${member.studentId}` : `HR Employee ID: ${member.hrEmployeeId}`}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={member.status}
                        onChange={(e) =>
                          updateStatusMutation.mutate({
                            memberId: member.id,
                            status: e.target.value as LibraryMemberStatus,
                          })
                        }
                        className={`rounded-lg border px-2 py-1 text-xs font-semibold focus:outline-none ${
                          member.status === 'ACTIVE'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : member.status === 'SUSPENDED'
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : 'border-rose-200 bg-rose-50 text-rose-800'
                        }`}
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                        <option value="WITHDRAWN">WITHDRAWN</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedMemberForHistory(member)}
                        className="h-8 gap-1 text-xs text-blue-600 hover:text-blue-700"
                      >
                        <History className="size-3.5" /> History
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Server Pagination */}
        {!membersQuery.isLoading && !membersQuery.isError && members.length > 0 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
            <span>
              Showing {members.length} member{members.length === 1 ? '' : 's'} on page {page}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 gap-1"
              >
                <ChevronLeft className="size-3.5" /> Previous
              </Button>
              <span className="font-medium text-slate-700">Page {page}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={members.length < pageSize}
                onClick={() => setPage((p) => p + 1)}
                className="h-8 gap-1"
              >
                Next <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Enroll Member Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Enroll Library Member</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="size-5" />
              </button>
            </div>

            {addError && (
              <div role="alert" className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="size-4 shrink-0" />
                <span>{addError}</span>
              </div>
            )}

            <form onSubmit={handleAddMember} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700">Member Type</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMemberType('STUDENT')}
                    className={`rounded-lg border p-2 text-center text-xs font-semibold transition-colors ${
                      memberType === 'STUDENT'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setMemberType('STAFF')}
                    className={`rounded-lg border p-2 text-center text-xs font-semibold transition-colors ${
                      memberType === 'STAFF'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Staff / Faculty
                  </button>
                </div>
              </div>

              {memberType === 'STUDENT' ? (
                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Student User ID <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="number"
                    value={studentIdInput}
                    onChange={(e) => setStudentIdInput(e.target.value)}
                    placeholder="Enter user id (from users table)"
                    className="mt-1"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">Must correspond to an existing student user.</p>
                </div>
              ) : (
                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    HR Employee ID <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    type="number"
                    value={hrEmployeeIdInput}
                    onChange={(e) => setHrEmployeeIdInput(e.target.value)}
                    placeholder="Enter HR Employee ID"
                    className="mt-1"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">Must correspond to an active HR employee account.</p>
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMemberMutation.isPending}>
                  {createMemberMutation.isPending ? 'Enrolling…' : 'Enroll Member'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member History Drawer / Modal */}
      {selectedMemberForHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Member Loan History</h3>
                <p className="text-xs text-slate-500">
                  Member #{selectedMemberForHistory.id} ({selectedMemberForHistory.personName || 'Named Person'}) ·{' '}
                  {selectedMemberForHistory.memberType}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMemberForHistory(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {memberHistoryQuery.isLoading ? (
                <p className="py-8 text-center text-sm text-slate-500">Loading loan history…</p>
              ) : memberHistoryQuery.isError ? (
                <p className="py-8 text-center text-sm text-rose-600">{getApiErrorMessage(memberHistoryQuery.error)}</p>
              ) : historyItems.length === 0 ? (
                <div className="py-12 text-center">
                  <Clock className="mx-auto size-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-700">No loan history on record for this member.</p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Book & Barcode</th>
                        <th className="px-4 py-3">Issued Date</th>
                        <th className="px-4 py-3">Due Date</th>
                        <th className="px-4 py-3">Returned Date</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Fines</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {historyItems.map((loan) => (
                        <tr key={loan.id} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-800">{loan.title}</p>
                            <p className="font-mono text-xs text-slate-400">{loan.barcode}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {new Date(loan.issuedAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {new Date(loan.dueAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {loan.returnedAt ? new Date(loan.returnedAt).toLocaleDateString() : 'Active'}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                                loan.status === 'ACTIVE'
                                  ? 'bg-blue-50 text-blue-700'
                                  : loan.status === 'RETURNED'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {loan.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-700">
                            {Number(loan.fineAmount || 0) > 0 ? (
                              <span className="text-rose-600">${Number(loan.fineAmount).toFixed(2)}</span>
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

            <div className="border-t border-slate-100 p-4 text-right">
              <Button variant="outline" onClick={() => setSelectedMemberForHistory(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Student Clearance Check Modal */}
      {isClearanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="size-5 text-emerald-600" />
                <h3 className="text-lg font-bold text-slate-900">Library Clearance Check</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsClearanceModalOpen(false);
                  setClearanceResult(null);
                  setClearanceError('');
                  setClearanceStudentId('');
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="size-5" />
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-500">
              Query the clearance endpoint (/api/v1/admin/library/clearance/:studentId) to verify if a student has outstanding loans or unpaid library fines before graduation.
            </p>

            {clearanceError && (
              <div role="alert" className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="size-4 shrink-0" />
                <span>{clearanceError}</span>
              </div>
            )}

            <form onSubmit={handleCheckClearance} className="mt-4 flex gap-2">
              <Input
                type="number"
                value={clearanceStudentId}
                onChange={(e) => setClearanceStudentId(e.target.value)}
                placeholder="Enter Student User ID"
                className="flex-1"
                required
              />
              <Button type="submit" disabled={clearanceLoading}>
                {clearanceLoading ? 'Checking…' : 'Check'}
              </Button>
            </form>

            {clearanceResult && (
              <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2">
                  {clearanceResult.cleared ? (
                    <div className="flex items-center gap-2 text-emerald-700">
                      <CheckCircle className="size-5" />
                      <span className="font-bold">Library Cleared</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-rose-700">
                      <ShieldAlert className="size-5" />
                      <span className="font-bold">Clearance Blocked</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                  <div className="rounded-lg bg-white p-3 shadow-2xs">
                    <span className="text-slate-500">Open Loans</span>
                    <p className="mt-1 text-lg font-bold text-slate-900">{clearanceResult.openLoans}</p>
                  </div>
                  <div className="rounded-lg bg-white p-3 shadow-2xs">
                    <span className="text-slate-500">Unpaid Fines</span>
                    <p className="mt-1 text-lg font-bold text-rose-600">
                      ${Number(clearanceResult.unpaidFines || 0).toFixed(2)}
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500">
                  {clearanceResult.cleared
                    ? 'Student has zero open loans and zero unpaid fines. Eligible for final clearance.'
                    : 'Clearance cannot be granted until all books are returned and fines are settled.'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
