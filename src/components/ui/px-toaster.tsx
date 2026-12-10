import * as React from 'react';
import { CheckCircle2, Info, TriangleAlert, XCircle, type LucideIcon } from 'lucide-react';
import { prefersReducedMotion } from '@/components/ui/px-toaster-utils/motion';
import type { StatusTone } from '@/components/ui/px-toaster-utils/pixel-font';
import { cn } from '@/lib/utils';

export type PxToastType = StatusTone;
export type PxToasterPosition = 'bottom-right' | 'bottom-left' | 'top-right';

export interface PxToastAction {
  label: string;
  onClick?: () => void;
}

export interface PxToastOptions {
  title?: React.ReactNode;
  description?: React.ReactNode;
  type?: PxToastType;
  duration?: number;
  action?: PxToastAction;
}

export interface PxToasterHandle {
  show(toast?: PxToastOptions): number;
  dismiss(id: number): void;
}

export interface PxToasterProps extends Omit<React.ComponentProps<'div'>, 'ref' | 'children'> {
  position?: PxToasterPosition;
  max?: number;
  onShow?: (id: number, type: PxToastType) => void;
  onDismiss?: (id: number) => void;
}

interface ToastRecord {
  id: number;
  type: PxToastType;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: PxToastAction;
  leaving: boolean;
}

interface ToastTimer {
  duration: number;
  remaining: number;
  startedAt: number | null;
  timeout: number;
}

const DEFAULT_DURATION = 4500;
const EXIT_MS = 320;

const TOAST_ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: TriangleAlert,
  info: Info,
} satisfies Record<PxToastType, LucideIcon>;

const TOAST_ICON_COLORS: Record<PxToastType, string> = {
  success: 'text-emerald-600',
  error: 'text-rose-600',
  warning: 'text-amber-600',
  info: 'text-primary',
};

function isToastType(type: unknown): type is PxToastType {
  return type === 'success' || type === 'error' || type === 'warning' || type === 'info';
}

const POSITION_CLASSES: Record<PxToasterPosition, string> = {
  'bottom-right': 'right-4 bottom-[calc(16px+env(safe-area-inset-bottom,0px))]',
  'bottom-left': 'left-4 bottom-[calc(16px+env(safe-area-inset-bottom,0px))]',
  'top-right': 'right-4 top-[calc(16px+env(safe-area-inset-top,0px))]',
};

