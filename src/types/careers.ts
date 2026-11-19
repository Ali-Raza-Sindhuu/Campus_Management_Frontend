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
  positionType: PositionType;
  employmentType: EmploymentType;
  location: string;
  /** ISO date (YYYY-MM-DD). The vacancy accepts applications through this date inclusive. */
  deadline: string;
  overview: string;
  responsibilities: string[];
  qualifications: string[];
  experience: string[];
  preferredQualifications?: string[];
  applicationInstructions: string;
}
