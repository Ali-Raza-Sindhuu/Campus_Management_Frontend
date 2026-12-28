import { expect, it } from 'vitest';
import { campusMap } from '@/features/campus/campusMap';

const at = (code, latitude, longitude) => ({ code, name: code, latitude, longitude, totalFloors: 2, coveredAreaSqft: 20_000 });
// A campus that is long from north to south.
const campus = [at('NORTH', 31.474, 74.41), at('SOUTH', 31.47, 74.41), at('EAST', 31.472, 74.4112)];
const find = (map, code) => map.blocks.find((block) => block.building.code === code);

it('keeps north at the top on a narrow screen', () => {
  const map = campusMap(campus);
  expect(map.north).toBe(0);
  expect(find(map, 'NORTH').y).toBeLessThan(find(map, 'SOUTH').y);
  expect(find(map, 'EAST').x).toBeGreaterThan(find(map, 'NORTH').x);
});

it('turns a long campus on a wide screen: north is right, east is down', () => {
  const map = campusMap(campus, { landscape: true });
  expect(map.north).toBe(90);
  expect(map.width).toBeGreaterThan(map.height);
  expect(find(map, 'NORTH').x).toBeGreaterThan(find(map, 'SOUTH').x);
  expect(find(map, 'EAST').y).toBeGreaterThan(find(map, 'NORTH').y);
});

it('leaves out buildings without coordinates and needs at least two', () => {
  expect(campusMap([...campus, { code: 'X', name: 'X' }]).blocks).toHaveLength(3);
  expect(campusMap([campus[0]])).toBeNull();
});
