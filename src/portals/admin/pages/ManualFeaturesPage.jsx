import { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { SearchInput } from '@/shared/ui/DataTable';
import { EmptyState } from '@/shared/ui/States';
import { hasPermission, useMe } from '@/features/identity/queries';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { ScreenWall, Shelf } from '@/features/manual/components/Shelf';
import { OpenBook, PrintedFeatures } from '@/features/manual/components/OpenBook';
import { useManualUrl } from '@/features/manual/useManualUrl';
import { downloadXlsx } from '@/shared/lib/xlsx';

/** A-981 Software features — docs/13 §15: a shelf of handbooks, an open book, or the pictures that match a search. */
export default function ManualFeaturesPage() {
  const url = useManualUrl();
  const { data: me } = useMe();
  const [search, setSearch] = useState('');
  const needle = search.trim().toLowerCase();

  const shown = (data) => {
    if (needle) return data.features.filter((feature) => `${feature.name} ${feature.group} ${feature.description} ${feature.steps.join(' ')}`.toLowerCase().includes(needle));
    return data.features.filter((feature) => !data.modules.includes(url.params.get('module')) || feature.group === url.params.get('module'));
  };
  const excel = (rows) => downloadXlsx('northbridge-software-features.xlsx', 'Software Features', ['Module', 'Feature', 'What it does', 'Steps', 'Note'],
    rows.map((feature) => [feature.group, feature.name, feature.description, feature.steps.map((step, i) => `${i + 1}. ${step}`).join('\n'), feature.note]), [20, 26, 60, 90, 60]);

  return (
    <ManualShell slug="software-features" title="Software features" tools={(data) => (
      <>
        <SearchInput value={search} onChange={setSearch} placeholder={`Search ${data.features.length} features`} className="sm:w-64" />
        <Button variant="secondary" size="icon-md" aria-label="Excel" title="Excel" onClick={() => excel(shown(data))} disabled={!shown(data).length}><FileSpreadsheet aria-hidden="true" /></Button>
      </>
    )}>
      {(data) => {
        const rows = shown(data);
        const module = data.modules.find((name) => name === url.params.get('module'));
        const href = (changes) => url.href(changes);
        return (
          <>
            {needle && (rows.length ? <ScreenWall features={rows} href={href} /> : <EmptyState title="No feature matches" description="Try another word." />)}
            {!needle && !module && <Shelf data={data} href={href} />}
            {!needle && module && (
              <OpenBook module={module} photo={data.covers[module]} features={rows} feature={rows.find((item) => item.id === url.params.get('feature')) ?? rows[0]} url={url} canFlows={hasPermission(me, 'manual.modules-flows.view')} />
            )}
            <PrintedFeatures modules={data.modules} features={rows} />
          </>
        );
      }}
    </ManualShell>
  );
}
