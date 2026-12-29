import { ManualShell } from '@/features/manual/components/ManualShell';
import { ModulesFlowView } from '@/features/manual/components/ModulesFlowView';
import { useManualUrl } from '@/features/manual/useManualUrl';

/** The open building: its floors at the left, the rooms of the open floor at the right, the street below. */
/** A-983 Modules flows — docs/13 §15: a floor of the building is a feature, its rooms are the stages. */
export default function ManualFlowsPage() {
  const url = useManualUrl();
  return <ManualShell slug="modules-flows">{(data) => <ModulesFlowView data={data} params={url.params} go={url.go} />}</ManualShell>;
}
