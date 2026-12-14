import { cn } from '@/shared/lib/cn';

export function Card({ className, interactive = false, as: Component = 'div', ...props }) {
  return (
    <Component
      className={cn(
        'rounded-xl border border-ink-200 bg-white shadow-card',
        interactive && 'transition duration-300 ease-out hover:-translate-y-1 hover:border-brand-200 hover:shadow-raised',
        className,
      )}
      {...props}
    />
  );
}
