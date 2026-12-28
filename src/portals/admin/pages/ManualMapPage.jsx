import { hasPermission, useMe } from '@/features/identity/queries';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { SystemMap } from '@/features/manual/components/SystemMap';
import { useManualUrl } from '@/features/manual/useManualUrl';

/** A-982 System flow — docs/13 §15: one map of the modules and four stories that walk across it. */
export default function ManualMapPage() {
  const { params, go } = useManualUrl();
  const { data: me } = useMe();
  return (
    <ManualShell slug="system-flow" title="System flow">
      {({ system }) => <SystemMap map={system} story={system.stories.find((story) => story.id === params.get('story'))} onStory={(story) => go({ story })} canNavigate={hasPermission(me, 'manual.modules-flows.view')} />}
    </ManualShell>
  );
}
