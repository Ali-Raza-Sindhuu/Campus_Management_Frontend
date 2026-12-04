import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { store } from '@/apps/campus-erp/store';
import { setSelectedAcademicTermId } from '@/store/slices/uiSlice';
import { AcademicTermSelector } from '../components/AcademicTermSelector';

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown) => new Response(JSON.stringify(body), {
  status: 200,
  headers: { 'Content-Type': 'application/json' },
});

describe('admin header academic term selector', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(json({
      success: true,
      data: [
        { id: 1, name: 'Spring 2027', sequence: 1, isCurrent: true },
        { id: 2, name: 'Fall 2027', sequence: 2, isCurrent: false },
      ],
      meta: { page: 1, pageSize: 100, total: 2 },
    }));
    vi.stubGlobal('fetch', fetchMock);
    store.dispatch(setSelectedAcademicTermId(null));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('loads/selects the current term without calling the set-current endpoint', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<Provider store={store}><QueryClientProvider client={client}><AcademicTermSelector /></QueryClientProvider></Provider>);

    const selector = await screen.findByRole('combobox', { name: 'Academic term' });
    await waitFor(() => expect((selector as HTMLSelectElement).value).toBe('1'));
    expect(screen.getByRole('option', { name: 'Spring 2027 (Term 1)' })).toBeTruthy();
    expect(fetchMock.mock.calls.every(([input, init]) => !new URL(String(input)).pathname.endsWith('/set-current') && init?.method !== 'POST')).toBe(true);
  });
});
