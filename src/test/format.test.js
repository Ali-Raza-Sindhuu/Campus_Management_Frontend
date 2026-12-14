import { describe, expect, it } from 'vitest';
import { formatMoney, humanize } from '@/shared/lib/format';
import { zodResolver } from '@/shared/lib/forms';
import { z } from 'zod';

describe('format helpers', () => {
  it('formats PKR amounts', () => {
    expect(formatMoney(125000)).toBe('PKR 125,000');
    expect(formatMoney(null)).toBe('—');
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
