import { hasPermission, useMe } from '@/features/identity/queries';
import { GuideCover, GuideReader } from '@/features/manual/components/GuideReader';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { guidePages, PARTS } from '@/features/manual/guide';
import { useManualUrl } from '@/features/manual/useManualUrl';
import { plural } from '@/shared/lib/format';

/** A-984 System features details — docs/13 §15: the illustrated guide, on the page and as a PDF. */
export default function ManualDetailsPage() {
  const { params, go } = useManualUrl(); const { data: me } = useMe();
  const part = PARTS.some((item) => item.id === params.get('part')) ? params.get('part') : 'screen';
  const hrefOf = ({ feature }) => `?${new URLSearchParams({ feature, ...(part !== 'screen' && { part }) })}`;
  const chosen = (data) => data.features.find((item) => item.id === params.get('feature'));
  const choices = (data) => {
    const feature = chosen(data); const mine = data.features.filter((item) => item.group === feature?.group);
    return [
      { label: 'The whole guide', note: `${plural(guidePages(data.features.length), 'page')}, with all pictures`, name: 'system-features-details', options: {} },
      ...(mine.length > 1 ? [{ label: `Only ${feature.group}`, note: plural(guidePages(mine.length), 'page'), name: `guide-${feature.group}`, options: { features: mine } }] : []),
      ...(feature ? [{ label: `Only ${feature.name}`, note: plural(guidePages(1), 'page'), name: `guide-${feature.name}`, options: { features: [feature] } }] : []),
    ];
  };
  return (
    <ManualShell slug="system-features-details" pdf={choices}>
      {(data) => {
        const feature = chosen(data);
        if (!feature) return <GuideCover data={data} pages={guidePages(data.features.length)} hrefOf={hrefOf} />;
        return (
          <GuideReader data={data} feature={feature} part={part} hrefOf={hrefOf} onOpen={(id) => go({ feature: id })} onPart={(value) => go({ part: value === 'screen' ? null : value }, { replace: true })}
            can={{ live: Boolean(feature.path) && hasPermission(me, feature.permission), show: hasPermission(me, 'manual.modules-flows.view') ? () => go({ form: feature.id }) : null }} />
        );
      }}
    </ManualShell>
  );
}
