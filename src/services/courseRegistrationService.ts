import { localDataClient } from './localDataClient';

export interface SectionOffering {
  id: number;
  offeringId: number;
  sectionCode: string;
  capacity: number;
  status: string;
  enrolledCount: number;
  waitlistCount: number;
  availableSeats: number;
}

export interface CourseOfferingItem {
  id: number;
  courseId: number;
  semesterId: number;
  offeringPurpose: string;
  status: string;
  course: {
    id: number;
    code: string;
    name: string;
    creditHours: number;
  };
  sections: SectionOffering[];
}

export interface StudentRegistrationItem {
  id: number;
  studentUserId: number;
  semesterId: number;
  courseId: number;
  sectionId: number;
  status: 'REGISTERED' | 'WAITLISTED' | 'DROPPED' | 'WITHDRAWN' | 'COMPLETED' | 'FAILED';
  registrationType: string;
  credits: number;
  waitlistPosition?: number | null;
  grade?: string | null;
  gradePoints?: number | null;
  isPassing: boolean;
  course: {
    id: number;
    code: string;
    name: string;
    creditHours: number;
  };
  section: {
    id: number;
    sectionCode: string;
  };
}

export const courseRegistrationService = {
  async getRegistrationOfferings(semesterId: number): Promise<CourseOfferingItem[]> {
    const response = await localDataClient.get<{ success: boolean; data: CourseOfferingItem[] }>(
      '/student/registration/offerings',
      { params: { semesterId } },
    );
    return response.data.data;
  },

  async getStudentRegistrations(semesterId?: number): Promise<StudentRegistrationItem[]> {
    const response = await localDataClient.get<{ success: boolean; data: StudentRegistrationItem[] }>(
      '/student/registrations',
      { params: semesterId ? { semesterId } : {} },
    );
    return response.data.data;
  },

  async registerCourse(offeringId: number, sectionId: number, allowWaitlist = true) {
    const response = await localDataClient.post<{ success: boolean; message?: string; data?: unknown }>('/student/registrations', {
      offeringId,
      sectionId,
      allowWaitlist,
    });
    return response.data;
  },

  async dropCourse(registrationId: number) {
    const response = await localDataClient.delete<{ success: boolean; message?: string; data?: unknown }>(`/student/registrations/${registrationId}`);
    return response.data;
  },

  async getCompletionCheck() {
    const response = await localDataClient.get<{ success: boolean; data: any }>('/student/completion-check');
    return response.data.data;
  },

  async getProgressions() {
    const response = await localDataClient.get<{ success: boolean; data: any }>('/student/progressions');
    return response.data.data;
  },
};
