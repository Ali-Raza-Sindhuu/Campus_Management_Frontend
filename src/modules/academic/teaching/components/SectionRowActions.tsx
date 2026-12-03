import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui';
import { getApiErrorMessage } from '@/services/apiErrors';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { transitionSection } from '../api/teachingApi';

export function SectionRowActions({
  id,
  status,
  onChanged,
}: {
  id: number;
  status: string;
  onChanged: () => void;
}) {
  const queryClient = useQueryClient();
  const [pendingAction, setPendingAction] = useState<'close' | 'cancel' | null>(null);
  const [error, setError] = useState('');
  const mutation = useMutation({
    mutationFn: (action: 'close' | 'cancel') => transitionSection(id, action),
    onSuccess: async () => {
      setPendingAction(null);
      setError('');
      await queryClient.invalidateQueries({ queryKey: ['academic-sections'] });
      onChanged();
    },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Unable to update section status.')),
  });
  const normalizedStatus = status.toUpperCase();
  const actionTitle = pendingAction === 'cancel' ? 'Cancel section?' : 'Close section?';
  const actionDescription = pendingAction === 'cancel'
    ? 'This section will be cancelled. The server may block cancellation while students are registered.'
    : 'This section will stop accepting registrations.';

  return <>
    {normalizedStatus === 'OPEN' && <>
      <Button size="xs" variant="outline" disabled={mutation.isPending} onClick={() => setPendingAction('close')}>Close</Button>
      <Button size="xs" variant="outline" disabled={mutation.isPending} onClick={() => setPendingAction('cancel')}>Cancel</Button>
    </>}
    {normalizedStatus === 'CLOSED' && <>
      <Button size="xs" variant="outline" disabled title="The backend has no section reopen endpoint.">Open unavailable</Button>
      <Button size="xs" variant="outline" disabled={mutation.isPending} onClick={() => setPendingAction('cancel')}>Cancel</Button>
    </>}
    {normalizedStatus === 'CANCELLED' && <span>Terminal status</span>}
    {error && <span role="alert">{error}</span>}
    <ConfirmDialog
      open={pendingAction !== null}
      title={actionTitle}
      description={actionDescription}
      confirmLabel={mutation.isPending ? 'Saving…' : pendingAction === 'cancel' ? 'Cancel section' : 'Close section'}
      onCancel={() => setPendingAction(null)}
      onConfirm={() => pendingAction && mutation.mutate(pendingAction)}
    />
  </>;
}
