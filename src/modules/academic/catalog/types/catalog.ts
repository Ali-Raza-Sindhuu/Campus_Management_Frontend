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
}

export interface CatalogSlugRedirect {
  redirectTo: string;
}

export interface PublicProgramListItem {
  slug: string;
  name: string;
  code: string;
  short_name: string | null;
  academic_level: string | null;
  degree_level_name: string | null;
  study_mode: string | null;
  description: string | null;
  application_open_date: string | null;
  application_close_date: string | null;
  intake_term: string | null;
}

export interface PublicProgramDetail {
  title: string;
  slug: string;
  summary: string | null;
  description: string | null;
  highlights: Array<{ title: string; text: string }> | null;
  career_outcomes: string[] | null;
  faqs: Array<{ question: string; answer: string; position: number }> | null;
  seo_title: string | null;
  seo_description: string | null;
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
