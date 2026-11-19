import { programmes as demoProgrammes } from '@/data/programmes';
import { scholarships as demoScholarships } from '@/data/scholarships';
import type { Programme, Scholarship } from '@/types/university';

export interface PublicDepartment {
  id: number;
  name: string;
  code: string;
  description: string | null;
}

/** Public website content is intentionally served from local static data. */
export async function getPublicDepartments(): Promise<PublicDepartment[]> {
  const names = [...new Set(demoProgrammes.map((program) => program.faculty))];
  return names.map((name, index) => ({
    id: index + 1,
    name,
    code: name.split(/\s+/).map((part) => part[0]).join('').slice(0, 5).toUpperCase(),
    description: `${name} academic department`,
  }));
}

export async function getPublicPrograms(): Promise<Programme[]> {
  return demoProgrammes.map((program) => ({ ...program }));
}

export async function getPublicScholarships(): Promise<Scholarship[]> {
  return demoScholarships.map((scholarship) => ({ ...scholarship }));
}
