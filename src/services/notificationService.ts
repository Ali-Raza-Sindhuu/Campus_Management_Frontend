import { isDemoMode } from '@/lib/dataMode';
import type { NotificationSettings } from '@/types/notifications';
import { demoAdmin } from './providers/demo/demoState';

export async function getNotificationSettings(): Promise<NotificationSettings> {
  if (isDemoMode) return demoAdmin.notificationSettings();
  throw new Error('Notification settings are not included in this static demo.');
}

export async function saveNotificationSettings(settings: NotificationSettings): Promise<void> {
  if (isDemoMode) { demoAdmin.updateNotificationSettings(settings); return; }
  throw new Error('Notification settings are not included in this static demo.');
}
