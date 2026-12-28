import { BadgeCheck, BookMarked, Building2, ChartColumn, ClipboardList, GraduationCap, Library, Megaphone, Newspaper, ScrollText, Settings, ShieldCheck, UserCog, Users, Wallet } from 'lucide-react';

/** One icon per manual module, the same as in the sidebar. */
export const MODULE_ICONS = {
  Overview: BookMarked, Academics: GraduationCap, Registration: ClipboardList, Examinations: ScrollText, Admissions: BadgeCheck, Students: Users, Campus: Building2, Finance: Wallet,
  'Human resources': UserCog, 'Campus services': Library, Website: Newspaper, Communication: Megaphone, Reports: ChartColumn, Settings, 'Security & access': ShieldCheck,
};