export const PxToaster = React.forwardRef<PxToasterHandle, PxToasterProps>(function PxToaster(
  { position, max = 4, onShow, onDismiss, className, ...props },
  ref,
) {
  const [toasts, setToasts] = React.useState<ToastRecord[]>([]);
  const list = React.useRef<ToastRecord[]>([]);
  const timers = React.useRef(new Map<number, ToastTimer>());
  const removals = React.useRef(new Map<number, number>());
  const nodes = React.useRef(new Map<number, HTMLLIElement>());
  const regionRef = React.useRef<HTMLDivElement>(null);
  const sequence = React.useRef(0);
  const hovered = React.useRef(false);
  const focused = React.useRef(false);
  const [paused, setPaused] = React.useState(false);
  const settings = React.useRef({ max, onShow, onDismiss });

  React.useEffect(() => {
    settings.current = { max, onShow, onDismiss };
  });

  const commit = React.useCallback((next: ToastRecord[]) => {
    list.current = next;
    setToasts(next);
  }, []);

  const scheduleRemoval = React.useCallback(
    (id: number) => {
      const removal = window.setTimeout(
        () => {
          removals.current.delete(id);
          timers.current.delete(id);
          commit(list.current.filter((item) => item.id !== id));
        },
        prefersReducedMotion() ? 0 : EXIT_MS,
      );
      removals.current.set(id, removal);
    },
    [commit],
  );

  const releaseFocus = React.useCallback((id: number) => {
    if (!nodes.current.get(id)?.contains(document.activeElement)) return;
    const others = list.current.filter((item) => !item.leaving && item.id !== id);
    const neighbour = others.find((item) => item.id > id) ?? others.filter((item) => item.id < id).pop();
    const close =
      neighbour &&
      nodes.current
        .get(neighbour.id)
        ?.querySelector<HTMLElement>('[data-slot="px-toaster-close"]');
    (close || regionRef.current)?.focus();
  }, []);

  const dismiss = React.useCallback(
    (id: number) => {
      const toast = list.current.find((item) => item.id === id);
      if (!toast || toast.leaving) return;
      releaseFocus(id);
      const timer = timers.current.get(id);
      if (timer) stopTimer(timer);
      commit(list.current.map((item) => (item.id === id ? { ...item, leaving: true } : item)));
      scheduleRemoval(id);
      settings.current.onDismiss?.(id);
    },
    [commit, releaseFocus, scheduleRemoval],
  );

  const startTimer = React.useCallback(
    (id: number) => {
      const timer = timers.current.get(id);
      if (!timer || timer.duration <= 0 || timer.startedAt !== null) return;
      timer.startedAt = performance.now();
      timer.timeout = window.setTimeout(() => dismiss(id), Math.max(0, timer.remaining));
    },
    [dismiss],
  );

  const syncPause = React.useCallback(() => {
    const paused = hovered.current || focused.current;
    for (const toast of list.current) {
      const timer = timers.current.get(toast.id);
      if (!timer || toast.leaving) continue;
      if (paused) stopTimer(timer);
      else startTimer(toast.id);
    }
  }, [startTimer]);

  const show = React.useCallback(
    (options: PxToastOptions = {}) => {
      const type = isToastType(options.type) ? options.type : 'info';
      const id = ++sequence.current;
      const duration = options.duration ?? DEFAULT_DURATION;
      timers.current.set(id, {
        duration,
        remaining: duration,
        startedAt: null,
        timeout: 0,
      });
      commit([
        ...list.current,
        {
          id,
          type,
          title: options.title,
          description: options.description,
          action: options.action,
          leaving: false,
        },
      ]);
      if (!hovered.current && !focused.current) startTimer(id);
      const live = list.current.filter((item) => !item.leaving);
      if (live.length > Math.max(1, settings.current.max)) dismiss(live[0].id);
      settings.current.onShow?.(id, type);
      return id;
    },
    [commit, dismiss, startTimer],
  );

  React.useImperativeHandle(ref, () => ({ show, dismiss }), [show, dismiss]);

  React.useEffect(() => {
    for (const toast of list.current) {
      if (toast.leaving) {
        if (!removals.current.has(toast.id)) scheduleRemoval(toast.id);
      } else if (!hovered.current && !focused.current) {
        startTimer(toast.id);
      }
    }
    const pendingTimers = timers.current;
    const pendingRemovals = removals.current;
    return () => {
      pendingTimers.forEach(stopTimer);
      pendingRemovals.forEach((removal) => window.clearTimeout(removal));
      pendingRemovals.clear();
    };
  }, [scheduleRemoval, startTimer]);

  const register = React.useCallback(
    (id: number, node: HTMLLIElement | null) => {
      if (node) nodes.current.set(id, node);
      else nodes.current.delete(id);
    },
    [],
  );

  return (
    <div
      data-slot="px-toaster"
      data-position={position}
      className={cn(
        'block text-foreground',
        position && 'pointer-events-none fixed z-[1000] w-[min(360px,calc(100vw-32px))]',
        position && POSITION_CLASSES[position],
        className,
      )}
      {...props}
    >
      <div
        ref={regionRef}
        role="region"
        aria-label="Notifications"
        tabIndex={-1}
        className="relative outline-none"
        onPointerEnter={() => {
          hovered.current = true;
          setPaused(true);
          syncPause();
        }}
        onPointerLeave={() => {
          hovered.current = false;
          setPaused(focused.current);
          syncPause();
        }}
        onFocus={() => {
          focused.current = true;
          setPaused(true);
          syncPause();
        }}
        onBlur={(event) => {
          if (event.currentTarget.contains(event.relatedTarget)) return;
          focused.current = false;
          setPaused(hovered.current);
          syncPause();
        }}
      >
        <ol aria-live="polite" className="m-0 flex list-none flex-col gap-2 p-0">
          {toasts.map((toast) => (
            <Toast
              key={toast.id}
              toast={toast}
              register={register}
              onDismiss={dismiss}
              duration={timers.current.get(toast.id)?.duration ?? 0}
              paused={paused}
            />
          ))}
        </ol>
      </div>
    </div>
  );
});

