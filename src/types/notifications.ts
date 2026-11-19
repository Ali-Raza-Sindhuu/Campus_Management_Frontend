export const demoNotificationEvents = [
  { id: 'REGISTRATION', label: 'Student registration' },
  { id: 'APPLICATION_SUBMITTED', label: 'Application submission' },
  { id: 'PAYMENT_RECEIVED', label: 'Payment received' },
  { id: 'PAYMENT_VERIFICATION', label: 'Payment verification' },
  { id: 'DOCUMENT_VERIFICATION', label: 'Document verification' },
  { id: 'APPLICATION_NEEDS_CORRECTION', label: 'Correction requested' },
  { id: 'APPLICATION_ACCEPTED', label: 'Admission accepted' },
  { id: 'APPLICATION_REJECTED', label: 'Admission rejected' },
  { id: 'APPLICATION_WAITLISTED', label: 'Waitlisted' },
  { id: 'SCHOLARSHIP_DECISION', label: 'Scholarship decision' },
] as const;

export type NotificationSettings = Record<(typeof demoNotificationEvents)[number]['id'], boolean>;
