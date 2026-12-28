import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { zodResolver } from '@/shared/lib/forms';
import { ApiError, fieldLabel } from '@/shared/api/httpClient';

const say = async (schema, value) => (await zodResolver(z.object({ field: schema }))({ field: value })).errors.field.message;

describe('words people read when a form is wrong', () => {
  it('speaks plainly when the schema has no message', async () => {
    expect(await say(z.number().min(1000), 3)).toBe('Must be 1000 or more');
    expect(await say(z.coerce.number(), 'abc')).toBe('Enter a number');
    expect(await say(z.string().min(1), '')).toBe('This is required');
    expect(await say(z.string().email(), 'nope')).toBe('Enter an email such as name@example.com');
    expect(await say(z.string().min(3, 'Three letters please'), 'a')).toBe('Three letters please');
  });

  it('names the field, not the key', () => {
    expect(fieldLabel('bpsGrade')).toBe('BPS grade');
    expect(fieldLabel('seats.0.programId')).toBe('Program');
    expect(fieldLabel('')).toBe('');
    const error = new ApiError({ status: 422, code: 'VALIDATION_FAILED', message: 'Please correct the highlighted fields', errors: [{ path: 'bpsGrade', message: 'Use the form BPS-18' }] });
    expect(error.message).toBe('BPS grade: Use the form BPS-18');
  });
});
