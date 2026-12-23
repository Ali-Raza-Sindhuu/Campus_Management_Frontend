import { Dialog as Primitive } from 'radix-ui';
import { X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

/** `locked`: closes only through its own buttons (no X, Escape or click outside). */
export function Dialog({ open, onOpenChange, title, description, children, className, locked = false }) {
  return (
    <Primitive.Root open={open} onOpenChange={onOpenChange}>
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-50 bg-ink-900/50 backdrop-blur-[2px] data-[state=open]:animate-[fade-in_200ms_ease-out]" />
        <Primitive.Content {...(locked ? { onEscapeKeyDown: (event) => event.preventDefault(), onInteractOutside: (event) => event.preventDefault() } : {})} className={cn('fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-white p-6 shadow-overlay text-sm focus:outline-none data-[state=open]:animate-[dialog-in_250ms_var(--ease-out-soft)] sm:p-7', className)}>
          <Primitive.Title className="pr-10 text-[17px] font-semibold text-ink-900">{title}</Primitive.Title>
          {description ? <Primitive.Description className="mt-1 text-sm text-ink-500">{description}</Primitive.Description> : <Primitive.Description className="sr-only">{title}</Primitive.Description>}
          <div className="mt-5">{children}</div>
          {!locked && <Primitive.Close className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full text-ink-500 transition hover:bg-ink-100 hover:text-ink-900" aria-label="Close">
            <X className="size-5" aria-hidden="true" />
          </Primitive.Close>}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
