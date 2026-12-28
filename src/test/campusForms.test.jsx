import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { RoomForm } from '@/features/campus/components/CampusForms';

Object.assign(window.HTMLElement.prototype, { scrollIntoView() {}, hasPointerCapture: () => false, releasePointerCapture() {} });
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
afterEach(cleanup);

/** These lists once came from a component inside <Select>, stayed empty, and no room could be added. */
it('the new room form lists the buildings, then the floors of the chosen one', async () => {
  const client = new QueryClient();
  client.setQueryData(['campus', 'lookups', null], { buildings: [{ id: 1, code: 'CSB', name: 'Computing Block' }], floors: [{ id: 5, buildingId: 1, level: 0, name: 'Ground Floor' }, { id: 6, buildingId: 2, level: 0, name: 'Another ground floor' }], departments: [{ id: 3, name: 'Computer Science' }], roomTypes: ['classroom'], features: [], buildingTypes: [], employees: [] });
  const router = createMemoryRouter([{ path: '/', element: <RoomForm onClose={vi.fn()} onSaved={vi.fn()} /> }]);
  render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>);
  const names = () => screen.getAllByRole('option').map((option) => option.textContent);
  fireEvent.keyDown(screen.getByRole('combobox', { name: /^Building/ }), { key: 'Enter' });
  await screen.findByRole('option', { name: 'Computing Block' });
  fireEvent.change(screen.getByPlaceholderText('Search options…'), { target: { value: 'comp' } });
  fireEvent.keyDown(screen.getByPlaceholderText('Search options…'), { key: 'Enter' });
  fireEvent.keyDown(screen.getByRole('combobox', { name: /^Floor/ }), { key: 'Enter' });
  await screen.findByRole('option', { name: 'Ground Floor' });
  expect(names()).not.toContain('Another ground floor');
});
