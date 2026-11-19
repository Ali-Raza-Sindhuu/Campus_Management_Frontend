import { isDemoMode } from '@/lib/dataMode';
import type { InternationalApplication, InternationalApplicationData } from '@/types/international';
import { demoAdmin, demoInternationalAdmissions } from './providers/demo/demoState';

function requireDemoSupport(): never {
  throw new Error('International application actions are not included in this static demo.');
}

export async function getMyInternationalApplications(): Promise<InternationalApplication[]> {
  if (isDemoMode) return demoInternationalAdmissions.applications();
  return requireDemoSupport();
}

export async function saveInternationalApplication(data: InternationalApplicationData, id?: number): Promise<InternationalApplication> {
  if (isDemoMode) return demoInternationalAdmissions.save(data, id);
  return requireDemoSupport();
}

export async function submitInternationalApplication(id: number): Promise<InternationalApplication> {
  if (isDemoMode) return demoInternationalAdmissions.submit(id);
  return requireDemoSupport();
}

export async function getAdminInternationalApplications(): Promise<InternationalApplication[]> {
  if (isDemoMode) return demoAdmin.internationalApplications();
  return requireDemoSupport();
}

export async function reviewInternationalApplication(
  id: number,
  status: Exclude<InternationalApplication['status'], 'DRAFT'>,
  remarks: string,
  equivalenceStatus: string,
): Promise<void> {
  if (isDemoMode) { demoAdmin.reviewInternationalApplication(id, status, remarks, equivalenceStatus); return; }
  return requireDemoSupport();
}
