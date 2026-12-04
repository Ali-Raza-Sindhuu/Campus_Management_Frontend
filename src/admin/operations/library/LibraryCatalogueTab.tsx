import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createLibraryCopy,
  createLibraryTitle,
  deleteLibraryCopy,
  deleteLibraryTitle,
  getLibraryCategories,
  getLibraryCopies,
  getLibraryTitles,
  updateLibraryCopy,
  updateLibraryTitle,
} from '@/services/libraryService';
import type {
  LibraryCopy,
  LibraryCopyStatus,
  LibraryTitle,
  LibraryTitleStatus,
} from '@/types/library';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/services/apiErrors';
import { notifications } from '@/shared/ui/notifications';

const pageSize = 15;

const titleFormSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(240, 'Title cannot exceed 240 characters'),
  authors: z.string().trim().min(1, 'At least one author is required (separate multiple with commas)'),
  isbn: z.string().trim().max(20, 'ISBN cannot exceed 20 characters').optional().or(z.literal('')),
  publisher: z.string().trim().max(180, 'Publisher cannot exceed 180 characters').optional().or(z.literal('')),
  year: z.coerce.number().int().min(1000, 'Year must be valid').max(3000, 'Year must be valid').optional().or(z.nan()),
  edition: z.string().trim().max(80).optional().or(z.literal('')),
  language: z.string().trim().max(80).optional().or(z.literal('')),
  categoryId: z.coerce.number().int().positive('Please select a valid category').optional().or(z.nan()),
  subjects: z.string().trim().optional().or(z.literal('')),
  description: z.string().trim().optional().or(z.literal('')),
  status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
});

type TitleFormData = z.infer<typeof titleFormSchema>;

const copyFormSchema = z.object({
  barcode: z.string().trim().min(1, 'Barcode is required').max(80, 'Barcode max 80 characters'),
  shelfLocation: z.string().trim().max(120, 'Shelf location max 120 characters').optional().or(z.literal('')),
  status: z.enum(['AVAILABLE', 'LOST', 'DAMAGED', 'WITHDRAWN']).default('AVAILABLE'),
});

type CopyFormData = z.infer<typeof copyFormSchema>;

