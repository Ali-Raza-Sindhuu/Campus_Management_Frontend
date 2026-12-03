import { env } from './env';
import { paths } from '@/routes/paths';

export const INTERNAL_APPLY_PATH: string = paths.student.register;

/** Returns the configured admission portal URL, or the internal account-registration route. */
export function getApplyHref(): string {
  return env.admissionPortalUrl || INTERNAL_APPLY_PATH;
}

export function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}
