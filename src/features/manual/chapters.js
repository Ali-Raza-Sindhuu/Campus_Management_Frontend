/** The five chapters of the manual, in the order of the menu and of a presentation. */
export const CHAPTERS = [
  { slug: 'software-features', title: 'Software features' },
  { slug: 'system-flow', title: 'System flow' },
  { slug: 'modules-flows', title: 'Modules flows' },
  { slug: 'system-features-details', title: 'System features details' },
  { slug: 'database', title: 'Database flow' },
].map((chapter) => ({ ...chapter, to: `/admin/manual/${chapter.slug}`, permission: `manual.${chapter.slug}.view` }));
