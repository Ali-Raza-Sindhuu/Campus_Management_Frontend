import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GradingPoliciesPage from '../GradingPoliciesPage';

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown) => new Response(JSON.stringify(body), {
  status: 200,
  headers: { 'Content-Type': 'application/json' },
});

function pathOf(input: RequestInfo | URL) {
  return new URL(String(input)).pathname;
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><GradingPoliciesPage /></QueryClientProvider>);
}

describe('grading policies page regression', () => {
  const savedConfigurations: Array<Record<string, unknown>> = [];

  beforeEach(() => {
    fetchMock.mockReset();
    savedConfigurations.length = 0;
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockImplementation(async (input, init) => {
      const path = pathOf(input);
      if (path.endsWith('/admin/grading-systems')) {
        return json({ success: true, data: [{ id: 1, code: 'GS-STD', name: 'Standard scale', calculationMethod: 'GPA' }] });
      }
      if (path.endsWith('/admin/academic/grading-schemes')) {
        return json({ success: true, data: [{ id: 2, code: 'DEFAULT', name: 'Default scheme', isDefault: true }] });
      }
      if (path.endsWith('/admin/academic-policies')) {
        return json({ success: true, data: [{ id: 3, code: 'REPEAT', name: 'Repeat policy', category: 'COURSE_REPEAT', scope: 'PROGRAMME' }] });
      }
      if (path.endsWith('/admin/academic-policies/3/versions')) {
        if (init?.method === 'POST') {
          const body = JSON.parse(String(init.body)) as { configuration: Record<string, unknown> };
          savedConfigurations.push(body.configuration);
          return json({ success: true, data: { id: 4, versionNumber: 1, status: 'DRAFT', effectiveFrom: '2027-01-01' } });
        }
        return json({ success: true, data: [] });
      }
      return json({ success: true, data: [] });
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('continues to load grading systems, the default-scheme editor, and academic policies', async () => {
    renderPage();
    expect(await screen.findByText(/GS-STD/)).toBeTruthy();
    expect(screen.getByText('Default grading scheme & clone')).toBeTruthy();
    await waitFor(() => expect((screen.getByLabelText('Managed grading scheme') as HTMLSelectElement).options[1]?.textContent).toContain('Default scheme'));

    fireEvent.click(screen.getByRole('button', { name: 'Academic policies' }));
    expect(await screen.findByText('REPEAT', { exact: true })).toBeTruthy();
    expect(screen.getByText('Policy versions & history')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /REPEAT/ }));
    fireEvent.change(screen.getByLabelText('Policy effective from'), { target: { value: '2027-01-01' } });
    fireEvent.change(screen.getByLabelText('Maximum repeat attempts'), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create draft' }));
    await waitFor(() => expect(savedConfigurations).toHaveLength(1));
    expect(savedConfigurations[0]).toEqual({ repeatEligible: true, maximumAttempts: 5, rule: 'REPLACE' });
  });
});
