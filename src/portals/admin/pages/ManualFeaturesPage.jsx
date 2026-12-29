import { useState } from 'react';
import { FileDown, FileSpreadsheet, Printer } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { PrintedFeatures } from '@/features/manual/components/PrintedFeatures';
import { FeaturesTable } from '@/features/manual/components/FeaturesTable';
import { useManualUrl } from '@/features/manual/useManualUrl';
import { downloadXlsx } from '@/shared/lib/xlsx';
import { buildManualPdf } from '@/features/manual/manualPdf';

function downloadPdf(data) {
  const url = URL.createObjectURL(buildManualPdf(data));
  const link = document.createElement('a'); link.href = url; link.download = 'campus-management-software-features.pdf'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A-981 Software features — docs/13 §15: a street at night. A building is a module, a lit window is a feature. */
export default function ManualFeaturesPage() {
  const url = useManualUrl();
  const [search, setSearch] = useState('');
  const [feature, setFeature] = useState('');
  const needle = search.trim().toLowerCase();
  const wanted = url.params.get('module');

  const matches = (data) => (needle ? data.features.filter((feature) => `${feature.name} ${feature.group} ${feature.description} ${feature.steps.join(' ')}`.toLowerCase().includes(needle)) : null);
  const shown = (data) => matches(data) ?? data.features.filter((feature) => !data.modules.includes(wanted) || feature.group === wanted);
  const look = (value) => { setSearch(value); if (value.trim() && wanted) url.go({ module: null, feature: null }, { replace: true }); };
  const excel = (rows) => downloadXlsx('northbridge-software-features.xlsx', 'Software Features', ['Module', 'Feature', 'What it does', 'Steps', 'Note'],
    rows.map((feature) => [feature.group, feature.name, feature.description, feature.steps.map((step, i) => `${i + 1}. ${step}`).join('\n'), feature.note]), [20, 26, 60, 90, 60]);

  return (
    <ManualShell slug="software-features" showShellActions={false} pageClassName="manual-features-page" description="Campus Management System · Live feature catalogue" tools={(data) => (
      <>
        <Button variant="secondary" onClick={() => window.print()}><Printer aria-hidden="true" />Print</Button>
        <Button variant="primary" className="manual-export-excel" onClick={() => excel(shown(data))} disabled={!shown(data).length}><FileSpreadsheet aria-hidden="true" />Excel</Button>
        <Button variant="secondary" className="manual-export-pdf" onClick={() => downloadPdf({ ...data, modules: data.modules.filter((name) => shown(data).some((item) => item.group === name)), features: shown(data) })} disabled={!shown(data).length}><FileDown aria-hidden="true" />PDF</Button>
      </>
    )}>
      {(data) => {
        return (
          <>
            <FeaturesTable data={data} search={search} onSearch={look} module={wanted ?? ''} onModule={(value) => { setFeature(''); url.go({ module: value || null, feature: null }); }} feature={feature} onFeature={(value) => { setFeature(value); setSearch(''); }} />
            <PrintedFeatures modules={data.modules} features={shown(data)} />
          </>
        );
      }}
    </ManualShell>
  );
}
