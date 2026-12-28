import { expect, it } from 'vitest';
import { PATTERNS, code128 } from '@/shared/lib/code128';

it('holds the 107 patterns of the standard', () => {
  expect(PATTERNS).toHaveLength(107); expect(new Set(PATTERNS).size).toBe(107);
  for (const pattern of PATTERNS.slice(0, 106)) {
    const widths = [...pattern].map(Number);
    expect(widths.reduce((a, b) => a + b)).toBe(11);
    expect((widths[0] + widths[2] + widths[4]) % 2).toBe(0);
  }
});

it('writes start, letters, check digit and stop', () => {
  // "NB1": N=46, B=34, 1=17 -> (104 + 46 + 68 + 51) % 103 = 63
  const wanted = [104, 46, 34, 17, 63, 106].map((value) => PATTERNS[value]).join('');
  const { bars, width } = code128('NB1');
  expect(width).toBe(11 * 5 + 13);
  expect(bars.map(([, bar]) => bar).join('')).toBe([...wanted].filter((_, index) => { let at = index; for (const value of [104, 46, 34, 17, 63, 106]) { if (at < PATTERNS[value].length) return at % 2 === 0; at -= PATTERNS[value].length; } return false; }).join(''));
  expect(code128('ÄÖ')).toBeNull();
});
