import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { GradeBadge, paperDayKey, paperTime } from '@/features/exams/components/ExamUi';
import { DoorListDoc, SlipDoc, TranscriptDoc } from '@/features/exams/components/ExamDocuments';

afterEach(cleanup);
const paper = { examType: 'final', courseCode: 'CS-101', courseTitle: 'Programming', sectionCode: 'A', startsAt: '2027-01-04T04:00:00Z', durationMin: 180 };

describe('Exams UI (docs/13 §9.0)', () => {
  it('shows paper times and days in Pakistan time', () => {
    expect(paperTime(paper.startsAt, 180)).toBe('9:00 AM – 12:00 PM');
    expect(paperDayKey('2027-01-04T20:00:00Z')).toBe('2027-01-05');
  });
  it('marks short attendance but does not repeat W next to a W grade', () => {
    const { container, rerender } = render(<GradeBadge letter="F" mark="SA" />);
    expect(container.textContent).toBe('FSA');
    rerender(<GradeBadge letter="W" mark="W" />);
    expect(container.textContent).toBe('W');
  });
  it('slip says Barred with the reason (EX3)', () => {
    render(<SlipDoc data={{ student: { registrationNo: 'NBU-1', fullName: 'Test Student', programName: 'BSCS' }, term: { name: 'Fall 2026' }, courses: [{ enrollmentId: 1, courseCode: 'CS-101', courseTitle: 'Programming', allowed: false, reasons: ['Finance hold'], final: { ...paper, roomCode: null } }] }} />);
    expect(screen.getByText('Finance hold')).toBeTruthy();
    expect(screen.getByText('Barred')).toBeTruthy();
  });
  it('unofficial transcript has no Controller signature; an issued one has (EX13)', () => {
    const data = { student: { fullName: 'Test Student', registrationNo: 'NBU-1', programName: 'BSCS' }, terms: [], totals: { cgpa: 3.1, earnedCredits: 30 }, generatedAt: '2026-12-23' };
    const { rerender } = render(<TranscriptDoc data={data} />);
    expect(screen.queryByText('Controller of Examinations')).toBeNull();
    rerender(<TranscriptDoc data={data} type="provisional" number="TR-2026-00000001" />);
    expect(screen.getByText('Controller of Examinations')).toBeTruthy();
    expect(screen.getByText('TR-2026-00000001')).toBeTruthy();
  });
  it('door list has one row per seat', () => {
    render(<DoorListDoc paper={paper} room="R-101" staff={[]} seats={[{ seatNo: 'A-001', registrationNo: 'NBU-1', fullName: 'One' }, { seatNo: 'A-002', registrationNo: 'NBU-2', fullName: 'Two' }]} />);
    expect(screen.getByText('A-002')).toBeTruthy();
    expect(screen.getByText('2 students')).toBeTruthy();
  });
});
