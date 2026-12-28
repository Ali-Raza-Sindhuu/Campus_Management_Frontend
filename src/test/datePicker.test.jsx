import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DatePicker } from '@/shared/ui/DateTimePicker';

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

it('stops the form when a required date is empty', () => {
  const { container } = render(<form><DatePicker aria-label="Opens" value="" onChange={vi.fn()} required /></form>);
  expect(container.querySelector('form').checkValidity()).toBe(false);
});
