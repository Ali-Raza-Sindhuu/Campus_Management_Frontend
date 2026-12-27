import { useLocation } from 'react-router-dom';
import { SidebarNav } from '@/shared/ui/SidebarNav';
import { BrandMark } from '@/portals/admin/components/Brand';

export const isOpenPage = (item, pathname) => (item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`));

/** A portal menu as a sidebar (the phone menu of the teacher portal) — the shared SidebarNav; titled groups fold. */
export function PortalSidebar({ label, home, sections, collapsed = false, onClose, folded, onFold }) {
  const { pathname } = useLocation();
  const groups = sections.map((section) => ({
    title: section.title,
    foldable: Boolean(section.title),
    items: section.items.map((item) => ({ ...item, key: item.to, active: isOpenPage(item, pathname) })),
  }));
  return <SidebarNav brand={<BrandMark />} label={label} home={home} groups={groups} collapsed={collapsed} folded={folded} onFold={onFold} onClose={onClose} />;
}
