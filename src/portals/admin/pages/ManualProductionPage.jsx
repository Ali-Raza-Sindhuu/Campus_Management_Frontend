import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { hasPermission, useMe } from '@/features/identity/queries';
import { FlowDiagram } from '@/features/manual/components/FlowDiagram';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { useManualUrl } from '@/features/manual/useManualUrl';

/** A-986 Production flow — docs/13 §15: one diagram of the whole working process, office by office. */
export default function ManualProductionPage() {
  const { params, go } = useManualUrl();
  const [, setParams] = useSearchParams();
  const { data: me } = useMe();
  const onStep = useCallback((step) => setParams({ step }, { replace: true }), [setParams]);
  const onPhase = useCallback((phase) => setParams(phase ? { phase } : {}, { replace: true }), [setParams]);
  return (
    <ManualShell slug="production-flow" title="Production flow">
      {(data) => (
        <FlowDiagram data={data} stepId={params.get('step')} phaseId={params.get('phase')} onStep={onStep} onPhase={onPhase}
          onShow={hasPermission(me, 'manual.modules-flows.view') ? (form) => go({ form }) : undefined} canData={hasPermission(me, 'manual.database.view')} />
      )}
    </ManualShell>
  );
}
