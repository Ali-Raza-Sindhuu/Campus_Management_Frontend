import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CreditMeter, RuleChecks, defaultTerm, formatSchedule } from '@/features/registration/components/RegistrationUi';

describe('Registration UI helpers (docs/13 §6.0)', () => {
  it('groups timetable slots that share a time', () => {
    expect(formatSchedule('1:08:00-09:20,3:08:00-09:20,5:11:00-12:20')).toBe('Mon, Wed 08:00–09:20 · Fri 11:00–12:20');
    expect(formatSchedule('1:08:00-09:20,3:08:00-09:20', (time) => `${Number(time.slice(0, 2))} AM`)).toBe('Mon, Wed 8 AM to 9 AM');
    expect(formatSchedule(null)).toBe('No timetable yet');
  });
  it('opens the current term for attendance and the next term for registration', () => {
    const terms = [{ id: 2, status: 'planned' }, { id: 1, status: 'exams' }, { id: 0, status: 'closed' }];
    expect(defaultTerm(terms, 'current')).toBe('1');
    expect(defaultTerm(terms, 'next')).toBe('2');
    expect(defaultTerm([{ id: 9, status: 'closed' }])).toBe('9');
    // students: the term they are activated for wins over another planned term
    expect(defaultTerm([{ id: 125, status: 'planned' }, { id: 2, status: 'planned', activation: 'activated' }], 'next')).toBe('2');
  });
  it('credit meter warns above the limit (RG7)', () => {
    render(<CreditMeter load={{ registered: 15, min: 12, max: 18, basis: 'normal' }} selected={6} />);
    expect(screen.getByRole('meter', { name: 'Credit load' }).getAttribute('aria-valuenow')).toBe('21');
    expect(screen.getByText('Above your limit of 18 credits.')).toBeTruthy();
  });
  it('lists failed rules in words, without the rule number', () => {
    render(<RuleChecks checks={[{ rule: 'RG4', ok: false, message: 'Missing: CS-201' }, { rule: 'RG9', ok: true, message: '3 seats left' }]} />);
    expect(screen.getByText('Missing: CS-201').className).toContain('text-danger-700');
    expect(screen.queryByText(/RG4/)).toBeNull();
  });
});
