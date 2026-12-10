import type { PxToasterHandle, PxToastOptions, PxToastType } from '@/components/ui/px-toaster';

let toaster: PxToasterHandle | null = null;
const pending: PxToastOptions[] = [];

export function attachNotificationsToaster(instance: PxToasterHandle | null) {
  toaster = instance;
  if (!instance) return;
  for (const options of pending.splice(0)) instance.show(options);
}

function notify(type: PxToastType, title: string, description?: string) {
  const options = { type, title, description };
  if (toaster) toaster.show(options);
  else pending.push(options);
}

export const notifications = {
  success: (title: string, description?: string) => notify('success', title, description),
  error: (title: string, description?: string) => notify('error', title, description),
  info: (title: string, description?: string) => notify('info', title, description),
  warning: (title: string, description?: string) => notify('warning', title, description),
};
