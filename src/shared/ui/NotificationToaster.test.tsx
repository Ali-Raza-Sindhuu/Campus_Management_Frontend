import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { notifications } from './notifications';
import { NotificationToaster } from './NotificationToaster';

describe('global notifications', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders application notifications in the global top-right toaster', () => {
    const { container } = render(<NotificationToaster />);

    act(() => notifications.error('Could not save', 'Please try again.'));

    expect(screen.getByText('Could not save')).toBeTruthy();
    expect(screen.getByText('Please try again.')).toBeTruthy();
    expect(container.querySelector('[data-slot="px-toaster"]')?.getAttribute('data-position')).toBe('top-right');
  });
});
