import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AcademicRecord } from '@/types/academicModule';
import type { AcademicCrudConfig } from './types';
import { AcademicCrudPage } from './AcademicCrudPage';

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  getById: vi.fn(),
  remove: vi.fn(),
  archive: vi.fn(),
  action: vi.fn(),
}));

vi.mock('@/admin/access/adminAccess', () => ({
  canAccessAdminPath: () => true,
}));

vi.mock('@/services/academicModuleService', () => ({
  academicRecordAction: mocks.action,
  archiveAcademicRecord: mocks.archive,
  createAcademicRecord: mocks.create,
  getAcademicRecordById: mocks.getById,
  listAcademicRecords: mocks.list,
  removeAcademicRecord: mocks.remove,
  updateAcademicRecord: mocks.update,
}));

vi.mock('@/shared/ui/notifications', () => ({
  notifications: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

type Faculty = AcademicRecord & { name: string };

const config: AcademicCrudConfig<Faculty> = {
  title: 'Faculties',
  singular: 'Faculty',
  description: 'Manage faculties.',
  resource: 'faculties',
  permissionPath: '/admin/academic/faculties',
  permissionKeys: { view: 'view', create: 'create', edit: 'edit', delete: 'delete' },
  columns: [{ key: 'name', label: 'Faculty' }],
  sections: [{
    title: 'Details',
    fields: [{ name: 'name', label: 'Faculty name', type: 'text', required: true }],
  }],
  initialValues: { name: '' },
  toFormValues: (record) => ({ name: record.name }),
  toPayload: (values) => values,
};

describe('AcademicCrudPage save refresh', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('keeps existing rows visible while the saved list refreshes', async () => {
    let resolveRefresh!: (value: { items: Faculty[]; meta: { total: number } }) => void;
    const refreshedRecords = new Promise<{ items: Faculty[]; meta: { total: number } }>((resolve) => {
      resolveRefresh = resolve;
    });

    mocks.list
      .mockResolvedValueOnce({ items: [{ id: 1, name: 'Engineering' }], meta: { total: 1 } })
      .mockReturnValueOnce(refreshedRecords);
    mocks.create.mockResolvedValue({ id: 2, name: 'Arts' });

    render(
      <MemoryRouter>
        <AcademicCrudPage config={config} />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Engineering')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Faculty name'), { target: { value: 'Arts' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(mocks.create).toHaveBeenCalled());
    await waitFor(() => expect(mocks.list).toHaveBeenCalledTimes(2));
    expect(screen.getByText('Engineering')).toBeTruthy();
    expect(screen.queryByRole('status', { name: 'Loading records' })).toBeNull();

    await act(async () => {
      resolveRefresh({ items: [{ id: 1, name: 'Engineering' }, { id: 2, name: 'Arts' }], meta: { total: 2 } });
    });
    expect(await screen.findByText('Arts')).toBeTruthy();
  });
});
