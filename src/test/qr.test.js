import { expect, it } from 'vitest';
import { qrMatrix } from '@/shared/lib/qr';

it('writes the known code of version 1, and grows with the text', () => {
  const grid = qrMatrix('HELLO'); expect(grid).toHaveLength(21);
  const corner = (x, y) => Array.from({ length: 7 }, (_, dy) => Array.from({ length: 7 }, (_c, dx) => (grid[y + dy][x + dx] ? '#' : '.')).join(''));
  const mark = ['#######', '#.....#', '#.###.#', '#.###.#', '#.###.#', '#.....#', '#######'];
  expect(corner(0, 0)).toEqual(mark); expect(corner(14, 0)).toEqual(mark); expect(corner(0, 14)).toEqual(mark);
  expect(qrMatrix('x'.repeat(118))).toHaveLength(7 * 4 + 17);
  expect(qrMatrix('x'.repeat(200))).toBeNull();
});
