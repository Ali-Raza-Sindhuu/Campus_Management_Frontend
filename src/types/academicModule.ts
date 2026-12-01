export interface AcademicListResponse<T> {
  success: boolean;
  message: string;
  data: { items: T[]; meta: { page: number; pageSize: number; total: number } };
}

export interface AcademicRecord {
  id: number;
  [key: string]: unknown;
}

export interface AcademicDashboardData {
  summary: Record<string, number>;
  enrollmentByFaculty: Array<Record<string, string | number | null>>;
  registrationProgress: Array<Record<string, string | number>>;
  seatUtilizationByDepartment: Array<Record<string, string | number | null>>;
  gradeDistributionLastPublishedTerm: Array<Record<string, string | number>>;
  programIntakeVersusApplications: Array<Record<string, string | number>>;
  actionQueue: Record<string, number>;
  upcomingCalendarDates: Array<Record<string, string>>;
  alerts: Record<string, unknown>;
  recentActivity: Array<Record<string, string | number | null>>;
}

export interface AcademicEnvelope<T> { success: boolean; message: string; data: T; }
