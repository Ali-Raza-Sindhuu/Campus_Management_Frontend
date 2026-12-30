import { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { hasPermission, useMe } from '@/features/identity/queries';
import { FeaturesTable, findFeatures } from '@/features/manual/components/FeaturesTable';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { useManualUrl } from '@/features/manual/useManualUrl';
import { downloadXlsx } from '@/shared/lib/xlsx';

/** A-981 Software features — docs/13 §15: every function of the system, by module, with its screen beside it. */
export default function ManualFeaturesPage() {
  const { params, go } = useManualUrl(); const { data: me } = useMe(); const [search, setSearch] = useState('');
  const rowsOf = (data) => findFeatures(data, { module: data.modules.includes(params.get('module')) ? params.get('module') : '', search });
  const excel = (rows) => downloadXlsx('northbridge-software-features.xlsx', 'Software Features', ['Module', 'Function', 'What it does', 'What you can do', 'Steps', 'Note'],
    rows.map((item) => [item.group, item.name, item.description, (item.actions ?? []).join(', '), item.steps.map((step, i) => `${i + 1}. ${step}`).join('\n'), item.note]), [20, 26, 60, 34, 90, 60]);
  return (
    <ManualShell slug="software-features"
      tools={(data) => <Button variant="secondary" disabled={!rowsOf(data).length} onClick={() => excel(rowsOf(data))}><FileSpreadsheet aria-hidden="true" />Excel</Button>}
      pdf={(data) => { const features = rowsOf(data); return features.length ? [{ label: 'Software features', name: 'software-features', options: { features } }] : []; }}>
      {(data) => (
        <FeaturesTable data={data} rows={rowsOf(data)} search={search} onSearch={setSearch} module={params.get('module') ?? ''} onModule={(module) => go({ module: module || null }, { replace: true })}
          canRead={hasPermission(me, 'manual.system-features-details.view')} onShow={hasPermission(me, 'manual.modules-flows.view') ? (form) => go({ form }) : undefined} />
      )}
    </ManualShell>
  );
}
