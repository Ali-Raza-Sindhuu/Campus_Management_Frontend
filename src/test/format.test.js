import { describe, expect, it } from 'vitest';
import { addMonths, dayFromToday, formatMoney, humanize } from '@/shared/lib/format';
import { zodResolver } from '@/shared/lib/forms';
import { z } from 'zod';

describe('format helpers', () => {
  it('formats PKR amounts', () => {
    expect(formatMoney(125000)).toBe('PKR 125,000');
    expect(formatMoney(null)).toBe('—');
  });
  it('adds months without moving the day', () => {
    expect(addMonths('2027-01-10', 0)).toBe('2027-01-10');
    expect(addMonths('2027-01-10', 1)).toBe('2027-02-10');
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2026-11-30', 3)).toBe('2027-02-28');
    expect(dayFromToday(1) > dayFromToday()).toBe(true);
  });
  it('humanizes snake_case codes', () => {
    expect(humanize('need_based')).toBe('Need based');
  });
});

describe('zodResolver', () => {
  it('returns field errors keyed by path', async () => {
    const resolver = zodResolver(z.object({ email: z.string().email('Bad email') }));
    const result = await resolver({ email: 'nope' });
    expect(result.errors.email.message).toBe('Bad email');
  });
});
