import { hasPermission, useMe } from '@/features/identity/queries';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { SystemFlow } from '@/features/manual/components/SystemFlow';
import { useManualUrl } from '@/features/manual/useManualUrl';

/** A-982 System flow — docs/13 §15: the modules, what moves between them, and four journeys along the roads. */
export default function ManualMapPage() {
  const { params, go } = useManualUrl();
  const { data: me } = useMe();
  return (
    <ManualShell slug="system-flow" pdf={() => [{ label: 'System flow', name: 'system-flow' }]}>
      {({ system }) => <SystemFlow map={system} story={system.stories.find((story) => story.id === params.get('story'))} onStory={(story) => go({ story }, { replace: true })} canNavigate={hasPermission(me, 'manual.modules-flows.view')} />}
    </ManualShell>
  );
}
