import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnnouncementList } from '@/features/comms/AnnouncementList';
import { useFeed } from '@/features/comms/api';
import { useCoursePosts } from '@/features/teaching/studentApi';
import { Section } from '@/features/hr/components/HrUi';
import { EmptyState, ErrorState, PageHeader, SegmentedControl, Select, Skeleton, Tabs } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { PostList } from '../components';

/** S-15 — notices and materials of every course in one place, next to the announcements of the university. */
export default function StudentNoticesPage() {
  useDocumentTitle('Notices');
  const [params, setParams] = useSearchParams(); const { data: feed } = useFeed('student');
  return (
    <>
      <PageHeader title="Notices" description="News from the university, and what your teachers shared." />
      <Tabs label="Notices" value={params.get('from') ?? 'university'} onValueChange={(from) => setParams({ from }, { replace: true })} tabs={[{ value: 'university', label: 'University', count: feed?.unread || undefined, content: <div className="max-w-3xl"><AnnouncementList portal="student" openId={params.get('open')} /></div> }, { value: 'courses', label: 'My courses', content: <CourseNotices /> }]} />
    </>
  );
}

function CourseNotices() {
  const { data, error, refetch, isLoading } = useCoursePosts();
  const [kind, setKind] = useState('all');
  const [course, setCourse] = useState('');
  const courses = [...new Map((data ?? []).map((post) => [post.classSectionId, post])).values()];
  const posts = (data ?? []).filter((post) => (kind === 'all' || post.kind === kind) && (!course || String(post.classSectionId) === course));
  return (
    <>
      {data?.length > 0 && <div className="mb-5 flex flex-wrap gap-3"><Select aria-label="Course" className="h-10 w-auto max-w-64" value={course} onChange={(event) => setCourse(event.target.value)}><option value="">All courses</option>{courses.map((row) => <option key={row.classSectionId} value={String(row.classSectionId)}>{row.courseCode} {row.courseTitle}</option>)}</Select><SegmentedControl label="Kind" value={kind} onChange={setKind} items={[{ value: 'all', label: 'All' }, { value: 'notice', label: 'Notices' }, { value: 'material', label: 'Materials' }]} /></div>}
      {error && <ErrorState error={error} onRetry={refetch} />}
      {isLoading && <Skeleton className="h-64 rounded-2xl" />}
      {data && (posts.length ? <Section className="max-w-3xl"><PostList posts={posts} showCourse /></Section> : <EmptyState title="Nothing here yet" description="Notices and materials from your courses appear here." />)}
    </>
  );
}
