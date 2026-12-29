import { hasPermission, useMe } from '@/features/identity/queries';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { SystemFlow } from '@/features/manual/components/SystemFlow';
import { useManualUrl } from '@/features/manual/useManualUrl';

/** A-982 System flow — docs/13 §15: the campus from above, with four walks through it. */
export default function ManualMapPage() {
  const { params, go } = useManualUrl();
  const { data: me } = useMe();
  return (
    <ManualShell slug="system-flow">
      {({ system }) => <SystemFlow map={system} story={system.stories.find((story) => story.id === params.get('story'))} onStory={(story) => go({ story })} canNavigate={hasPermission(me, 'manual.modules-flows.view')} />}
    </ManualShell>
  );
}
