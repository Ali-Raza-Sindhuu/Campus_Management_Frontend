import { Armchair, BookOpen, Bath, Building2, Dumbbell, FlaskConical, GraduationCap, Landmark, Mic2, Monitor, Package, Presentation, Sofa, Users, UtensilsCrossed, Warehouse, Zap, Snowflake, Hammer, Sparkles, Wrench, Bed } from 'lucide-react';
import { humanize } from '@/shared/lib/format';

export const BUILDING_STATUS = { planned: ['Planned', 'neutral'], under_construction: ['Under construction', 'warning'], active: ['In use', 'success'], under_renovation: ['Under renovation', 'warning'], closed: ['Closed', 'danger'] };
export const ROOM_STATUS = { active: ['In use', 'success'], under_maintenance: ['Under maintenance', 'warning'], closed: ['Closed', 'danger'] };
export const PRIORITY = { urgent: ['Urgent', 'danger'], high: ['High', 'warning'], medium: ['Medium', 'info'], low: ['Low', 'neutral'] };
export const TICKET_STATUS = { open: ['Open', 'info'], in_progress: ['In progress', 'warning'], on_hold: ['On hold', 'neutral'], resolved: ['Resolved', 'success'] };
export const TICKET_CATEGORY = { electrical: ['Electrical', Zap], plumbing: ['Plumbing', Bath], it: ['IT', Monitor], furniture: ['Furniture', Armchair], civil: ['Building work', Hammer], hvac: ['Heating and cooling', Snowflake], cleaning: ['Cleaning', Sparkles], other: ['Other', Wrench] };
export const ASSET_STATUS = { in_use: ['In use', 'success'], in_store: ['In store', 'neutral'], under_repair: ['Under repair', 'warning'], disposed: ['Disposed', 'danger'] };
const BOOKING = { meeting: 'Meeting', seminar: 'Seminar', event: 'Event', makeup: 'Extra class', study: 'Study', other: 'Other', exam: 'Exam', test: 'Test' };
export const bookingWord = (type) => BOOKING[type] ?? humanize(type);
export const BOOKING_TYPES = ['meeting', 'seminar', 'event', 'makeup', 'study', 'other'];

const ROOM_ICONS = { classroom: Presentation, lecture_hall: GraduationCap, lab: FlaskConical, computer_lab: Monitor, seminar_room: Users, meeting_room: Sofa, auditorium: Mic2, exam_hall: BookOpen, admin_office: Landmark, faculty_office: Landmark, library_space: BookOpen, hostel_room: Bed, sports: Dumbbell, cafeteria: UtensilsCrossed, store: Warehouse };
export const roomIcon = (type) => ROOM_ICONS[type] ?? (type === 'prayer_room' ? Building2 : Package);
export const TEACHING_ROOMS = ['classroom', 'lecture_hall', 'lab', 'computer_lab', 'seminar_room'];
/** Shade of a room by how much of the week it is used. */
export const shadeOfUse = (use) => (use === null || use === undefined ? 'bg-white text-ink-800 border-ink-200' : use === 0 ? 'bg-white text-ink-800 border-ink-300 border-dashed' : use < 15 ? 'bg-brand-50 text-ink-900 border-brand-100' : use < 30 ? 'bg-brand-100 text-brand-900 border-brand-200' : use < 50 ? 'bg-brand-300 text-brand-900 border-brand-300' : 'bg-brand-600 text-white border-brand-600');
export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
