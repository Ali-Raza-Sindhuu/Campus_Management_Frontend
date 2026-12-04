import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Edit2,
  FolderTree,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createLibraryCategory,
  deleteLibraryCategory,
  getLibraryCategories,
  updateLibraryCategory,
} from '@/services/libraryService';
import type { LibraryCategory } from '@/types/library';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/services/apiErrors';
import { notifications } from '@/shared/ui/notifications';

const pageSize = 15;

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(120, 'Name max 120 characters'),
  description: z.string().trim().optional().or(z.literal('')),
});

type CategoryFormData = z.infer<typeof categorySchema>;

export function LibraryCategoriesTab() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<LibraryCategory | null>(null);
  const [formData, setFormData] = useState<CategoryFormData>({ name: '', description: '' });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string>('');

  const categoriesQuery = useQuery({
    queryKey: ['library', 'categories', { page, search }],
    queryFn: () => getLibraryCategories({ page, pageSize, search: search.trim() || undefined }),
  });

  const createMutation = useMutation({
    mutationFn: createLibraryCategory,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'categories'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: unknown) => {
      setApiError(getApiErrorMessage(err, 'Failed to create category.'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: { id: number; input: Parameters<typeof updateLibraryCategory>[1] }) =>
      updateLibraryCategory(data.id, data.input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'categories'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: unknown) => {
      setApiError(getApiErrorMessage(err, 'Failed to update category.'));
      void queryClient.invalidateQueries({ queryKey: ['library', 'categories'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteLibraryCategory,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'categories'] });
    },
    onError: (err: unknown) => {
      notifications.error('Could not delete category', getApiErrorMessage(err, 'Failed to delete category.'));
    },
  });

  function resetForm() {
    setFormData({ name: '', description: '' });
    setEditingCategory(null);
    setFormErrors({});
    setApiError('');
  }

  function handleOpenCreate() {
    resetForm();
    setIsModalOpen(true);
  }

  function handleOpenEdit(cat: LibraryCategory) {
    setEditingCategory(cat);
    setFormData({
      name: cat.name,
      description: cat.description || '',
    });
    setFormErrors({});
    setApiError('');
    setIsModalOpen(true);
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    setApiError('');
    setFormErrors({});

    const result = categorySchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) fieldErrors[String(err.path[0])] = err.message;
      });
      setFormErrors(fieldErrors);
      return;
    }

    const { data } = result;

    if (editingCategory) {
      updateMutation.mutate({
        id: editingCategory.id,
        input: {
          version: editingCategory.version,
          name: data.name,
          description: data.description || null,
        },
      });
    } else {
      createMutation.mutate({
        name: data.name,
        description: data.description || null,
      });
    }
  }

  const items = categoriesQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Library Categories</h2>
          <p className="text-sm text-slate-500">Organize and classify book titles into distinct academic disciplines and subject areas.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void categoriesQuery.refetch()} disabled={categoriesQuery.isLoading}>
            <RefreshCw className={`mr-1.5 size-4 ${categoriesQuery.isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={handleOpenCreate}>
            <Plus className="mr-1.5 size-4" />
            Add Category
          </Button>
        </div>
      </div>

      {/* Search Filter */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search categories by name..."
            className="pl-9"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {categoriesQuery.isLoading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading categories…</p>
        ) : categoriesQuery.isError ? (
          <div role="alert" className="p-8 text-center">
            <p className="text-sm font-semibold text-rose-600">Failed to load categories.</p>
            <p className="mt-1 text-xs text-slate-500">{getApiErrorMessage(categoriesQuery.error)}</p>
            <Button variant="outline" size="sm" onClick={() => void categoriesQuery.refetch()} className="mt-4">
              Try Again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center">
            <FolderTree className="mx-auto size-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-700">No Categories Found</h3>
            <p className="mt-1 text-xs text-slate-500">
              {search ? 'No categories matched your search.' : 'Create your first library category to classify titles.'}
            </p>
            <Button size="sm" onClick={handleOpenCreate} className="mt-4">
              <Plus className="mr-1.5 size-4" /> Add Category
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Category Name</th>
                  <th className="px-4 py-3.5">Description</th>
                  <th className="px-4 py-3.5">Version</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((cat) => (
                  <tr key={cat.id} className="transition-colors hover:bg-slate-50/50">
                    <td className="px-4 py-3.5 font-semibold text-slate-900">{cat.name}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{cat.description || '—'}</td>
                    <td className="px-4 py-3.5 text-xs font-mono text-slate-400">v{cat.version}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(cat)}
                          title="Edit Category"
                          className="size-8"
                        >
                          <Edit2 className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to delete category "${cat.name}"?`)) {
                              deleteMutation.mutate(cat.id);
                            }
                          }}
                          title="Delete Category"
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
        {!categoriesQuery.isLoading && !categoriesQuery.isError && items.length > 0 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
            <span>
              Showing {items.length} category item{items.length === 1 ? '' : 's'} on page {page}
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
                disabled={items.length < pageSize}
                onClick={() => setPage((p) => p + 1)}
                className="h-8 gap-1"
              >
                Next <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingCategory ? `Edit Category (v${editingCategory.version})` : 'New Category'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="size-5" />
              </button>
            </div>

            {apiError && (
              <div role="alert" className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="size-4 shrink-0" />
                <span>{apiError}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Category Name <span className="text-rose-500">*</span>
                </label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Computer Science"
                  className="mt-1"
                />
                {formErrors.name && <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  placeholder="Subject scope, classification notes..."
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                />
                {formErrors.description && <p className="mt-1 text-xs text-rose-600">{formErrors.description}</p>}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingCategory ? 'Save Changes' : 'Create Category'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
