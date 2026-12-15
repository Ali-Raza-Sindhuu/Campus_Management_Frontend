import { forwardRef } from 'react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { cn } from '@/shared/lib/cn';

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;

export const PopoverContent = forwardRef(function PopoverContent(
  { className, align = 'start', sideOffset = 6, ...props },
  ref,
) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={ref}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={{ top: 72, bottom: 12, left: 12, right: 12 }}
        className={cn(
          'z-50 w-auto rounded-md border border-ink-200 bg-white p-3 text-ink-900 shadow-overlay outline-none data-[state=open]:animate-[fade-in_120ms_ease-out]',
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
});
