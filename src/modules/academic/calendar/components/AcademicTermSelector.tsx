import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/apps/campus-erp/store';
import { setSelectedAcademicTermId } from '@/store/slices/uiSlice';
import { listTerms } from '../api/calendarApi';

export function AcademicTermSelector() {
  const dispatch = useAppDispatch();
  const selectedId = useAppSelector((state) => state.ui.selectedAcademicTermId);
  const termsQuery = useQuery({
    queryKey: ['academic-term-selector'],
    queryFn: async () => {
      const response = await listTerms();
      return response.items.map((term) => ({
        id: term.id,
        label: term.sequence ? `${term.name} (Term ${term.sequence})` : term.name,
        isCurrent: term.isCurrent,
      }));
    },
    retry: false,
    staleTime: 300_000,
  });
  const terms = termsQuery.data ?? [];

  useEffect(() => {
    if (!termsQuery.data) return;
    const selectedExists = termsQuery.data.some((term) => term.id === selectedId);
    if (selectedId === null || !selectedExists) {
      const current = termsQuery.data.find((term) => term.isCurrent);
      dispatch(setSelectedAcademicTermId(current?.id ?? null));
    }
  }, [dispatch, selectedId, termsQuery.data]);

  return <label className="nb-term-select" title={termsQuery.error instanceof Error ? termsQuery.error.message : 'Select academic term'}>
    <CalendarDays className="size-4 shrink-0" />
    <select
      aria-label="Academic term"
      value={selectedId ?? ''}
      disabled={termsQuery.isPending || termsQuery.isError || terms.length === 0}
      onChange={(event) => {
        const id = Number(event.target.value);
        if (Number.isSafeInteger(id) && id > 0) dispatch(setSelectedAcademicTermId(id));
        else dispatch(setSelectedAcademicTermId(null));
      }}
    >
      {termsQuery.isPending && <option value="">Loading terms...</option>}
      {termsQuery.isError && <option value="">Unable to load terms</option>}
      {!termsQuery.isPending && !termsQuery.isError && terms.length === 0 && <option value="">No terms available</option>}
      {terms.map((term) => <option key={term.id} value={term.id}>{term.label}</option>)}
    </select>
  </label>;
}
