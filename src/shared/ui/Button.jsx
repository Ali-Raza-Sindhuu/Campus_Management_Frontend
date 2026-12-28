import { forwardRef } from 'react';
import { Slot } from 'radix-ui';
import { Loader2 } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { usePermission } from '../lib/permission';

/** Button variants and sizes — docs/10-DESIGN_SYSTEM.md §5.1. */
const variants = {
  primary: 'bg-brand-600 text-night-0 hover:bg-brand-700 active:translate-y-px',
  secondary: 'bg-white text-ink-800 border border-ink-300 hover:border-ink-500 hover:text-ink-900 active:bg-ink-100',
  soft: 'bg-ink-100 text-ink-900 hover:bg-ink-200 active:bg-ink-300',
  ghost: 'bg-transparent text-ink-700 hover:bg-ink-100 active:bg-ink-200',
  danger: 'bg-danger-700 text-white hover:brightness-90',
  link: 'bg-transparent text-brand-600 underline-offset-4 hover:underline hover:text-brand-700 px-0 h-auto',
  /* Public website only (docs/10 §13): square, one flat colour, never a shadow. */
  'public-cta': 'bg-brand-600 text-night-0 font-semibold hover:bg-ink-900 active:translate-y-px',
  'public-light': 'bg-night-0 text-brand-600 font-semibold hover:bg-night-950 hover:text-white active:translate-y-px',
  'public-outline': 'border border-ink-900 bg-white text-ink-900 font-semibold hover:bg-ink-900 hover:text-white',
  'public-outline-light': 'border border-white/60 text-white font-semibold hover:border-white hover:bg-white hover:text-ink-950',
};

const sizes = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 [&_svg]:size-4',
  md: 'h-9 px-3.5 text-[13.5px] gap-2 [&_svg]:size-4',
  lg: 'h-11 px-5 text-[15px] gap-2 [&_svg]:size-5',
  xl: 'h-[52px] px-7 text-base gap-2.5 [&_svg]:size-5',
  'icon-sm': 'size-8 [&_svg]:size-4',
  'icon-md': 'size-9 [&_svg]:size-4',
};

/** A button that cannot be pressed is plain grey, never a pale copy of its colour. */
const off = (variant) => (['primary', 'danger', 'soft', 'public-cta'].includes(variant) ? 'disabled:bg-ink-200 disabled:text-ink-500' : 'disabled:border-ink-200 disabled:text-ink-400');

/**
 * `can`: the permission this button needs; without it the button is not shown.
 * @param {{ variant?: keyof variants, size?: keyof sizes, loading?: boolean, asChild?: boolean, can?: string }} props
 */
export const Button = forwardRef(function Button({ variant = 'primary', size = 'md', loading = false, asChild = false, can, className, children, disabled, ...props }, ref) {
  const allowed = usePermission();
  if (can && !allowed(can)) return null;
  const Component = asChild ? Slot.Root : 'button';
  return (
    <Component
      ref={ref}
      className={cn(
        'group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md font-medium transition-all duration-150 ease-out',
        'focus-visible:outline-none focus-visible:shadow-focus disabled:pointer-events-none',
        variants[variant],
        !loading && off(variant),
        sizes[size],
        className,
      )}
      disabled={asChild ? undefined : disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? children : (
        <>
          {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
          {children}
        </>
      )}
    </Component>
  );
});
