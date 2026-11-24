export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Visiting';

export type PositionType =
  | 'Professor'
  | 'Associate Professor'
  | 'Assistant Professor'
  | 'Lecturer'
  | 'Visiting Faculty';

export interface Vacancy {
  id: string;
  slug: string;
  title: string;
  department: string;
  facultyName?: string;
  positionCode?: string | null;
  vacancyCount?: number;
  positionType: PositionType;
  employmentType: EmploymentType;
  location: string;
  /** ISO date (YYYY-MM-DD). The vacancy accepts applications through this date inclusive. */
  deadline: string;
  preferredJoiningDate?: string;
  overview: string;
  responsibilities: string[];
  qualifications: string[];
  experience: string[];
  requiredSkills?: string[];
  preferredQualifications?: string[];
  applicationInstructions: string;
  salaryInformation?: string | null;
  requiredDocuments?: string;
  attachments?: Array<{ id: number; type: string; name: string; mimeType: string; url: string }>;
}
