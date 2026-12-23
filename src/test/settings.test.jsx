import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { changesOf } from '@/features/settings/admin';
import { SlipDoc } from '@/features/exams/components/ExamDocuments';

afterEach(cleanup);
describe('Settings', () => {
  it('lists each academic limit that changed, once, in words', () => {
    const before = { withdrawWeeks: 10, minCreditsWarning: 12, repeatGrades: ['F'], creditLoad: { min: 12, normalMax: 18 } };
    const after = { withdrawWeeks: 12, minCreditsWarning: 9, repeatGrades: ['F', 'D'], creditLoad: { min: 9, normalMax: 18 } };
    expect(changesOf(before, after)).toEqual([
      { label: 'Weeks to withdraw', from: '10', to: '12' }, { label: 'Grades that may be repeated', from: 'F', to: 'F, D' }, { label: 'Usual minimum credits', from: '12', to: '9' }]);
    expect(changesOf(before, before)).toEqual([]);
  });
  it('printed documents carry the saved texts, and the usual ones when none are saved', () => {
    const data = { student: { registrationNo: 'NBU-1', fullName: 'One', programName: 'BSCS' }, term: { name: 'Fall 2026' }, courses: [] };
    const { rerender } = render(<SlipDoc data={data} />);
    expect(screen.getByText('Controller of Examinations')).toBeTruthy();
    rerender(<SlipDoc data={data} institution={{ name: 'Test College', documents: { examSigner: 'Head of Exams', slipNote: 'Come early.' } }} />);
    expect(screen.getByText('Test College')).toBeTruthy(); expect(screen.getByText('Head of Exams')).toBeTruthy(); expect(screen.getByText('Come early.')).toBeTruthy();
  });
});
