import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';

/** Hostel, transport and announcements: what a person can click reaches the server (docs/13 §12.2, §12.3, §13.1). */
const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), request: vi.fn(), getPage: vi.fn() }));
vi.mock('@/shared/api/httpClient', async (original) => ({ ...(await original()), ...api }));
vi.mock('@/features/identity/queries', async (original) => ({ ...(await original()), useMe: () => ({ data: { user: { fullName: 'A' }, isSuperAdmin: true, permissions: [] } }), hasPermission: () => true }));
const { default: Applications } = await import('@/portals/admin/pages/HostelApplicationsPage');
const { default: Transport } = await import('@/portals/admin/pages/TransportPage');
const { StudentTransportPage } = await import('@/portals/student/pages/StudentServicesPages');
const { AnnouncementList } = await import('@/features/comms/AnnouncementList');
const show = (node, at = '/') => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={[at]}>{node}</MemoryRouter></QueryClientProvider>);
const stops = [{ id: 1, name: 'First stop', pickupTime: '07:00' }, { id: 2, name: 'Second stop', pickupTime: '07:10' }]; const route = { id: 5, code: 'R-05', name: 'Test road', fare: 100, status: 'active', seats: 2, taken: 2, waiting: 1, vehicles: [], stops, free: 1 };
beforeEach(() => { Object.values(api).forEach((mock) => mock.mockReset()); api.post.mockResolvedValue({ data: {} }); });
afterEach(cleanup);

test('a waiting student gets one chosen bed', async () => {
  api.request.mockResolvedValue({ data: { rows: [{ id: 1, status: 'submitted', studentId: 9, fullName: 'Sara', registrationNo: 'N-1', programCode: 'BSCS', termName: 'Fall', createdAt: '2026-01-01' }], summary: { submitted: 1 } }, meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 } });
  api.get.mockResolvedValue([{ id: 31, bedNo: 'A', roomCode: 'G-1', sharing: 2, buildingId: 1, buildingName: 'Hall', amount: 10 }, { id: 32, bedNo: 'B', roomCode: 'G-1', sharing: 2, buildingId: 1, buildingName: 'Hall', amount: 10 }]);
  show(<Applications />); fireEvent.click((await screen.findAllByRole('button', { name: 'Give a bed' }))[0]); const give = await screen.findByRole('button', { name: 'Give bed' }); expect(give.disabled).toBe(true);
  fireEvent.click(await screen.findByRole('button', { name: 'Room G-1, bed B' })); fireEvent.click(give); await waitFor(() => expect(api.post).toHaveBeenCalledWith('admin/hostel/allocations', { studentId: 9, bedId: 32 }));
});
test('a request for a seat can be accepted from the list', async () => {
  api.get.mockImplementation(async (path) => (path.endsWith('riders') ? { rows: [{ id: 7, status: 'requested', studentId: 1, fullName: 'Ali', registrationNo: 'N-2', routeCode: 'R-05', routeName: 'Test road', stopName: 'First stop', pickupTime: '07:00' }] } : { term: { id: 1, name: 'Fall' }, terms: [{ id: 1, name: 'Fall' }], routes: [route], vehicles: [] }));
  show(<Transport />, '/?tab=riders'); fireEvent.click((await screen.findAllByRole('button', { name: 'Accept' }))[0]); await waitFor(() => expect(api.post).toHaveBeenCalledWith('admin/transport/riders/7/decide', { action: 'accept' }));
});
test('a student asks for a seat at a stop; a full route cannot be chosen', async () => {
  api.get.mockResolvedValue({ canRide: true, terms: [{ id: 1, name: 'Fall' }], seats: [], buses: [], bills: [], routes: [route, { ...route, id: 6, code: 'R-06', free: 0, stops: [{ id: 3, name: 'Full stop', pickupTime: '08:00' }] }] });
  show(<StudentTransportPage />); const ask = await screen.findByRole('button', { name: 'Ask for this seat' }); expect(ask.disabled).toBe(true); expect(screen.queryByRole('button', { name: /Full stop/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /Second stop/ })); fireEvent.click(ask); await waitFor(() => expect(api.post).toHaveBeenCalledWith('student/transport', { termId: '1', routeId: '5', stopId: 2 }));
});
test('opening a new announcement marks it as read, once', async () => {
  const item = { id: 4, title: 'Exam dates', body: 'Line', publishAt: '2026-01-01T00:00:00Z' }; api.get.mockResolvedValue({ unread: 1, items: [item] }); api.post.mockResolvedValue({ data: { unread: 0, items: [{ ...item, readAt: '2026-01-02T00:00:00Z' }] } });
  show(<AnnouncementList portal="student" />); const head = await screen.findByRole('button', { name: /Exam dates/ }); fireEvent.click(head); await waitFor(() => expect(api.post).toHaveBeenCalledWith('student/announcements/4/read', {})); await waitFor(() => expect(screen.queryByText('New')).toBeNull());
  fireEvent.click(head); fireEvent.click(head); expect(api.post).toHaveBeenCalledTimes(1);
});
