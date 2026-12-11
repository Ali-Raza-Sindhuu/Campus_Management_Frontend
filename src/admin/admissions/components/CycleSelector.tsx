import { CalendarDays } from 'lucide-react';
import { UniversalDropdown, type DropdownItem } from '@/components/ui';
import { useAdmissionCycle } from './cycleContext';

export function CycleSelector() {
  const { cycleId, setCycleId, cycles } = useAdmissionCycle();

  const items: DropdownItem[] = cycles.map((cycle) => ({
    id: cycle.id,
    label: `${cycle.name} (${cycle.status})`,
    icon: <CalendarDays className="size-4" />,
  }));

  return (
    <UniversalDropdown
      label="Select admission cycle"
      items={items}
      value={cycleId}
      onChange={(item) => setCycleId(String(item.id))}
      className="nb-term-select"
      buttonAriaLabel="Admission cycle"
    />
  );
}
