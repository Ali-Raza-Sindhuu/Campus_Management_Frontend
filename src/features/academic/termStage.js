/**
 * What the stage of a term allows — docs/13 §5.1.
 * S1: offerings are planned before classes start. S9: sections and the timetable are fixed once exams begin.
 */
const PLANNING = ['planned', 'registration'];
const OPEN = [...PLANNING, 'in_progress'];

export const canPlanOfferings = (term) => PLANNING.includes(term?.status);
export const canEditSections = (term) => OPEN.includes(term?.status);

/** Why the page is read-only, in a few words. */
export const lockReason = (term) => ({
  in_progress: 'Locked, classes have started',
  exams: 'Locked during exams',
  result_pending: 'Locked, exams are over',
  closed: 'Locked, the term is closed',
}[term?.status] ?? 'Locked');
