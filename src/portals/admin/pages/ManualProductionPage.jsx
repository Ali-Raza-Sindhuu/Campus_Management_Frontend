import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { hasPermission, useMe } from '@/features/identity/queries';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { ProductionLine } from '@/features/manual/components/ProductionLine';
import { useManualUrl } from '@/features/manual/useManualUrl';

/** A-984 Production flow — docs/13 §15: the whole working process, station by station. */
export default function ManualProductionPage() {
  const { params, go } = useManualUrl();
  const [, setParams] = useSearchParams();
  const { data: me } = useMe();
  const onStation = useCallback((station) => setParams({ station }, { replace: true }), [setParams]);
  return (
    <ManualShell slug="production-flow" title="Production flow">
      {(data) => <ProductionLine data={data} stationId={params.get('station')} onStation={onStation} onShow={hasPermission(me, 'manual.modules-flows.view') ? (form) => go({ form }) : undefined} />}
    </ManualShell>
  );
}
