import { cn } from '@/shared/lib/cn';

export function Card({ className, interactive = false, as: Component = 'div', ...props }) {
  return (
    <Component
      className={cn(
        'rounded-2xl border border-ink-200 bg-white shadow-xs',
        interactive && 'transition duration-200 ease-out hover:border-ink-300 hover:shadow-card',
        className,
      )}
      {...props}
    />
  );
}
