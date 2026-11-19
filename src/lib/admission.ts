import { env } from './env';
import { paths } from '@/routes/paths';

export const INTERNAL_APPLY_PATH: string = paths.admissionsApply;

/** Returns the configured admission portal URL, or the internal placeholder route. */
export function getApplyHref(): string {
  return env.admissionPortalUrl || INTERNAL_APPLY_PATH;
}

export function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}
