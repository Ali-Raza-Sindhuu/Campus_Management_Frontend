import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminLoginPage } from './AdminLoginPage';

const mocks = vi.hoisted(() => ({
  loginAdmin: vi.fn(),
  notificationSuccess: vi.fn(),
  notificationError: vi.fn(),
}));

vi.mock('@/services/authService', () => ({
  loginAdmin: mocks.loginAdmin,
}));

vi.mock('@/shared/ui/notifications', () => ({
  notifications: {
    success: mocks.notificationSuccess,
    error: mocks.notificationError,
  },
}));

function renderLoginPage() {
  render(
    <MemoryRouter>
      <AdminLoginPage />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'staff@example.test' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'valid-password' } });
  fireEvent.click(screen.getByRole('button', { name: /Sign in to Workspace/i }));
}

describe('admin login notifications', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('uses the shared success notification after login', async () => {
    mocks.loginAdmin.mockResolvedValue(undefined);

    renderLoginPage();

    await waitFor(() => {
      expect(mocks.notificationSuccess).toHaveBeenCalledWith(
        'Signed in successfully',
        'Welcome to the workspace.',
      );
    });
  });

  it('uses the shared error notification when login fails', async () => {
    mocks.loginAdmin.mockRejectedValue(new Error('Invalid email or password'));

    renderLoginPage();

    await waitFor(() => {
      expect(mocks.notificationError).toHaveBeenCalledWith(
        'Sign-in failed',
        'Invalid email or password',
      );
    });
  });
});
