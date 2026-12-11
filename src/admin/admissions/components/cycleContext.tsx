import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { ADMISSION_CYCLES, type AdmissionCycleOption } from './admissionConstants';

interface AdmissionCycleContextValue {
  cycleId: string;
  setCycleId: (id: string) => void;
  selectedCycle: AdmissionCycleOption;
  cycles: readonly AdmissionCycleOption[];
}

const STORAGE_KEY = 'nb-admission-selected-cycle';

function readInitialCycleId(): string {
  try {
    const stored = window.sessionStorage.getItem(STORAGE_KEY);
    if (stored && ADMISSION_CYCLES.some((cycle) => cycle.id === stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }
  return ADMISSION_CYCLES[0].id;
}

const AdmissionCycleContext = createContext<AdmissionCycleContextValue | null>(null);

export function AdmissionCycleProvider({ children }: { children: ReactNode }) {
  const [cycleId, setCycleIdState] = useState<string>(readInitialCycleId);

  const setCycleId = (nextId: string) => {
    setCycleIdState(nextId);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, nextId);
    } catch {
      // Ignore storage access errors.
    }
  };

  const value = useMemo<AdmissionCycleContextValue>(() => {
    const selectedCycle = ADMISSION_CYCLES.find((cycle) => cycle.id === cycleId) ?? ADMISSION_CYCLES[0];
    return {
      cycleId: selectedCycle.id,
      setCycleId,
      selectedCycle,
      cycles: ADMISSION_CYCLES,
    };
  }, [cycleId]);

  return (
    <AdmissionCycleContext.Provider value={value}>
      {children}
    </AdmissionCycleContext.Provider>
  );
}

export function useAdmissionCycle(): AdmissionCycleContextValue {
  const context = useContext(AdmissionCycleContext);
  if (context) return context;
  const fallback = ADMISSION_CYCLES[0];
  return {
    cycleId: fallback.id,
    setCycleId: () => undefined,
    selectedCycle: fallback,
    cycles: ADMISSION_CYCLES,
  };
}
