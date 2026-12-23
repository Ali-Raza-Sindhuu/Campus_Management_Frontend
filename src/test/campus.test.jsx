import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BuildingSection, UseHeatmap } from '@/features/campus/components/CampusUi';
import { plural, shadeOfUse } from '@/features/campus/words';

afterEach(cleanup);
const room = (id, floorId, extra) => ({ id, floorId, number: `10${id}`, code: `ZZ-1-10${id}`, roomType: 'classroom', capacity: 40, status: 'active', use: 20, name: null, ...extra });
const building = { floors: [{ id: 1, level: -1, name: 'Basement 1' }, { id: 2, level: 0, name: 'Ground Floor' }, { id: 3, level: 1, name: 'Floor 1' }], rooms: [room(1, 3), room(2, 3, { status: 'closed' }), room(3, 2)] };

describe('Campus', () => {
  it('stacks floors from the top down and totals their rooms', () => {
    render(<MemoryRouter><BuildingSection building={building} onAddRooms={vi.fn()} /></MemoryRouter>);
    expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual(['Floor 1', 'Ground Floor', 'Basement 1']);
    expect(screen.getByText('2 rooms, 80 seats')).toBeTruthy();
    expect(screen.getByText('No rooms on this floor yet.')).toBeTruthy();
    expect(screen.getByText(/Not available/)).toBeTruthy();
  });
  it('hides adding rooms without the permission', () => {
    render(<MemoryRouter><BuildingSection building={building} /></MemoryRouter>);
    expect(screen.queryByRole('button', { name: 'Add rooms' })).toBeNull();
  });
  it('shows how many rooms are in use at each hour, with Saturday only when it is used', () => {
    render(<UseHeatmap heat={{ '1-9': 3 }} rooms={4} />);
    expect(screen.getByTitle('Monday 9:00 AM: 3 of 4 rooms in use').textContent).toBe('3');
    expect(screen.queryByText('Sat')).toBeNull();
  });
  it('words and shades', () => {
    expect([plural(1, 'room'), plural(2, 'room')]).toEqual(['1 room', '2 rooms']);
    expect(shadeOfUse(60)).toContain('text-white');
    expect(shadeOfUse(null)).not.toContain('dashed');
  });
});
