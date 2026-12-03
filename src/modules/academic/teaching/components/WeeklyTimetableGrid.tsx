import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Input, Select } from '@/components/ui';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getWeeklyGrid, listTeachingTerms, type WeeklyGridFilters } from '../api/teachingApi';

type FilterKind = 'roomId' | 'instructorId' | 'batchId' | 'sectionId' | '';

const filterOptions: Array<{ value: Exclude<FilterKind, ''>; label: string }> = [
  { value: 'roomId', label: 'Room ID' },
  { value: 'instructorId', label: 'Instructor ID' },
  { value: 'batchId', label: 'Batch ID' },
  { value: 'sectionId', label: 'Section ID' },
];

export function WeeklyTimetableGrid() {
  const [termId, setTermId] = useState('');
  const [filterKind, setFilterKind] = useState<FilterKind>('');
  const [filterValue, setFilterValue] = useState('');
  const [includeDraft, setIncludeDraft] = useState(false);
  const termsQuery = useQuery({ queryKey: ['teaching-terms'], queryFn: listTeachingTerms, retry: false });
  const parsedFilter = Number(filterValue);
  const filterValid = !filterKind || (Number.isInteger(parsedFilter) && parsedFilter > 0);
  const filters: WeeklyGridFilters | null = termId && filterValid ? {
    termId: Number(termId),
    ...(filterKind ? { [filterKind]: parsedFilter } : {}),
    includeDraft,
  } : null;
  const gridQuery = useQuery({
    queryKey: ['weekly-timetable-grid', filters],
    queryFn: () => {
      if (!filters) throw new Error('Select a term and valid filter before loading the grid.');
      return getWeeklyGrid(filters);
    },
    enabled: Boolean(filters),
    retry: false,
  });
  const grid = gridQuery.data;

  return <section aria-labelledby="weekly-grid-title" className="academic-card academic-card-content">
    <h2 id="weekly-grid-title">Weekly timetable grid</h2>
    <div className="academic-toolbar-filters">
      <label className="academic-field"><span>Term (required)</span><Select aria-label="Grid term" value={termId} onChange={(event) => setTermId(event.target.value)}>
        <option value="">Select term</option>
        {termsQuery.data?.items.map((term) => <option key={term.id} value={term.id}>{term.name}{term.academicYear?.name ? ` · ${term.academicYear.name}` : ''}</option>)}
      </Select></label>
      <label className="academic-field"><span>Filter by</span><Select aria-label="Grid filter type" value={filterKind} onChange={(event) => { setFilterKind(event.target.value as FilterKind); setFilterValue(''); }}>
        <option value="">All entries</option>
        {filterOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </Select></label>
      {filterKind && <label className="academic-field"><span>{filterOptions.find((option) => option.value === filterKind)?.label}</span><Input aria-label="Grid filter ID" type="number" min="1" step="1" value={filterValue} onChange={(event) => setFilterValue(event.target.value)} /></label>}
      <label className="academic-field"><span>Include drafts</span><input aria-label="Include drafts" type="checkbox" checked={includeDraft} onChange={(event) => setIncludeDraft(event.target.checked)} /></label>
    </div>
    <p className="academic-muted">The backend permits one optional filter at a time; choose a single room, instructor, batch or section.</p>
    {termsQuery.isError && <p role="alert">{getApiErrorMessage(termsQuery.error, 'Unable to load terms.')}</p>}
    {termsQuery.data?.items.length === 0 && !termsQuery.isPending && <p>No terms are available.</p>}
    {!termId && <p className="academic-muted">Select a term to load its weekly timetable.</p>}
    {termId && !filterValid && <p role="alert">Enter a positive integer ID for the selected filter.</p>}
    {gridQuery.isPending && filters && <p role="status">Loading weekly timetable…</p>}
    {gridQuery.isError && <p role="alert">{getApiErrorMessage(gridQuery.error, 'Unable to load the weekly timetable.')}</p>}
    {grid && grid.total === 0 && <p className="academic-muted">No timetable entries match this week and filter.</p>}
    {grid && grid.total > 0 && <div className="academic-week-grid" role="table" aria-label="Weekly timetable">
      <div role="columnheader" className="academic-week-heading">Time</div>
      {grid.days.map((day) => <div role="columnheader" key={day} className="academic-week-heading">{day}</div>)}
      {grid.timeSlots.map((timeSlot, rowIndex) => {
        const label = `${timeSlot.startTime}–${timeSlot.endTime}`;
        return <div key={label} className="academic-week-row" style={{ display: 'contents' }}>
          <div className="academic-time-label">{label}</div>
          {grid.days.map((dayName) => {
            const day = grid.matrix.find((item) => item.day === dayName);
            const cell = day?.cells[rowIndex];
            return <div key={`${dayName}-${label}`} className="academic-week-cell">
              {cell?.slots.map((slot) => <div key={slot.id} className={`academic-schedule-block ${slot.conflict ? 'tone-warning' : 'tone-burgundy'}`} aria-label={slot.conflict ? 'Timetable conflict' : 'Scheduled class'}>
                <b>{slot.course.code} · {slot.section.code ?? 'Section'}</b>
                <span>{slot.course.name}</span>
                <small>{slot.room.code} · {slot.instructor.name}</small>
                {slot.conflict && <strong>Conflict</strong>}
              </div>)}
            </div>;
          })}
        </div>;
      })}
    </div>}
    {gridQuery.isError && <Button type="button" variant="outline" onClick={() => void gridQuery.refetch()}>Retry grid</Button>}
  </section>;
}
