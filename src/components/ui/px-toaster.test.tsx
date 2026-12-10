import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PxToaster, type PxToasterHandle } from './px-toaster';

describe('PxToaster', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows and dismisses notifications from its handle in the configured top position', async () => {
    const toaster = createRef<PxToasterHandle>();
    const { container } = render(<PxToaster ref={toaster} position="top-right" />);

    act(() => {
      toaster.current?.show({ title: 'Saved successfully', type: 'success', duration: 0 });
    });

    expect(screen.getByText('Saved successfully')).toBeTruthy();
    expect(container.querySelector('[data-slot="px-toaster"]')?.getAttribute('data-position')).toBe('top-right');

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

    await waitFor(() => expect(screen.queryByText('Saved successfully')).toBeNull());
  });

  it('renders a success icon and a timed dotted progress line', () => {
    const toaster = createRef<PxToasterHandle>();
    const { container } = render(<PxToaster ref={toaster} position="top-right" />);

    act(() => {
      toaster.current?.show({ title: 'Password changed', type: 'success', duration: 5000 });
    });

    expect(container.querySelector('[data-slot="px-toast-status-icon"]')?.classList.contains('text-emerald-600')).toBe(true);
    expect(container.querySelector('[data-slot="px-toast-progress"] .px-toast-progress-dots')?.getAttribute('style')).toContain('animation-duration: 5000ms');
  });
});
