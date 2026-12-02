import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface FormSectionProps {
  title: string;
  children: ReactNode;
  className?: string;
}

export function FormSection({ title, children, className }: FormSectionProps) {
  return (
    <fieldset className={cn('mb-5 min-w-0 border-0 p-0 last:mb-0', className)}>
      <legend className="mb-3 p-0 text-sm font-medium leading-5 text-ink">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}
