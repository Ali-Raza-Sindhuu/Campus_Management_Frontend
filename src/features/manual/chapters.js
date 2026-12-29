/** The five chapters of the manual, in the order of the menu and of a presentation. */
export const CHAPTERS = [
  { slug: 'software-features', title: 'Software features' },
  { slug: 'system-flow', title: 'System flow' },
  { slug: 'modules-flows', title: 'Modules flows' },
  { slug: 'production-flow', title: 'Production flow' },
  { slug: 'database', title: 'Database relationships' },
].map((chapter) => ({ ...chapter, to: `/admin/manual/${chapter.slug}`, permission: `manual.${chapter.slug}.view` }));
