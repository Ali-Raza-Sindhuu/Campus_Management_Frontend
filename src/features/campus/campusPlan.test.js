import { describe, expect, it } from 'vitest';
import { campusPlan } from './campusPlan';

const building = (code, latitude, longitude, extra = {}) => ({ code, latitude, longitude, totalFloors: 2, coveredAreaSqft: 40_000, ...extra });

describe('campusPlan', () => {
  it('needs at least two buildings with a map position', () => {
    expect(campusPlan([])).toBeNull();
    expect(campusPlan([building('A', 31.47, 74.41), building('B', null, null)])).toBeNull();
  });

  it('keeps directions: north is up and east is right', () => {
    const { blocks } = campusPlan([building('SW', 31.470, 74.410), building('NE', 31.474, 74.414)]);
    expect(blocks[1].x).toBeGreaterThan(blocks[0].x);
    expect(blocks[1].y).toBeLessThan(blocks[0].y);
  });

  it('moves blocks apart when they stand on the same spot, inside the plan', () => {
    const plan = campusPlan([building('A', 31.47, 74.41), building('B', 31.47, 74.41), building('C', 31.47001, 74.41001)]);
    for (const a of plan.blocks) {
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.x + a.width).toBeLessThanOrEqual(plan.width);
      for (const b of plan.blocks) {
        if (a === b) continue;
        const apart = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.depth <= b.y || b.y + b.depth <= a.y;
        expect(apart).toBe(true);
      }
    }
  });
});
