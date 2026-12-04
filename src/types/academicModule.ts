export interface AcademicListResponse<T> {
  success: boolean;
  message: string;
  data: { items: T[]; meta: { page: number; pageSize: number; total: number } };
}

export interface AcademicRecord {
  id: number;
  [key: string]: unknown;
}

export type AcademicDashboardRow = Record<string, string | number | null>;

export interface AcademicDashboardAlerts {
  sectionsOverCapacity: { count: number };
  offeringsWithoutInstructor: Array<{ offering_id: number; section_code: string }>;
  timetableClashes: Array<{
    first_slot_id: number;
    second_slot_id: number;
    day_of_week: string;
    start_time: string;
    end_time: string;
  }>;
  registrationWindowsClosingWithin48Hours: Array<{ id: number; term_id: number; closes_at: string }>;
}

export interface AcademicDashboardData {
  summary: Record<string, number>;
  enrollmentByFaculty: AcademicDashboardRow[];
  registrationProgress: AcademicDashboardRow[];
  seatUtilizationByDepartment: AcademicDashboardRow[];
  gradeDistributionLastPublishedTerm: AcademicDashboardRow[];
  programIntakeVersusApplications: AcademicDashboardRow[];
  actionQueue: Record<string, number>;
  upcomingCalendarDates: Array<{ title: string; starts_at: string; ends_at?: string }>;
  alerts: AcademicDashboardAlerts;
  recentActivity: AcademicDashboardRow[];
}

export interface AcademicEnvelope<T> { success: boolean; message: string; data: T; }