function stopTimer(timer: ToastTimer) {
  if (timer.startedAt === null) return;
  window.clearTimeout(timer.timeout);
  timer.remaining -= performance.now() - timer.startedAt;
  timer.startedAt = null;
}

const ENTER_KEYFRAMES: Keyframe[] = [
  { opacity: 0, transform: 'translateY(10px) scale(.98)' },
  { opacity: 1, transform: 'translateY(0) scale(1)' },
];

function Toast({
  toast,
  register,
  onDismiss,
  duration,
  paused,
}: {
  toast: ToastRecord;
  register: (id: number, node: HTMLLIElement | null) => void;
  onDismiss: (id: number) => void;
  duration: number;
  paused: boolean;
}) {
  const node = React.useRef<HTMLLIElement>(null);
  const { id, type, title, description, action, leaving } = toast;
  const Icon = TOAST_ICONS[type];

  React.useLayoutEffect(() => {
    const element = node.current;
    if (!element) return;
    element.inert = leaving;
    register(id, element);
    if (!leaving && !prefersReducedMotion() && typeof element.animate === 'function') {
      element.animate(ENTER_KEYFRAMES, {
        duration: 280,
        easing: 'cubic-bezier(.22,1,.36,1)',
      });
    }
    return () => register(id, null);
  }, [id, leaving, register]);

  return (
    <li
      ref={node}
      data-state={leaving ? 'closed' : 'open'}
      data-type={type}
      aria-hidden={leaving}
      className={cn(
        'pointer-events-auto relative grid max-h-[140px] grid-cols-[20px_1fr_auto] items-start gap-2.5 overflow-hidden rounded-xl border border-border bg-card pt-3 pr-2.5 pb-3.5 pl-3 shadow-[0_12px_28px_-16px_rgba(0,0,0,.5)]',
        '[transition:opacity_.24s_ease,transform_.32s_cubic-bezier(.22,1,.36,1),margin_.32s_ease,max-height_.32s_ease,padding_.32s_ease] motion-reduce:transition-none',
        leaving && '-mb-2 max-h-0 [transform:translateX(12px)] pt-0 pb-0 opacity-0',
      )}
    >
      <Icon data-slot="px-toast-status-icon" className={cn('mt-0.5 size-[18px]', TOAST_ICON_COLORS[type])} aria-hidden="true" />
      <span className="grid min-w-0 gap-[2px]">
        <b className="text-[13.5px] font-semibold">{title}</b>
        {description ? <span className="text-[12.5px] text-muted-foreground">{description}</span> : null}
      </span>
      <span className="flex items-center gap-1">
        {action ? (
          <button
            type="button"
            onClick={() => {
              action.onClick?.();
              onDismiss(id);
            }}
            className={cn(
              'inline-flex h-[26px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-[9px] font-[inherit] text-[12px] font-medium whitespace-nowrap text-foreground select-none hover:bg-muted',
              '[transition:transform_.15s_cubic-bezier(.2,.8,.2,1),background-color_.2s,border-color_.2s,color_.2s] active:[transform:scale(.95)]',
              'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary focus-visible:outline-solid',
            )}
          >
            {action.label}
          </button>
        ) : null}
        <button
          type="button"
          data-slot="px-toaster-close"
          aria-label="Dismiss"
          onClick={() => onDismiss(id)}
          className="grid size-6 cursor-pointer place-items-center rounded-md border-0 bg-transparent p-0 text-muted-foreground outline-none select-none hover:bg-foreground/8 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary focus-visible:outline-solid"
        >
          <svg
            viewBox="0 0 12 12"
            aria-hidden="true"
            className="size-[11px] fill-none stroke-current [stroke-width:1.8] [stroke-linecap:round]"
          >
            <path d="M3 3l6 6M9 3l-6 6" />
          </svg>
        </button>
      </span>
      {duration > 0 ? (
        <span data-slot="px-toast-progress" aria-hidden="true" className="px-toast-progress-track">
          <span
            className={cn('px-toast-progress-dots', `px-toast-progress-${type}`)}
            style={{
              animationDuration: `${duration}ms`,
              animationPlayState: paused || leaving ? 'paused' : 'running',
            }}
          />
        </span>
      ) : null}
    </li>
  );
}

export default PxToaster;
