import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Select } from '@/shared/ui/Field';

/** The searchable dropdown (docs/10 §5.2). jsdom has no layout, so the three methods Radix needs are stubbed. */
Object.assign(window.HTMLElement.prototype, { scrollIntoView() {}, hasPointerCapture: () => false, releasePointerCapture() {} });
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
afterEach(cleanup);

const open = async (onChange = vi.fn()) => {
  render(<Select aria-label="Teacher" value="" onChange={onChange}><option value="">None</option><option value="1">{'E-1'} · {'Ali Hassan'}</option><option value="2">{'E-2'} · {'Bilal Ahmed'}</option></Select>);
  fireEvent.keyDown(screen.getByRole('combobox', { name: 'Teacher' }), { key: 'Enter' });
  return { search: await screen.findByPlaceholderText('Search options…'), onChange };
};

it('gives the search box the focus as soon as the list opens', async () => {
  const { search } = await open();
  await waitFor(() => expect(document.activeElement).toBe(search));
});

it('filters by any part of the option and takes the first match with Enter', async () => {
  const { search, onChange } = await open();
  fireEvent.change(search, { target: { value: 'e-2 · bilal' } });
  expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['E-2 · Bilal Ahmed']);
  fireEvent.keyDown(search, { key: 'Enter' });
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ target: expect.objectContaining({ value: '2' }) }));
  await waitFor(() => expect(screen.queryByPlaceholderText('Search options…')).toBeNull());
});

it('sends a letter typed over an option to the search box', async () => {
  const { search } = await open();
  await waitFor(() => expect(document.activeElement).toBe(search));
  const option = screen.getAllByRole('option')[1];
  option.focus();
  fireEvent.keyDown(option, { key: 'b' });
  expect(document.activeElement).toBe(search);
});
