import { useCallback } from 'react';
import { PxToaster, type PxToasterHandle } from '@/components/ui/px-toaster';
import { attachNotificationsToaster } from '@/shared/ui/notifications';

export function NotificationToaster() {
  const attach = useCallback((instance: PxToasterHandle | null) => {
    attachNotificationsToaster(instance);
  }, []);

  return <PxToaster ref={attach} position="top-right" className="font-sans" />;
}
