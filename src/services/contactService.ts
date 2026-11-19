export interface ContactMessageDraft {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  [key: string]: unknown;
}

const STORAGE_KEY = 'northbridge-demo-contact-messages-v1';

export class ContactUnavailableError extends Error {
  constructor() {
    super('The contact message could not be saved in this browser.');
    this.name = 'ContactUnavailableError';
  }
}

export async function submitContactMessage(input: ContactMessageDraft = {}): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    const messages = saved ? JSON.parse(saved) as Array<ContactMessageDraft & { id: number; submittedAt: string }> : [];
    messages.unshift({ ...input, id: Date.now(), submittedAt: new Date().toISOString() });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch {
    throw new ContactUnavailableError();
  }
}
