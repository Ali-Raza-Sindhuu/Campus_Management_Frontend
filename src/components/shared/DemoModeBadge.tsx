import { isDemoMode } from '@/lib/dataMode';

export function DemoModeBadge() {
  if (!isDemoMode) return null;
  return <div className="bg-amber-100 px-3 py-1.5 text-center text-xs font-semibold tracking-wide text-amber-900">DEMO MODE — sample data only; no real submissions or payments</div>;
}
