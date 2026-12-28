import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DatePicker } from '@/shared/ui/DateTimePicker';
import { Input } from '@/shared/ui';
import { formatDate } from '@/shared/lib/format';

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
afterEach(cleanup);

it('picks a date of birth in three clicks: year, month, day', async () => {
  const onChange = vi.fn();
  render(<DatePicker aria-label="Date of birth" value="" onChange={onChange} aroundYear={1991} />);
  fireEvent.click(screen.getByRole('button', { name: 'Date of birth' }));
  fireEvent.click(await screen.findByRole('button', { name: '1988' }));
  fireEvent.click(screen.getByRole('button', { name: /^Mar/ }));
  fireEvent.click(screen.getByRole('button', { name: /March 14/ }));
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ target: expect.objectContaining({ value: '1988-03-14' }) }));
});

it('gives every date box the same calendar, with the days outside the limits closed', async () => {
  const edited = vi.fn();
  render(<Input type="date" aria-label="Due" value="2027-04-01" min="2027-03-30" max="2027-04-10" onChange={vi.fn()} />, { wrapper: ({ children }) => <div onInput={edited}>{children}</div> });
  const box = await screen.findByRole('button', { name: 'Due' });
  expect(box.textContent).toBe(formatDate('2027-04-01'));
  fireEvent.click(box);
  expect((await screen.findByRole('button', { name: /April 10/ })).disabled).toBe(false);
  expect(screen.getByRole('button', { name: /April 11/ }).disabled).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: /April 9/ }));
  expect(edited).toHaveBeenCalled();
});

it('stops the form when a required date is empty', () => {
  const { container } = render(<form><DatePicker aria-label="Opens" value="" onChange={vi.fn()} required /></form>);
  expect(container.querySelector('form').checkValidity()).toBe(false);
});
