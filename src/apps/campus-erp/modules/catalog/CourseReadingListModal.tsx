import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  BookOpen,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  addCourseReadingListItem,
  getCourseReadingList,
  getLibraryTitles,
  removeCourseReadingListItem,
} from '@/services/libraryService';
import type { CourseRequirementType, CourseReadingListItem, LibraryTitle } from '@/types/library';
import { Button } from '@/components/ui/button';
import { getApiErrorMessage } from '@/services/apiErrors';
import { notifications } from '@/shared/ui/notifications';

interface CourseReadingListModalProps {
  courseId: number;
  courseCode: string;
  courseName: string;
  onClose: () => void;
  canManage?: boolean;
}

export function CourseReadingListModal({
  courseId,
  courseCode,
  courseName,
  onClose,
  canManage = true,
}: CourseReadingListModalProps) {
  const queryClient = useQueryClient();
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [selectedTitleId, setSelectedTitleId] = useState<number | ''>('');
  const [requirementType, setRequirementType] = useState<CourseRequirementType>('REQUIRED');
  const [titleSearch, setTitleSearch] = useState('');
  const [actionError, setActionError] = useState('');

  // Queries
  const readingListQuery = useQuery({
    queryKey: ['courses', courseId, 'reading-list'],
    queryFn: () => getCourseReadingList(courseId),
  });

  const availableTitlesQuery = useQuery({
    queryKey: ['library', 'titles', 'options', titleSearch],
    queryFn: () => getLibraryTitles({ page: 1, pageSize: 30, search: titleSearch.trim() || undefined, status: 'ACTIVE' }),
    enabled: isAddFormOpen,
  });

  // Mutations
  const addMutation = useMutation({
    mutationFn: (data: { titleId: number; requirementType: CourseRequirementType }) =>
      addCourseReadingListItem(courseId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['courses', courseId, 'reading-list'] });
      setIsAddFormOpen(false);
      setSelectedTitleId('');
      setActionError('');
    },
    onError: (err: unknown) => {
      setActionError(getApiErrorMessage(err, 'Failed to add reading list item.'));
    },
  });

  const removeMutation = useMutation({
    mutationFn: (itemId: number) => removeCourseReadingListItem(courseId, itemId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['courses', courseId, 'reading-list'] });
    },
    onError: (err: unknown) => {
      notifications.error('Could not remove reading list item', getApiErrorMessage(err, 'Failed to remove item.'));
    },
  });

  function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!selectedTitleId) {
      setActionError('Please select a library title');
      return;
    }
    setActionError('');
    addMutation.mutate({
      titleId: Number(selectedTitleId),
      requirementType,
    });
  }

  const items = readingListQuery.data ?? [];
  const availableTitles = availableTitlesQuery.data?.items ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2 text-blue-600">
              <BookOpen className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Course Reading List — {courseCode}
              </h3>
              <p className="text-xs text-slate-500">{courseName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Curated Library References ({items.length})
            </span>
            {canManage && !isAddFormOpen && (
              <Button size="sm" onClick={() => setIsAddFormOpen(true)} className="gap-1.5 h-8 text-xs">
                <Plus className="size-3.5" /> Add Title
              </Button>
            )}
          </div>

          {actionError && (
            <div role="alert" className="flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="size-4 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Add form */}
          {isAddFormOpen && (
            <form onSubmit={handleAdd} className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                <h4 className="text-xs font-bold text-blue-900">Assign Book to Reading List</h4>
                <button
                  type="button"
                  onClick={() => setIsAddFormOpen(false)}
                  className="text-xs text-slate-400 hover:text-slate-600"
                >
                  Cancel
                </button>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Search & Select Title</label>
                <input
                  type="text"
                  value={titleSearch}
                  onChange={(e) => setTitleSearch(e.target.value)}
                  placeholder="Filter available titles..."
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                />
                <select
                  value={selectedTitleId}
                  onChange={(e) => setSelectedTitleId(e.target.value ? Number(e.target.value) : '')}
                  required
                  className="mt-2 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Select a title from library catalogue...</option>
                  {availableTitles.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} — {t.authors.join(', ')} {t.isbn ? `(ISBN: ${t.isbn})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Requirement Type</label>
                <div className="mt-1 flex gap-4 text-xs">
                  <label className="flex items-center gap-1.5 font-medium text-slate-700">
                    <input
                      type="radio"
                      name="reqType"
                      checked={requirementType === 'REQUIRED'}
                      onChange={() => setRequirementType('REQUIRED')}
                    />
                    Required Textbook
                  </label>
                  <label className="flex items-center gap-1.5 font-medium text-slate-700">
                    <input
                      type="radio"
                      name="reqType"
                      checked={requirementType === 'RECOMMENDED'}
                      onChange={() => setRequirementType('RECOMMENDED')}
                    />
                    Recommended Reading
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsAddFormOpen(false)} className="h-8 text-xs">
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={addMutation.isPending} className="h-8 text-xs">
                  {addMutation.isPending ? 'Adding…' : 'Add to Reading List'}
                </Button>
              </div>
            </form>
          )}

          {/* List */}
          {readingListQuery.isLoading ? (
            <p className="py-8 text-center text-xs text-slate-400">Loading reading list…</p>
          ) : readingListQuery.isError ? (
            <p className="py-8 text-center text-xs text-rose-600">{getApiErrorMessage(readingListQuery.error)}</p>
          ) : items.length === 0 ? (
            <div className="py-10 text-center">
              <BookOpen className="mx-auto size-8 text-slate-300" />
              <p className="mt-2 text-xs font-semibold text-slate-700">No Reading List Items</p>
              <p className="text-[11px] text-slate-400">No textbooks or recommended titles have been attached to this course yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3.5 hover:bg-slate-50/50">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">{item.title}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.requirementType === 'REQUIRED'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {item.requirementType}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {Array.isArray(item.authors) ? item.authors.join(', ') : item.authors}
                      {item.isbn && <span className="ml-2 font-mono text-slate-400">ISBN: {item.isbn}</span>}
                    </p>
                  </div>

                  {canManage && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (window.confirm(`Remove "${item.title}" from this course reading list?`)) {
                          removeMutation.mutate(item.id);
                        }
                      }}
                      disabled={removeMutation.isPending}
                      className="size-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 p-4 text-right">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
