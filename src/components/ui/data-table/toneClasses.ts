import type { Tone } from './types';

/** Shared tone -> Tailwind class lookups so StatCard/StatusBadge/ProgressBar
 * all read from one place and stay visually consistent. */
export const toneDot: Record<Tone, string> = {
  neutral: 'bg-neutral',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  primary: 'bg-primary',
};

export const toneText: Record<Tone, string> = {
  neutral: 'text-neutral',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  info: 'text-info',
  primary: 'text-primary',
};

export const toneSoftBg: Record<Tone, string> = {
  neutral: 'bg-neutral-soft',
  success: 'bg-success-soft',
  warning: 'bg-warning-soft',
  danger: 'bg-danger-soft',
  info: 'bg-info-soft',
  primary: 'bg-primary-soft',
};

export const toneBar: Record<Tone, string> = {
  neutral: 'bg-neutral',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  primary: 'bg-primary',
};
