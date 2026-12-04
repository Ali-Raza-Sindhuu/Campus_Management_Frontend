export type ApplyDisabledReason =
  | 'NO_PUBLISHED_INTAKE'
  | 'APPLICATION_WINDOW_NOT_OPEN'
  | 'APPLICATION_WINDOW_CLOSED'
  | 'NO_SEATS_AVAILABLE'
  | 'INTAKE_CLOSED';

export interface ApplyTarget {
  url: string;
  programId: number;
  offeringId: number;
  intakeId: number;
}

export interface CatalogSlugRedirect {
  redirectTo: string;
}

export interface PublicProgramListItem {
  program_id: number;
  slug: string;
  name: string;
  page_title: string | null;
  summary: string | null;
  code: string;
  short_name: string | null;
  academic_level: string | null;
  degree_level_name: string | null;
  study_mode: string | null;
  description: string | null;
  banner_url: string | null;
  faculty: string | null;
  duration: string | null;
  intake_term: string | null;
}

export interface ProgramOffering {
  id: number;
  program_id: number;
  intake_semester_id: number;
  seats: number;
  application_open_date: string;
  application_close_date: string;
  fee_amount: number | null;
  mode: string;
  eligibility_text: string | null;
  status: 'DRAFT' | 'ACADEMIC_REVIEW' | 'MARKETING_REVIEW' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED';
}

export interface CatalogPageRecord {
  id: number;
  targetType: 'PROGRAM' | 'COURSE';
  targetId: number;
  target: { id: number; code: string; name: string } | null;
  slug: string;
  title: string | null;
  summary: string | null;
  description: string | null;
  highlights: Array<{ title: string; text: string }> | null;
  careerOutcomes: string[] | null;
  faqs: Array<{ question: string; answer: string; position: number }> | null;
  bannerFile: { id: number; originalName: string; mimeType: string; sizeBytes: number; url: string } | null;
  seoTitle: string | null;
  seoDescription: string | null;
  isShortCourse: boolean;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export interface CatalogPageList<T> {
  rows: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface MissingCatalogTargets {
  programs: Array<{ id: number; code: string; name: string; shortName: string | null }>;
  shortCourses: Array<{ id: number; code: string; name: string; creditHours: number }>;
  offeringsInReviewWithoutPublishedPage: Array<{ programId: number; code: string; name: string; status: string }>;
}

export interface PublicProgramDetail {
  programId: number;
  title: string | null;
  slug: string;
  summary: string | null;
  description: string | null;
  highlights: Array<{ title: string; text: string }> | null;
  career_outcomes: string[] | null;
  faqs: Array<{ question: string; answer: string; position: number }> | null;
  seo_title: string | null;
  seo_description: string | null;
  bannerUrl: string | null;
  intakes: Array<{ id: number; name: string }>;
  name: string;
  code: string;
  short_name: string | null;
  academic_level: string | null;
  degree_level_name: string | null;
  study_mode: string | null;
  curriculum: Array<{
    semester_number: number;
    semester_name: string;
    course_code: string;
    course_name: string;
    credit_hours: number;
    classification: string;
  }>;
  applyTarget: ApplyTarget | null;
  applyDisabledReason: ApplyDisabledReason | null;
}

export interface PublicShortCourse {
  slug: string;
  title: string;
  summary: string | null;
  description: string | null;
  highlights: Array<{ title: string; text: string }> | null;
  careerOutcomes: string[] | null;
  faqs: Array<{ question: string; answer: string; position: number }> | null;
  bannerUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  course: {
    code: string;
    name: string;
    creditHours: number;
    courseType: string;
    category: string | null;
    department: string | null;
  };
}

export interface PublicCatalogPage<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export type PublicProgramResult = PublicProgramDetail | CatalogSlugRedirect;
export type PublicShortCourseResult = PublicShortCourse | CatalogSlugRedirect;
