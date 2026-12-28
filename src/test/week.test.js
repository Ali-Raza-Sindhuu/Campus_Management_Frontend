import { describe, expect, it } from 'vitest';
import { choicesOf, inView, rowsOf } from '@/features/academic/week';
import { canEditSections, canPlanOfferings, lockReason } from '@/features/academic/termStage';

const periods = [{ code: 'P1', startTime: '08:00:00', endTime: '09:20:00' }, { code: 'P2', startTime: '09:30:00', endTime: '10:50:00' }];
const slot = (startTime, extra) => ({ startTime, endTime: '23:00:00', ...extra });

describe('A-226 week board', () => {
  it('puts a class in the period it starts in, and gives an odd time its own row', () => {
    const rows = rowsOf(periods, [slot('08:30:00'), slot('09:30:00'), slot('18:00:00')]);
    expect(rows.map((row) => [row.code ?? row.from, row.slots.length])).toEqual([['P1', 1], ['P2', 1], ['18:00', 1]]);
  });
  it('offers names, never ids, and narrows the board to the chosen one', () => {
    const slots = [slot('08:00:00', { instructorEmployeeId: 7, instructorName: 'Zara' }), slot('08:00:00', { instructorEmployeeId: 3, instructorName: 'Ali' }), slot('08:00:00', { instructorEmployeeId: null })];
    expect(choicesOf('teacher', slots)).toEqual([{ value: '3', label: 'Ali' }, { value: '7', label: 'Zara' }]);
    expect(slots.filter((item) => inView('teacher', '7', item))).toHaveLength(1);
    expect(slots.filter((item) => inView('teacher', '', item))).toHaveLength(3);
  });
  it('locks by the stage of the term (S1, S9)', () => {
    expect([canPlanOfferings({ status: 'in_progress' }), canEditSections({ status: 'in_progress' }), canEditSections({ status: 'exams' }), canEditSections(undefined)]).toEqual([false, true, false, false]);
    expect(lockReason({ status: 'exams' })).toBe('Locked during exams');
  });
});
