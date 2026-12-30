import { hasPermission, useMe } from '@/features/identity/queries';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { chosenFlow, ModulesFlowView } from '@/features/manual/components/ModulesFlowView';
import { useManualUrl } from '@/features/manual/useManualUrl';
import { plural } from '@/shared/lib/format';

/** A-983 Modules flows — docs/13 §15: prepare, take action, review, continue, for every function. */
export default function ManualFlowsPage() {
  const { params, go } = useManualUrl(); const { data: me } = useMe();
  const choices = (data) => {
    const { module, features, feature } = chosenFlow(data, params);
    return [
      { label: feature.name, note: '1 sheet', name: `flow-${feature.name}`, options: { features: [feature] } },
      ...(features.length > 1 ? [{ label: `All of ${module}`, note: plural(features.length, 'sheet'), name: `flows-${module}`, options: { features } }] : []),
      { label: 'All modules', note: plural(data.features.length, 'sheet'), name: 'modules-flows', options: {} },
    ];
  };
  return (
    <ManualShell slug="modules-flows" pdf={choices}>
      {(data) => <ModulesFlowView data={data} params={params} go={go} can={{ guide: hasPermission(me, 'manual.system-features-details.view'), live: (feature) => Boolean(feature.path) && hasPermission(me, feature.permission) }} />}
    </ManualShell>
  );
}
