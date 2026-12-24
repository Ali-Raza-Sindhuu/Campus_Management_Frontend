const TITLES = /^(prof|dr|mr|mrs|ms|miss|engr|sir|madam)\.?$/i;
const words = (name = '') => { const all = String(name ?? '').split(/\s+/).filter(Boolean); const rest = all.filter((word) => !TITLES.test(word)); return rest.length ? rest : all; };

/** "Prof. Dr. Saima Qureshi" → "SQ": academic titles are not part of the name. */
export const initials = (name) => words(name).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
/** "Prof. Dr. Saima Qureshi" → "Saima" */
export const firstName = (name) => words(name)[0] ?? '';