export function LibraryCatalogueTab() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');

  // Modals & Panels state
  const [isTitleModalOpen, setIsTitleModalOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState<LibraryTitle | null>(null);
  const [titleErrors, setTitleErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>('');
  const [activeTitleCopies, setActiveTitleCopies] = useState<LibraryTitle | null>(null);

  // Form State
  const [titleForm, setTitleForm] = useState<TitleFormData>({
    title: '',
    authors: '',
    isbn: '',
    publisher: '',
    year: undefined,
    edition: '',
    language: '',
    categoryId: undefined,
    subjects: '',
    description: '',
    status: 'ACTIVE',
  });

  // Copy modal state
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
  const [editingCopy, setEditingCopy] = useState<LibraryCopy | null>(null);
  const [copyForm, setCopyForm] = useState<CopyFormData>({
    barcode: '',
    shelfLocation: '',
    status: 'AVAILABLE',
  });
  const [copyErrors, setCopyErrors] = useState<Record<string, string>>({});
  const [copyApiError, setCopyApiError] = useState<string>('');

  // Queries
  const categoriesQuery = useQuery({
    queryKey: ['library', 'categories', 'all'],
    queryFn: () => getLibraryCategories({ page: 1, pageSize: 100 }),
  });

  const titlesQuery = useQuery({
    queryKey: ['library', 'titles', { page, search, statusFilter, categoryFilter }],
    queryFn: () =>
      getLibraryTitles({
        page,
        pageSize,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        categoryId: categoryFilter ? Number(categoryFilter) : undefined,
      }),
  });

  const copiesQuery = useQuery({
    queryKey: ['library', 'copies', activeTitleCopies?.id],
    queryFn: () => getLibraryCopies({ titleId: activeTitleCopies!.id, pageSize: 100 }),
    enabled: Boolean(activeTitleCopies?.id),
  });

  // Mutations
  const createTitleMutation = useMutation({
    mutationFn: createLibraryTitle,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'titles'] });
      setIsTitleModalOpen(false);
      resetTitleForm();
    },
    onError: (err: unknown) => {
      setFormError(getApiErrorMessage(err, 'Failed to create title.'));
    },
  });

  const updateTitleMutation = useMutation({
    mutationFn: (data: { id: number; input: Parameters<typeof updateLibraryTitle>[1] }) =>
      updateLibraryTitle(data.id, data.input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'titles'] });
      setIsTitleModalOpen(false);
      resetTitleForm();
    },
    onError: (err: unknown) => {
      setFormError(getApiErrorMessage(err, 'Failed to update title.'));
      void queryClient.invalidateQueries({ queryKey: ['library', 'titles'] });
    },
  });

  const deleteTitleMutation = useMutation({
    mutationFn: deleteLibraryTitle,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'titles'] });
    },
    onError: (err: unknown) => {
      notifications.error('Could not delete title', getApiErrorMessage(err, 'Cannot delete title.'));
    },
  });

  const createCopyMutation = useMutation({
    mutationFn: createLibraryCopy,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'copies', activeTitleCopies?.id] });
      void queryClient.invalidateQueries({ queryKey: ['library', 'titles'] });
      setIsCopyModalOpen(false);
      resetCopyForm();
    },
    onError: (err: unknown) => {
      setCopyApiError(getApiErrorMessage(err, 'Failed to add copy.'));
    },
  });

  const updateCopyMutation = useMutation({
    mutationFn: (data: { id: number; input: Parameters<typeof updateLibraryCopy>[1] }) =>
      updateLibraryCopy(data.id, data.input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'copies', activeTitleCopies?.id] });
      void queryClient.invalidateQueries({ queryKey: ['library', 'titles'] });
      setIsCopyModalOpen(false);
      resetCopyForm();
    },
    onError: (err: unknown) => {
      setCopyApiError(getApiErrorMessage(err, 'Failed to update copy.'));
      void queryClient.invalidateQueries({ queryKey: ['library', 'copies', activeTitleCopies?.id] });
    },
  });

  const deleteCopyMutation = useMutation({
    mutationFn: deleteLibraryCopy,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'copies', activeTitleCopies?.id] });
      void queryClient.invalidateQueries({ queryKey: ['library', 'titles'] });
    },
    onError: (err: unknown) => {
      notifications.error('Could not delete copy', getApiErrorMessage(err, 'Failed to delete copy.'));
    },
  });

  function resetTitleForm() {
    setTitleForm({
      title: '',
      authors: '',
      isbn: '',
      publisher: '',
      year: undefined,
      edition: '',
      language: '',
      categoryId: undefined,
      subjects: '',
      description: '',
      status: 'ACTIVE',
    });
    setEditingTitle(null);
    setTitleErrors({});
    setFormError('');
  }

  function handleOpenCreateTitle() {
    resetTitleForm();
    setIsTitleModalOpen(true);
  }

  function handleOpenEditTitle(title: LibraryTitle) {
    setEditingTitle(title);
    setTitleForm({
      title: title.title,
      authors: title.authors.join(', '),
      isbn: title.isbn || '',
      publisher: title.publisher || '',
      year: title.year || undefined,
      edition: title.edition || '',
      language: title.language || '',
      categoryId: title.categoryId || undefined,
      subjects: title.subjects.join(', '),
      description: title.description || '',
      status: title.status,
    });
    setTitleErrors({});
    setFormError('');
    setIsTitleModalOpen(true);
  }

  function handleSaveTitle(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setTitleErrors({});

    const result = titleFormSchema.safeParse(titleForm);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) fieldErrors[String(err.path[0])] = err.message;
      });
      setTitleErrors(fieldErrors);
      return;
    }

    const { data } = result;
    const authorsArray = data.authors
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);
    const subjectsArray = data.subjects
      ? data.subjects
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    if (editingTitle) {
      updateTitleMutation.mutate({
        id: editingTitle.id,
        input: {
          version: editingTitle.version,
          title: data.title,
          authors: authorsArray,
          isbn: data.isbn || null,
          publisher: data.publisher || null,
          year: !data.year || Number.isNaN(data.year) ? null : data.year,
          edition: data.edition || null,
          language: data.language || null,
          categoryId: !data.categoryId || Number.isNaN(data.categoryId) ? null : data.categoryId,
          subjects: subjectsArray,
          description: data.description || null,
          status: data.status,
        },
      });
    } else {
      createTitleMutation.mutate({
        title: data.title,
        authors: authorsArray,
        isbn: data.isbn || null,
        publisher: data.publisher || null,
        year: !data.year || Number.isNaN(data.year) ? null : data.year,
        edition: data.edition || null,
        language: data.language || null,
        categoryId: !data.categoryId || Number.isNaN(data.categoryId) ? null : data.categoryId,
        subjects: subjectsArray,
        description: data.description || null,
        status: data.status,
      });
    }
  }

  function resetCopyForm() {
    setCopyForm({ barcode: '', shelfLocation: '', status: 'AVAILABLE' });
    setEditingCopy(null);
    setCopyErrors({});
    setCopyApiError('');
  }

  function handleOpenCreateCopy() {
    resetCopyForm();
    setIsCopyModalOpen(true);
  }

  function handleOpenEditCopy(copy: LibraryCopy) {
    setEditingCopy(copy);
    setCopyForm({
      barcode: copy.barcode,
      shelfLocation: copy.shelfLocation || '',
      status: (copy.status as CopyFormData['status']) || 'AVAILABLE',
    });
    setCopyErrors({});
    setCopyApiError('');
    setIsCopyModalOpen(true);
  }

  function handleSaveCopy(e: FormEvent) {
    e.preventDefault();
    if (!activeTitleCopies) return;
    setCopyApiError('');
    setCopyErrors({});

    const result = copyFormSchema.safeParse(copyForm);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) fieldErrors[String(err.path[0])] = err.message;
      });
      setCopyErrors(fieldErrors);
      return;
    }

    const { data } = result;

    if (editingCopy) {
      updateCopyMutation.mutate({
        id: editingCopy.id,
        input: {
          version: editingCopy.version,
          barcode: data.barcode,
          shelfLocation: data.shelfLocation || null,
          status: data.status,
        },
      });
    } else {
      createCopyMutation.mutate({
        titleId: activeTitleCopies.id,
        barcode: data.barcode,
        shelfLocation: data.shelfLocation || null,
        status: data.status,
      });
    }
  }

  const titles = titlesQuery.data?.items ?? [];
  const categories = categoriesQuery.data?.items ?? [];
  const copies = copiesQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Title Catalogue</h2>
          <p className="text-sm text-slate-500">Manage library titles, metadata, cataloguing classifications, and copy physical inventories.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void titlesQuery.refetch()} disabled={titlesQuery.isLoading}>
            <RefreshCw className={`mr-1.5 size-4 ${titlesQuery.isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={handleOpenCreateTitle}>
            <Plus className="mr-1.5 size-4" />
            Add Title
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title, author, ISBN, subjects..."
            className="pl-9"
          />
        </div>

        <div>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-xs focus:border-blue-500 focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-xs focus:border-blue-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Titles Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {titlesQuery.isLoading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading library titles…</p>
        ) : titlesQuery.isError ? (
          <div role="alert" className="p-8 text-center">
            <p className="text-sm font-semibold text-rose-600">Failed to load library titles.</p>
            <p className="mt-1 text-xs text-slate-500">{getApiErrorMessage(titlesQuery.error)}</p>
            <Button variant="outline" size="sm" onClick={() => void titlesQuery.refetch()} className="mt-4">
              Try Again
            </Button>
          </div>
        ) : titles.length === 0 ? (
          <div className="py-16 text-center">
            <BookOpen className="mx-auto size-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-700">No Titles Found</h3>
            <p className="mt-1 text-xs text-slate-500">
              {search || categoryFilter || statusFilter
                ? 'No titles matched your filter criteria. Try clearing search filters.'
                : 'The library catalogue is currently empty. Add your first title to get started.'}
            </p>
            <Button size="sm" onClick={handleOpenCreateTitle} className="mt-4">
              <Plus className="mr-1.5 size-4" /> Add First Title
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Title & Authors</th>
                  <th className="px-4 py-3.5">ISBN / Publisher</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Available Copies</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {titles.map((title) => (
                  <tr key={title.id} className="transition-colors hover:bg-slate-50/50">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{title.title}</p>
                      <p className="text-xs text-slate-500">{title.authors.join(', ')}</p>
                      {title.subjects && title.subjects.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {title.subjects.slice(0, 3).map((sub, i) => (
                            <span key={i} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">
                              {sub}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-mono text-slate-600">{title.isbn || '—'}</p>
                      <p className="text-slate-500">{[title.publisher, title.year].filter(Boolean).join(', ') || '—'}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {title.category || 'Uncategorized'}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        (title.availabilityCount ?? 0) > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {title.availabilityCount ?? 0} available
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          title.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {title.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setActiveTitleCopies(title)}
                          title="Manage individual physical copies and barcodes"
                          className="h-8 gap-1 text-xs"
                        >
                          <Copy className="size-3.5" /> Copies
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEditTitle(title)}
                          title="Edit Title"
                          className="size-8"
                        >
                          <Edit2 className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to delete title "${title.title}"?`)) {
                              deleteTitleMutation.mutate(title.id);
                            }
                          }}
                          title="Delete Title"
                          className="size-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Server Pagination */}
        {!titlesQuery.isLoading && !titlesQuery.isError && titles.length > 0 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
            <span>
              Showing {titles.length} item{titles.length === 1 ? '' : 's'} on page {page}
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
                disabled={titles.length < pageSize}
                onClick={() => setPage((p) => p + 1)}
                className="h-8 gap-1"
              >
                Next <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Title Create/Edit Modal */}
      {isTitleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingTitle ? `Edit Title (v${editingTitle.version})` : 'Add New Library Title'}
              </h3>
              <button
                type="button"
                onClick={() => setIsTitleModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="size-5" />
              </button>
            </div>

            {formError && (
              <div role="alert" className="mt-4 flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="size-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveTitle} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Book Title <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={titleForm.title}
                  onChange={(e) => setTitleForm({ ...titleForm, title: e.target.value })}
                  placeholder="e.g. Introduction to Algorithms"
                  className="mt-1"
                />
                {titleErrors.title && <p className="mt-1 text-xs text-rose-600">{titleErrors.title}</p>}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Authors <span className="text-rose-500">*</span> (comma-separated)
                </label>
                <Input
                  value={titleForm.authors}
                  onChange={(e) => setTitleForm({ ...titleForm, authors: e.target.value })}
                  placeholder="e.g. Thomas H. Cormen, Charles E. Leiserson"
                  className="mt-1"
                />
                {titleErrors.authors && <p className="mt-1 text-xs text-rose-600">{titleErrors.authors}</p>}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">ISBN</label>
                  <Input
                    value={titleForm.isbn}
                    onChange={(e) => setTitleForm({ ...titleForm, isbn: e.target.value })}
                    placeholder="e.g. 9780262046305"
                    className="mt-1 font-mono"
                  />
                  {titleErrors.isbn && <p className="mt-1 text-xs text-rose-600">{titleErrors.isbn}</p>}
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Category</label>
                  <select
                    value={titleForm.categoryId || ''}
                    onChange={(e) =>
                      setTitleForm({ ...titleForm, categoryId: e.target.value ? Number(e.target.value) : undefined })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">Select a category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {titleErrors.categoryId && <p className="mt-1 text-xs text-rose-600">{titleErrors.categoryId}</p>}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Publisher</label>
                  <Input
                    value={titleForm.publisher}
                    onChange={(e) => setTitleForm({ ...titleForm, publisher: e.target.value })}
                    placeholder="e.g. MIT Press"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Publication Year</label>
                  <Input
                    type="number"
                    value={titleForm.year ?? ''}
                    onChange={(e) =>
                      setTitleForm({ ...titleForm, year: e.target.value ? Number(e.target.value) : undefined })
                    }
                    placeholder="e.g. 2022"
                    className="mt-1"
                  />
                  {titleErrors.year && <p className="mt-1 text-xs text-rose-600">{titleErrors.year}</p>}
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Edition</label>
                  <Input
                    value={titleForm.edition}
                    onChange={(e) => setTitleForm({ ...titleForm, edition: e.target.value })}
                    placeholder="e.g. 4th Edition"
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Language</label>
                  <Input
                    value={titleForm.language}
                    onChange={(e) => setTitleForm({ ...titleForm, language: e.target.value })}
                    placeholder="e.g. English"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Status</label>
                  <select
                    value={titleForm.status}
                    onChange={(e) => setTitleForm({ ...titleForm, status: e.target.value as LibraryTitleStatus })}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Subjects / Tags (comma-separated)</label>
                <Input
                  value={titleForm.subjects}
                  onChange={(e) => setTitleForm({ ...titleForm, subjects: e.target.value })}
                  placeholder="e.g. Algorithms, Data Structures, Computer Science"
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  value={titleForm.description}
                  onChange={(e) => setTitleForm({ ...titleForm, description: e.target.value })}
                  rows={3}
                  placeholder="Brief synopsis or bibliographic notes..."
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <Button type="button" variant="outline" onClick={() => setIsTitleModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createTitleMutation.isPending || updateTitleMutation.isPending}>
                  {editingTitle ? 'Update Title' : 'Create Title'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Copies Drawer / Modal for Selected Title */}
      {activeTitleCopies && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Physical Copies & Barcodes</h3>
                <p className="text-xs text-slate-500">
                  Title: <span className="font-semibold text-slate-800">{activeTitleCopies.title}</span> (ID: {activeTitleCopies.id})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={handleOpenCreateCopy}>
                  <Plus className="mr-1.5 size-4" /> Add Copy
                </Button>
                <button
                  type="button"
                  onClick={() => setActiveTitleCopies(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {copiesQuery.isLoading ? (
                <p className="py-8 text-center text-sm text-slate-500">Loading physical copies…</p>
              ) : copiesQuery.isError ? (
                <p className="py-8 text-center text-sm text-rose-600">{getApiErrorMessage(copiesQuery.error)}</p>
              ) : copies.length === 0 ? (
                <div className="py-12 text-center">
                  <Copy className="mx-auto size-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-700">No physical copies registered for this title.</p>
                  <p className="text-xs text-slate-400">Add copies with barcode and shelf location so members can borrow them.</p>
                  <Button size="sm" onClick={handleOpenCreateCopy} className="mt-4">
                    <Plus className="mr-1.5 size-4" /> Add First Copy
                  </Button>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Barcode</th>
                        <th className="px-4 py-3">Shelf Location</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Hold / Reservation</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {copies.map((copy) => (
                        <tr key={copy.id} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3 font-mono font-medium text-slate-800">{copy.barcode}</td>
                          <td className="px-4 py-3 text-xs text-slate-600">{copy.shelfLocation || 'Unassigned'}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                                copy.status === 'AVAILABLE'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : copy.status === 'ISSUED'
                                  ? 'bg-blue-50 text-blue-700'
                                  : copy.status === 'RESERVED'
                                  ? 'bg-purple-50 text-purple-700'
                                  : copy.status === 'LOST' || copy.status === 'DAMAGED'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {copy.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {copy.heldForReservationId ? `Hold #${copy.heldForReservationId}` : '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleOpenEditCopy(copy)}
                                title="Edit copy status or shelf"
                                className="size-8"
                              >
                                <Edit2 className="size-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  if (window.confirm(`Delete copy barcode "${copy.barcode}"?`)) {
                                    deleteCopyMutation.mutate(copy.id);
                                  }
                                }}
                                disabled={copy.status === 'ISSUED' || copy.status === 'RESERVED'}
                                title={
                                  copy.status === 'ISSUED' || copy.status === 'RESERVED'
                                    ? 'Cannot delete issued or held copy'
                                    : 'Delete copy'
                                }
                                className="size-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 p-4 text-right">
              <Button variant="outline" onClick={() => setActiveTitleCopies(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Copy Create / Edit Sub-modal */}
      {isCopyModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-base font-bold text-slate-900">
                {editingCopy ? `Edit Copy (v${editingCopy.version})` : 'Register Physical Copy'}
              </h4>
              <button
                type="button"
                onClick={() => setIsCopyModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="size-5" />
              </button>
            </div>

            {copyApiError && (
              <div role="alert" className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="size-4 shrink-0" />
                <span>{copyApiError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCopy} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Barcode <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={copyForm.barcode}
                  onChange={(e) => setCopyForm({ ...copyForm, barcode: e.target.value })}
                  placeholder="e.g. BC-1001-01"
                  className="mt-1 font-mono"
                />
                {copyErrors.barcode && <p className="mt-1 text-xs text-rose-600">{copyErrors.barcode}</p>}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Shelf Location</label>
                <Input
                  value={copyForm.shelfLocation}
                  onChange={(e) => setCopyForm({ ...copyForm, shelfLocation: e.target.value })}
                  placeholder="e.g. Shelf A-03, Rack 2"
                  className="mt-1"
                />
                {copyErrors.shelfLocation && <p className="mt-1 text-xs text-rose-600">{copyErrors.shelfLocation}</p>}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={copyForm.status}
                  onChange={(e) => setCopyForm({ ...copyForm, status: e.target.value as CopyFormData['status'] })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="LOST">LOST</option>
                  <option value="DAMAGED">DAMAGED</option>
                  <option value="WITHDRAWN">WITHDRAWN</option>
                </select>
                <p className="mt-1 text-[11px] text-slate-400">
                  Marking as LOST or DAMAGED automatically updates or closes active loan records as needed.
                </p>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <Button type="button" variant="outline" onClick={() => setIsCopyModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createCopyMutation.isPending || updateCopyMutation.isPending}>
                  {editingCopy ? 'Save Changes' : 'Add Copy'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
