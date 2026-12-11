import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/apps/campus-erp/store';
import { setSelectedAcademicTermId } from '@/store/slices/uiSlice';
import { listTerms } from '../api/calendarApi';
import BasicDropdown, { type DropdownItem } from '@/components/ui/accordion-2';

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
  const items: DropdownItem[] = terms.map((term) => ({
    id: term.id,
    label: term.label,
    icon: <CalendarDays className="size-4" />,
  }));

  useEffect(() => {
    if (!termsQuery.data) return;
    const selectedExists = termsQuery.data.some((term) => term.id === selectedId);
    if (selectedId === null || !selectedExists) {
      const current = termsQuery.data.find((term) => term.isCurrent);
      dispatch(setSelectedAcademicTermId(current?.id ?? null));
    }
  }, [dispatch, selectedId, termsQuery.data]);

  const placeholder = termsQuery.isPending
    ? 'Loading terms...'
    : termsQuery.isError
      ? 'Unable to load terms'
      : terms.length === 0
        ? 'No terms available'
        : 'Select academic term';

  return (
    <BasicDropdown
      label={placeholder}
      items={items}
      value={selectedId}
      disabled={termsQuery.isPending || termsQuery.isError || terms.length === 0}
      onChange={(item) => dispatch(setSelectedAcademicTermId(Number(item.id)))}
      className="nb-term-select"
      buttonAriaLabel="Academic term"
      title={termsQuery.error instanceof Error ? termsQuery.error.message : 'Select academic term'}
    />
  );
}
