/** Shared typography helpers; interactive visual styles come from components/ui. */
import { fontFamilyClass } from '@/styles/tokens';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';

export const displayFont = fontFamilyClass;
export const bodyFont = fontFamilyClass;

/** Anchor CTAs reuse the UI button variants while preserving the pill-shaped website treatment. */
export const ctaPrimary = cn(
  buttonVariants({ variant: 'primary', size: 'md' }),
  'rounded-full px-5 py-2.5 text-sm font-medium'
);

export const ctaSecondary = cn(
  buttonVariants({ variant: 'secondary', size: 'md' }),
  'rounded-full px-5 py-2.5 text-sm font-medium'
);
