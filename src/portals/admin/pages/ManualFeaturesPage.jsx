import { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { SearchInput } from '@/shared/ui/DataTable';
import { hasPermission, useMe } from '@/features/identity/queries';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { PrintedFeatures } from '@/features/manual/components/PrintedFeatures';
import { Street } from '@/features/manual/components/Street';
import { useManualUrl } from '@/features/manual/useManualUrl';
import { downloadXlsx } from '@/shared/lib/xlsx';

/** A-981 Software features — docs/13 §15: a street at night. A building is a module, a lit window is a feature. */
export default function ManualFeaturesPage() {
  const url = useManualUrl();
  const { data: me } = useMe();
  const [search, setSearch] = useState('');
  const needle = search.trim().toLowerCase();
  const wanted = url.params.get('module');

  const matches = (data) => (needle ? data.features.filter((feature) => `${feature.name} ${feature.group} ${feature.description} ${feature.steps.join(' ')}`.toLowerCase().includes(needle)) : null);
  const shown = (data) => matches(data) ?? data.features.filter((feature) => !data.modules.includes(wanted) || feature.group === wanted);
  const look = (value) => { setSearch(value); if (value.trim() && wanted) url.go({ module: null, feature: null }, { replace: true }); };
  const excel = (rows) => downloadXlsx('northbridge-software-features.xlsx', 'Software Features', ['Module', 'Feature', 'What it does', 'Steps', 'Note'],
    rows.map((feature) => [feature.group, feature.name, feature.description, feature.steps.map((step, i) => `${i + 1}. ${step}`).join('\n'), feature.note]), [20, 26, 60, 90, 60]);

  return (
    <ManualShell slug="software-features" tools={(data) => (
      <>
        <SearchInput value={search} onChange={look} placeholder={`Search ${data.features.length} features`} className="sm:w-64" />
        <Button variant="secondary" size="icon-md" aria-label="Excel" title="Excel" onClick={() => excel(shown(data))} disabled={!shown(data).length}><FileSpreadsheet aria-hidden="true" /></Button>
      </>
    )}>
      {(data) => {
        const module = data.modules.find((name) => name === wanted);
        const own = data.features.filter((feature) => feature.group === module);
        return (
          <>
            <Street data={data} found={module ? null : matches(data)} module={module} feature={own.find((item) => item.id === url.params.get('feature')) ?? own[0]} url={url} canFlows={hasPermission(me, 'manual.modules-flows.view')} />
            <PrintedFeatures modules={data.modules} features={shown(data)} />
          </>
        );
      }}
    </ManualShell>
  );
}
