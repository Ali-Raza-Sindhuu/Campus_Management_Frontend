import { FilterSelect } from '@/shared/ui/DataTable';
import { FeatureLine, StageFlow } from '@/features/manual/components/FeatureLine';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { ModuleWheel } from '@/features/manual/components/ModuleWheel';
import { useManualUrl } from '@/features/manual/useManualUrl';

const option = (value, label = value) => ({ value, label });

/** A-983 Modules flows — docs/13 §15: the turntable chooses a module, its features are the stops of the line. */
export default function ManualFlowsPage() {
  const { params, href, go } = useManualUrl();
  return (
    <ManualShell slug="modules-flows" title="Modules flows">
      {(data) => {
        const byId = Object.fromEntries(data.features.map((feature) => [feature.id, feature]));
        const module = data.modules.includes(params.get('module')) ? params.get('module') : byId[params.get('feature')]?.group ?? data.modules[0];
        const features = data.features.filter((feature) => feature.group === module);
        const feature = features.find((item) => item.id === params.get('feature')) ?? features[0];
        const linkTo = (item) => href({ module: item.group, feature: item.id });
        return (
          <div className="manual-roundhouse">
            <div className="manual-pickers manual-screen-only">
              <FilterSelect label="Module" required value={module} onChange={(value) => go({ module: value, feature: null })} options={data.modules.map((name) => option(name))} />
              <FilterSelect label="Feature" required value={feature.id} onChange={(value) => go({ feature: value })} options={features.map((item) => option(item.id, item.name))} />
            </div>
            <ModuleWheel modules={data.modules} covers={data.covers} value={module} href={(name) => href({ module: name, feature: null })} onChange={(name) => go({ module: name, feature: null }, { replace: true })} />
            <FeatureLine module={module} features={features} current={feature} href={linkTo} />
            <StageFlow feature={feature} flow={data.flows[feature.id]} byId={byId} linkTo={linkTo} onShow={(form) => go({ module, feature: feature.id, form })} />
          </div>
        );
      }}
    </ManualShell>
  );
}
