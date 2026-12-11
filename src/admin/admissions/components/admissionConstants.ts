export interface AdmissionCycleOption {
  id: string;
  name: string;
  intakeTerm: string;
  status: 'Open' | 'Upcoming' | 'Closed';
  daysToDeadline: number;
  counts: {
    applications: number;
    verified: number;
    offers: number;
    accepted: number;
    enrolled: number;
  };
}

export const ADMISSION_CYCLES: readonly AdmissionCycleOption[] = [
  {
    id: 'fall-2026',
    name: 'Fall 2026 Intake',
    intakeTerm: 'Fall 2026',
    status: 'Open',
    daysToDeadline: 18,
    counts: {
      applications: 1420,
      verified: 985,
      offers: 410,
      accepted: 295,
      enrolled: 210,
    },
  },
  {
    id: 'spring-2027',
    name: 'Spring 2027 Intake',
    intakeTerm: 'Spring 2027',
    status: 'Upcoming',
    daysToDeadline: 74,
    counts: {
      applications: 86,
      verified: 42,
      offers: 0,
      accepted: 0,
      enrolled: 0,
    },
  },
  {
    id: 'fall-2025',
    name: 'Fall 2025 Intake',
    intakeTerm: 'Fall 2025',
    status: 'Closed',
    daysToDeadline: 0,
    counts: {
      applications: 1890,
      verified: 1640,
      offers: 780,
      accepted: 690,
      enrolled: 645,
    },
  },
];

export const ADMISSION_SIDEBAR_BADGES: Record<string, number> = {
  'Document Scrutiny': 12,
  'Interviews and Reviews': 6,
  'Offers and Waitlist': 4,
  Payments: 8,
  'Scholarships and Aid': 5,
  'Grievances and Reports': 3,
};

export const ADMISSION_TAB_COUNTS: Record<string, number> = {
  'cycles:seats': 14,
  'cycles:eligibility': 9,
  'cycles:documents': 7,
  'applications:applications': 128,
  'applications:applicants': 114,
  'special-applicants:transfer': 5,
  'leads:leads': 24,
  'tests:sessions': 4,
  'tests:slips': 312,
  'interviews:interviews': 18,
  'interviews:committee': 6,
  'offers:offers': 42,
  'offers:waitlist': 19,
  'payments:payments': 8,
  'payments:challans': 31,
  'scholarships:applications': 5,
  'support:grievances': 3,
};
