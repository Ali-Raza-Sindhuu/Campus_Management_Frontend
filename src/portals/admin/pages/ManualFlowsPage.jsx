import { useCallback } from 'react';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { Floors, Rooms, Skyline } from '@/features/manual/components/Rooms';
import { useManualUrl } from '@/features/manual/useManualUrl';

/** The open building: its floors at the left, the rooms of the open floor at the right, the street below. */
function Building({ data }) {
  const { params, href, go } = useManualUrl();
  const byId = Object.fromEntries(data.features.map((feature) => [feature.id, feature]));
  const module = data.modules.includes(params.get('module')) ? params.get('module') : byId[params.get('feature')]?.group ?? data.modules[0];
  const features = data.features.filter((feature) => feature.group === module);
  const feature = features.find((item) => item.id === params.get('feature')) ?? features[0];
  const linkTo = (item) => href({ module: item.group, feature: item.id });
  const countOf = useCallback((name) => data.features.filter((item) => item.group === name).length, [data]);
  return (
    <section className="manual-scene manual-building" aria-label={module}>
      <Floors module={module} features={features} current={feature} href={linkTo} />
      <Rooms feature={feature} flow={data.flows[feature.id]} byId={byId} linkTo={linkTo} onShow={(form) => go({ module, feature: feature.id, form })} />
      <Skyline modules={data.modules} countOf={countOf} value={module} href={(name) => href({ module: name, feature: null })} onChange={(name) => go({ module: name, feature: null }, { replace: true })} />
    </section>
  );
}

/** A-983 Modules flows — docs/13 §15: a floor of the building is a feature, its rooms are the stages. */
export default function ManualFlowsPage() {
  return <ManualShell slug="modules-flows">{(data) => <Building data={data} />}</ManualShell>;
}
