import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContactPage } from './ContactPage';
import { submitContactMessage } from '@/services/contactService';

vi.mock('@/services/contactService', () => ({
  submitContactMessage: vi.fn(),
}));

const submitMock = vi.mocked(submitContactMessage);

describe('public contact page regression', () => {
  beforeEach(() => {
    submitMock.mockReset();
    submitMock.mockResolvedValue();
  });

  afterEach(() => cleanup());

  it('renders the contact form and submits a message', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ContactPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Rana Student' } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'rana@example.edu' } });
    fireEvent.change(screen.getByLabelText('What is your enquiry about?'), { target: { value: 'Admissions' } });
    fireEvent.change(screen.getByLabelText('Your message'), { target: { value: 'I would like to know more about applying.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

    expect((await screen.findByRole('status')).textContent).toContain('Your message has been received.');
    expect(submitMock).toHaveBeenCalledWith({
      name: 'Rana Student',
      email: 'rana@example.edu',
      subject: 'Admissions',
      message: 'I would like to know more about applying.',
    });
  });
});
