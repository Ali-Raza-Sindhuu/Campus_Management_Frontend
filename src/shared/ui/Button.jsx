import { forwardRef } from 'react';
import { Slot } from 'radix-ui';
import { Loader2 } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

/** Button variants and sizes — docs/10-DESIGN_SYSTEM.md §5.1. */
const variants = {
  primary: 'bg-brand-600 text-white shadow-xs hover:bg-brand-700 active:bg-brand-800 active:translate-y-px',
  secondary: 'bg-white text-ink-800 border border-ink-300 shadow-xs hover:bg-ink-50 hover:border-ink-400 active:bg-ink-100',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100 active:bg-brand-200',
  ghost: 'bg-transparent text-ink-700 hover:bg-ink-100 active:bg-ink-200',
  danger: 'bg-danger-700 text-white shadow-xs hover:bg-danger-800',
  link: 'bg-transparent text-brand-600 underline-offset-4 hover:underline hover:text-brand-700 px-0 h-auto',
  'public-cta': 'rounded-full bg-brand-600 text-white font-display shadow-raised hover:bg-brand-700 hover:shadow-overlay',
  'public-outline': 'rounded-full border-[1.5px] border-brand-600 text-brand-700 font-display hover:bg-brand-600 hover:text-white',
  'public-outline-light': 'rounded-full border-[1.5px] border-white/80 text-white font-display hover:bg-white hover:text-brand-800',
};

const sizes = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 [&_svg]:size-4',
  md: 'h-10 px-4 text-sm gap-2 [&_svg]:size-[18px]',
  lg: 'h-12 px-5 text-[15px] gap-2 [&_svg]:size-5',
  xl: 'h-[52px] px-7 text-base gap-2.5 [&_svg]:size-5',
  'icon-sm': 'size-8 [&_svg]:size-4',
  'icon-md': 'size-10 [&_svg]:size-[18px]',
};

/**
 * @param {{ variant?: keyof variants, size?: keyof sizes, loading?: boolean, asChild?: boolean }} props
 */
export const Button = forwardRef(function Button({ variant = 'primary', size = 'md', loading = false, asChild = false, className, children, disabled, ...props }, ref) {
  const Component = asChild ? Slot.Root : 'button';
  return (
    <Component
      ref={ref}
      className={cn(
        'group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md font-semibold transition-all duration-150 ease-out',
        'focus-visible:outline-none focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none',
        variants[variant],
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
