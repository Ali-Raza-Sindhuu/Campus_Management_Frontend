export type ProgrammeLevel = 'undergraduate' | 'graduate' | 'postgraduate' | 'not-specified';

export interface NavItem {
  label: string;
  path: string;
}

export interface Programme {
  id: string;
  name: string;
  level: ProgrammeLevel;
  faculty: string;
  duration: string;
  summary: string;
}

export interface Scholarship {
  id: string;
  name: string;
  type: 'merit' | 'need';
  category?: string;
  summary: string;
  eligibility: string[];
  benefits?: string[];
  deadline?: string;
  requiredDocuments?: string[];
  instructions?: string[];
}

export interface ProcessStep {
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface Leader {
  name: string;
  role: string;
}
