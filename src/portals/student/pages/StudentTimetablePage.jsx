import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus } from 'lucide-react';
import { useStudentTimetable } from '@/features/registration/queries';
import { TermSelect } from '@/features/registration/components/RegistrationUi';
import { WeekTimetable } from '@/portals/shared/kit';
import { downloadCalendar } from '@/portals/shared/ics';
import { Button, EmptyState, ErrorState, PageHeader, Skeleton } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useCurrentTerm } from '../components';

/** S-03 */
export default function StudentTimetablePage() {
  useDocumentTitle('Timetable');
  const navigate = useNavigate();
  const current = useCurrentTerm();
  const [picked, setPicked] = useState('');
  const termId = picked || current.termId;
  const term = current.terms.data?.find((row) => String(row.id) === termId);
  const { data, error, refetch, isLoading } = useStudentTimetable(termId);
  return (
    <>
      <PageHeader title="Timetable" description={data?.length ? `${data.length} classes a week. Open a class to see its course.` : undefined} actions={<><TermSelect terms={current.terms.data ?? []} value={termId} onChange={setPicked} />{data?.length > 0 && <Button variant="secondary" onClick={() => downloadCalendar(data, term, 'my-timetable.ics')}><CalendarPlus />Add to calendar</Button>}</>} />
      {error && <ErrorState error={error} onRetry={refetch} />}
      {isLoading && <Skeleton className="h-[480px] rounded-2xl" />}
      {data && (data.length ? <WeekTimetable slots={data} onPick={(slot) => navigate(`/student/courses/${slot.classSectionId}?term=${termId}`)} /> : <EmptyState title="No timetable for this term" description="Your classes appear here once you are registered in sections with weekly times." />)}
    </>
  );
}
