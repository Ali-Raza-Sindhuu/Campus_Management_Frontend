import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { firstName, initials } from '@/shared/lib/names';
import { studentWords } from '@/features/registration/components/RegistrationUi';
import { DaySchedule, FigureCard, changeFrom } from '@/portals/shared/HomeParts';
import { PortalNotFound } from '@/portals/shared/NotFound';
import { PortalSidebar } from '@/portals/shared/PortalSidebar';
import { nextHour, nowInPakistan } from '@/portals/shared/kit';
import { termOfToday } from '@/portals/teacher/pages/TeachingPages';
import { BookOpen } from 'lucide-react';

describe('Student and teacher portals (docs/14 v5.0)', () => {
  it('leaves academic titles out of a name', () => {
    expect(initials('Prof. Dr. Saima Qureshi')).toBe('SQ');
    expect(firstName('Prof. Dr. Saima Qureshi')).toBe('Saima');
    expect(initials('Ayesha Siddiqui')).toBe('AS');
    expect(initials('Dr.')).toBe('D');
    expect(initials(undefined)).toBe('');
  });

  it('opens a booking on the next working hour, never on one already past', () => {
    expect(nextHour({ date: '2026-12-28', minutes: 9 * 60 + 5, weekday: 1 })).toEqual({ date: '2026-12-28', startTime: '10:00', endTime: '11:00' });
    expect(nextHour({ date: '2026-12-28', minutes: 6 * 60, weekday: 1 }).startTime).toBe('09:00');
    expect(nextHour({ date: '2026-12-28', minutes: 17 * 60 + 10, weekday: 1 })).toEqual({ date: '2026-12-29', startTime: '09:00', endTime: '10:00' });
    expect(nextHour({ date: '2027-01-02', minutes: 19 * 60, weekday: 6 }).date).toBe('2027-01-04');
  });

  it('opens on the term that contains today, never on a later one (TR14)', () => {
    const terms = [{ id: 2, startsOn: '2027-02-08', endsOn: '2027-06-25' }, { id: 1, startsOn: '2026-09-01', endsOn: '2027-01-15' }];
    expect(termOfToday(terms, '2026-12-24').id).toBe(1);
    expect(termOfToday(terms, '2027-01-20').id).toBe(1);
    expect(termOfToday(terms, '2027-02-08').id).toBe(2);
    expect(termOfToday([terms[0]], '2026-12-24').id).toBe(2);
    expect(termOfToday(undefined)).toBeUndefined();
  });

  it('shows a change only when there is an earlier value', () => {
    expect(changeFrom(3.9, 3.91, { digits: 2 })).toEqual({ way: -1, text: '−0.01' });
    expect(changeFrom(16, 0)).toEqual({ way: 1, text: '+16' });
    expect(changeFrom(90, 90)).toEqual({ way: 0, text: 'No change' });
    expect(changeFrom(90, null)).toBeNull();
    render(<MemoryRouter><FigureCard icon={BookOpen} label="Attendance" to="/student/attendance" value={92} total="100%" note="Minimum 75%" /></MemoryRouter>);
    expect(screen.queryByText('No change')).toBeNull();
  });

  it('tells a student what to do instead of the rule code', () => {
    expect(studentWords({ ok: false, code: 'NOT_ACTIVATED', message: 'The term is not activated for this student (Students → Term activation)' })).toBe('The Registrar has not opened this semester for you yet.');
    expect(studentWords({ ok: false, code: 'PREREQUISITE_MISSING', message: 'Missing: CS-201' })).toBe('Pass first: CS-201');
    expect(studentWords({ ok: true, code: 'CREDIT_LIMIT', message: '15 of 21 credits (overload)' })).toBe('15 of 21 credits');
  });

  it('says why there are no classes today, and offers the action only on today', () => {
    const { weekday } = nowInPakistan();
    const slot = { dayOfWeek: weekday, startTime: '08:30', endTime: '09:20', courseCode: 'CS-301', courseTitle: 'Computer Networks', roomCode: 'B-1', to: '/x' };
    const { rerender } = render(<MemoryRouter><DaySchedule slots={[slot]} renderAction={() => <button type="button">Mark attendance</button>} /></MemoryRouter>);
    expect(screen.getByText('Computer Networks')).toBeTruthy();
    expect(screen.getByText('Mark attendance')).toBeTruthy();
    rerender(<MemoryRouter><DaySchedule slots={[slot]} todayNote="Classes of Fall 2026 ended on 31 Dec 2026." /></MemoryRouter>);
    expect(screen.queryByText('Computer Networks')).toBeNull();
    expect(screen.getByText('Classes of Fall 2026 ended on 31 Dec 2026.')).toBeTruthy();
  });

  it('keeps the group of the open page unfolded and folds the others', () => {
    const onFold = vi.fn();
    const sections = [{ title: 'Study', items: [{ label: 'My courses', to: '/student/courses', icon: BookOpen }] }, { title: 'Campus', items: [{ label: 'Library', to: '/student/library', icon: BookOpen }] }];
    render(<MemoryRouter initialEntries={['/student/courses/5']}><PortalSidebar label="Student portal" home="/student" sections={sections} folded={['Study', 'Campus']} onFold={onFold} /></MemoryRouter>);
    expect(screen.getByText('My courses')).toBeTruthy();
    expect(screen.queryByText('Library')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Campus' }));
    expect(onFold).toHaveBeenCalledWith('Campus');
  });

  it('a wrong address says so and links back', () => {
    render(<MemoryRouter><PortalNotFound to="/teacher" back="Back to the dashboard" /></MemoryRouter>);
    expect(screen.getByText('This page does not exist')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to the dashboard' }).getAttribute('href')).toBe('/teacher');
  });
});
