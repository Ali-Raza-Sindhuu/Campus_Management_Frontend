import { useSearchParams } from 'react-router-dom';
import { AnnouncementList } from '@/features/comms/AnnouncementList';
import { PageHeader } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** A-003 and T-15 — announcements for the signed-in person. */
export default function AnnouncementsPage({ portal }) {
  useDocumentTitle('Announcements'); const [params] = useSearchParams();
  return <div className="max-w-3xl"><PageHeader title="My announcements" description="What the university has sent to you, newest first." /><AnnouncementList key={params.get('open')} portal={portal} openId={params.get('open')} /></div>;
}
